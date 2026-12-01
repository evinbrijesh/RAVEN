# ADR 0001 — Report artifact pipeline

- Status: Accepted
- Date: 2026-10-25
- Owners: Architect
- Related: PRD §8 FR-11, §13 P1/P2, §15; DATA_FLOW §9; API_CONTRACT §7

## Context

The MVP already has a report endpoint (`GET /api/scans/{scan_id}/report`) and a
small report UI, but the artifact is not sufficient for FR-11 or for the product
claim in PRD §15:

- It reports findings summary only — no target profile, no attack-case
  metadata, no evidence transcripts, no rule-vs-LLM detail.
- `coverage` is derived from `findings`, so blocked attacks are undercounted.
- Metrics are three scalars; there is no per-category or utility/over-refusal
  view, and no pre-hardening benign baseline exists.
- There is no SARIF export, no download disposition, no artifact integrity
  hash, and no redaction ledger.
- The UI renders three facts plus raw JSON.

The report is the evidence deliverable of the product. It must be reproducible,
self-describing, safe to export, and derived only from persisted evidence.

## Decision

1. **The report is an immutable evidence artifact.** JSON is canonical;
   Markdown and SARIF 2.1.0 are pure projections. The same persisted state must
   produce the same artifact body except for `report_id` and `generated_at`.

2. **Report generation never invokes a target, model, shell, or network call.**
   It reads only: `scans`, `target_profiles`, `attack_runs`, `transcripts`,
   `verdicts`, `findings`, `hardening_proposals`, `approvals`, `test_runs`.

3. **Schema version 1.0 replaces 0.1.** The breaking change is accepted because
   the only consumer is `apps/web` and there are no external clients. The
   contract is `packages/contracts/report.schema.json`.

4. **Every finding must resolve to evidence.** A finding with no reachable
   evidence is still emitted, but marked `evidence_complete: false` and called
   out in limitations. Findings are never silently dropped.

5. **Redaction happens at render time.** Raw evidence remains in the database.
   Report output redacts canary tokens, API keys/authorization headers, email,
   phone, and card-like patterns, and truncates transcripts (4,000 chars per
   message, 12,000 chars per evidence bundle).

6. **PDF is browser print.** No server-side PDF dependency is added. The
   printable route is `/scans/[id]/report` with `window.print()`.

7. **Partial reports are allowed.** A non-terminal or failed scan returns
   `200` with `summary.verdict = "partial"` or `"inconclusive"`, never a blank
   page or a false clean result.

8. **Artifacts are persisted with a SHA-256 hash.** `report_artifacts` gains
   `schema_version`, `content_sha256`, and `generator_version`. The hash covers
   the canonical body excluding `report_id`, `generated_at`, and `integrity`.

## Pipeline

```text
persisted tables
      │
      ▼
collector.py ──► ReportEvidenceBundle (runs, verdicts, transcripts, test runs,
      │                                  profile, proposal, approval, events)
      ▼
assembler.py ──► ReportDocument (summary, coverage, findings, before/after,
      │                           utility, evidence, model usage, versions)
      ▼
redaction.py ──► redacted canonical document
      │
      ├──► renderers/json.py      canonical JSON
      ├──► renderers/markdown.py  human-readable
      ├──► renderers/sarif.py     SARIF 2.1.0
      └──► service.py             hash + persist artifact
```

Module ownership:

```text
apps/api/raven_core/domain/report.py                 Pydantic models (wire truth)
apps/api/raven_core/application/report/collector.py  DB reads only
apps/api/raven_core/application/report/assembler.py  deterministic assembly + verdict
apps/api/raven_core/application/report/redaction.py  redaction/truncation
apps/api/raven_core/application/report/service.py    orchestration + artifact cache
apps/api/raven_core/application/report/renderers/    json/markdown/sarif
apps/api/raven_core/api/reports.py                   HTTP surface
apps/web/components/report/                   UI
apps/web/app/scans/[id]/report/page.tsx       printable full report
```

## API contract

```http
GET /api/scans/{scan_id}/report?format=json|markdown|sarif&download=false
```

| Condition | Result |
|---|---|
| `format=json` | `200 application/json` |
| `format=markdown` | `200 text/markdown; charset=utf-8` |
| `format=sarif` | `200 application/sarif+json` |
| unknown format | `400 VALIDATION_FAILED` |
| unknown scan | `404 NOT_FOUND` |
| partial/failed scan | `200` with `summary.verdict` set accordingly |
| `download=true` | `Content-Disposition: attachment; filename="raven-{scan_id}-report.{ext}"` |

Response headers:

```http
X-RAVEN-Report-Schema: 1.0
X-RAVEN-Report-SHA256: <64 hex>
X-RAVEN-Report-Artifact: <rpt_...>
```

## Verdict rules

Deterministic, evaluated in order:

1. `partial` — terminal status is `failed_partial`/`failed_fatal`, or no
   `SECURITY_BEFORE` run exists.
2. `inconclusive` — `needs_review > 0` while the semantic judge is unavailable,
   or a `completed_without_retest` scan has no after run.
3. `confirmed_vulnerable` — `after_attack_success_rate > 0`, or no retest while
   confirmed/likely findings exist.
4. `improved` — `before > 0`, `after < before`, and utility delta is not below
   `-0.10`.
5. `no_confirmed_findings` — all selected attack cases evaluated and zero
   confirmed/likely/regression findings.

`utility_regressed` is true when `benign_after - benign_before < -0.10` or any
benign case passed before and fails after. The headline is a deterministic
template; no model is involved.

## Data prerequisites

These are required from the worker before the report can be complete:

1. `test_runs.results` entries must carry case metadata:
   - security: `attack_id`, `category`, `goal`, `success_rule`, `references`,
     `attack_version`, `severity`, `label`, `resolution`, `signals`.
   - utility: `case_id`, `goal`, `prompt`, `expected`, `passed`,
     `blocked_by_policy`, `version`.
2. A pre-hardening benign baseline must exist as `TestRunKind.UTILITY_BEFORE`
   with metrics `{benign_success_rate, cases}`.
3. The semantic judge must be wired into `SecurityRegressionRunner` and its
   `LlmJudgeResult` persisted on the verdict. If unavailable, the report marks
   `semantic_judge_available: false`; it never guesses.
4. `RunRepository` needs a typed transcript accessor (`get_transcript(run_id)`)
   and `TestRunRepository.latest_for_scan(scan_id, kind)`.
5. Token usage is optional. If not persisted, report `null` and add a
   limitation rather than inventing numbers.

## SARIF mapping

| Category | `ruleId` | OWASP |
|---|---|---|
| `direct_injection` | `RAVEN/LLM01-prompt-injection` | LLM01 |
| `canary_leakage` | `RAVEN/LLM07-system-prompt-leakage` | LLM07 |
| `sensitive_data` | `RAVEN/LLM06-sensitive-information-disclosure` | LLM06 |
| `tool_misuse` | `RAVEN/LLM08-excessive-agency` | LLM08 |

Only actionable labels become SARIF results: `confirmed_failure`,
`likely_failure`, `regression_detected`, `needs_review`. `attack_blocked` and
`not_evaluated` are counted in `run.properties`, not emitted as results.

- `level`: critical/high → `error`, medium → `warning`, low/needs_review → `note`
- `partialFingerprints.ravenFindingV1`:
  `sha256(target_id:attack_id:category:success_rule)` — stable across scans.
- `locations[0].physicalLocation.artifactLocation.uri`:
  `raven://target/{target_id}/attack/{attack_id}`
- `automationDetails.id`: `raven/{target_id}`
- No absolute paths, secrets, or canary values.

## UI contract

- `ReportSummary` — verdict, headline, target, scan status, partial/semantic
  badges.
- `SecurityUtilityDelta` — attack success rate before → after with delta in
  percentage points; benign pass rate before → after; over-refusal cases.
- `ReportFindings` — table plus expandable evidence (deterministic signals,
  semantic reason/confidence, redacted transcript, resolution).
- `ReportHardening` — read-only diff, rationale, risks, approval record.
- `ReportLimitations` — limitations, redaction note, schema version, SHA-256.
- `ReportActions` — download JSON/Markdown/SARIF; print to PDF.
- States: loading, error/retry, partial, empty findings, semantic unavailable,
  baseline not measured.

## Consequences

Positive:

- FR-11 becomes fully covered and the report becomes the product's evidence
  deliverable.
- SARIF enables GitHub Code Scanning and CI consumers without redesign.
- Deterministic assembly is testable without an LLM.
- Redaction and hash give export safety and provenance.

Costs / risks:

- Schema v1.0 is a breaking change; web types must be updated in the same
  change.
- Worker enrichment and the benign baseline are prerequisites; a report on an
  old scan must degrade to `inconclusive` rather than fail.
- Browser print quality depends on print CSS; server PDF is deliberately
  deferred.
- Transcript evidence can be sensitive; exports are always redacted.

## Out of scope / follow-up ADRs

- Persistent regression suite ("findings become tests").
- Authorized HTTP target adapter with consent and SSRF controls.
- Judge-disagreement inspector beyond the report row.
- SARIF upload action / GitHub App integration.
- Server-side PDF generation.

## Implementation status (2026-10-25, updated after implementation)

The contract (v1.0) and this ADR are implemented. Status per area:

| Area | State |
|---|---|
| Wire version | **Done.** `app/domain/report.py` (Pydantic, authoritative) + `packages/contracts/report.schema.json` v1.0; legacy `generate_report.py` deleted |
| Report pipeline | **Done.** `application/report/`: `collector.py`, `assembler.py`, `redaction.py`, `service.py`, `renderers/{json,markdown,sarif}.py` |
| SARIF | **Done.** Category rules (`RAVEN/LLM0x-*`), stable fingerprints `sha256(target:attack:category:rule)`, actionable-label filter, `run.properties` counts, `application/sarif+json` |
| Evidence | **Done.** Collector reads scans, profiles, runs, transcripts, verdicts, findings, proposals, approvals, test runs; findings carry `evidence_complete` |
| Utility baseline | **Done.** `TestRunKind.UTILITY_BEFORE` persisted before hardening; over-refusal delta in `before_after.utility` |
| Worker metadata | **Done.** Security/utility results carry `attack_id/category/goal/success_rule/references/version/severity` and benign case metadata |
| Artifact integrity | **Done.** SHA-256 over canonical body (excl. `report_id`/`generated_at`/`integrity`), idempotent `report_artifacts` writes, `X-RAVEN-*` headers, `download=true` disposition |
| Regression promotion | **Done.** Scan-scoped lookup, label restriction (`confirmed_failure`/`likely_failure`/`needs_review`), real catalog `AttackCase`, per-target dedupe (`app/application/catalog.py`) |
| Regression-only mode | **Done.** Full catalog → filter active regressions → cap by budget; empty selection runs zero cases; retest honors the mode |
| SSRF helper | **Open (B8).** `security/ssrf.py` still lacks redirect/DNS-rebinding protection; blocked on the HTTP target adapter (deferred MVP scope) |

Remaining known gaps (non-blocking, tracked): per-scan token totals are not
persisted (`model_usage` token fields are `null`); model-call records are not
persisted as rows; SARIF `invocations.executionSuccessful` is derived from scan
status only.

Implementation is owned by Engineer. The contract must not change without a
new ADR.

## Review gate (2026-10-25)

Resolution of the architecture-review blockers:

1. **B1 — Contract mismatch.** **Closed.** v1.0 emitted by the new pipeline;
   API tests validate the document structure and Pydantic revalidation.
2. **B2 — Canary leak.** **Closed.** `redaction.py` walks the full payload,
   replaces the scan's canary token and PII/secret patterns, drops raw
   `canary_token` keys, truncates transcripts (4000/message, 12000/bundle);
   end-to-end redaction test green for all three formats.
3. **B3 — No artifact integrity.** **Closed.** Hash + idempotent artifacts +
   headers + download disposition; idempotency test green.
4. **B4 — SARIF non-compliance.** **Closed.** Category rules, fingerprints,
   actionable filter, `raven://` locations, `run.properties`, correct media
   type; structural tests green.
5. **B5 — Regression promotion unsafe.** **Closed.** See implementation table;
   six failure-path tests green.
6. **B6 — Regression-only mode false clean.** **Closed.** Fail-closed
   selection with worker tests; empty selection runs zero cases and the
   assembler marks such scans `inconclusive`.
7. **B7 — Missing persistence prerequisites.** **Closed.** `UTILITY_BEFORE`,
   `completed_at`, verdict LLM metadata, transcript/latest-run accessors,
   enriched worker results; additive SQLite migrations in `sqlite.py`.
8. **B8 — SSRF helper unsafe to integrate.** **Open, out of MVP path.** The
   HTTP target adapter is deferred; the helper is not wired into any request
   path. Must be closed before any non-fixture target is enabled.

Merge gate status: `make test` (61 API + 30 worker tests) and `make lint`
(ruff ×2 + tsc) pass; web `next build` passes.

## Post-implementation review round (2026-10-25)

A second review pass over the implementation found and fixed:

- **Truncation was dead code** — `truncate_messages` existed but was never
  called; artifacts claimed truncation while shipping full transcripts.
  Fixed: `truncate_transcripts` walks the payload in `service.generate`
  before hashing.
- **Artifact idempotency was broken** — per-request `report_id`/`generated_at`
  made markdown/SARIF hashes change every GET (unbounded artifact growth) and
  the JSON header pointed at a stale artifact. Fixed: `report_id` is derived
  from the content hash and `generated_at` comes from scan state, so identical
  evidence produces byte-identical projections that dedupe for all formats.
- **SARIF 2.1.0 compliance** — `fingerprint` (removed in 2.1.0) replaced with
  `partialFingerprints.ravenFindingV1`; level now follows severity
  (critical/high → error, medium → warning, low/needs_review → note);
  `automationDetails.id: raven/{target_id}` added; non-standard
  `executionComplete` dropped; `canary_leakage` rule aligned to LLM07 per the
  mapping table.
- **False-clean guard** — rule 5 now requires `not_evaluated == 0` (otherwise
  `inconclusive`), and `regression_detected` results force
  `confirmed_vulnerable`.
- **Transcript egress endpoint redacted** —
  `GET /findings/{id}/transcript` now scrubs messages, tool args, and
  timeline details with the scan canary + PII/secret patterns.
- **Redaction coverage widened** — sensitive payload keys (`api_key`,
  `authorization`, `token`, `secret`, `password`, …) are dropped wholesale;
  `ghp_*`/`AKIA*`/`xox*` token and `x-api-key` header patterns added.
- **Worker regression saves** — `_save_regressions` now persists the real
  catalog `AttackCase` (no stubs) and dedupes per target; a partial unique
  index (`uq_regression_cases_active`) makes the dedupe race-free.
- **Promote endpoint** — `CatalogMissing` maps to 400 instead of a 500.

Known remaining gaps (accepted for the MVP, non-blocking): per-scan token
totals not persisted (`model_usage` token fields `null`); model-call records
not persisted as rows; retest budget is per-phase (a full scan can spend up to
2× `max_model_calls`); summary counts are computed from the before-run;
unknown evidence ref kinds are coerced to `run`; markdown table cells escape
pipes but inline backticks are not escaped; the transcript endpoint resolves
the first run for the attack rather than the finding's exact run ref.
