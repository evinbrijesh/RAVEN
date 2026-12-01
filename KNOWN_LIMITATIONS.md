# Known Limitations — RAVEN v1.0.2

**Release Classification**: Self-Hosted / Developer Preview  
**Target Audience**: Security engineers, LLM application developers, and AI red-teamers deploying locally or in private VPCs.

### Capability Matrix

**Supported:**
- ShopHelper local target
- Authorized HTTP target, subject to documented limitations
- MCP in-process and stdio structured dispatch
- Deterministic evidence checks
- Human approval and retesting
- raven-shield runtime policies
- CLI and SARIF regression output
- Selected OWASP LLM 2025 mappings

**Experimental or Limited:**
- SSE MCP transport
- External HTTP target hardening
- Multi-user deployments
- Cloud hosting
- Broad OWASP Top 10 coverage
- Production-scale distributed execution

---

## 1. Supported Capabilities in Alpha

- **Local & Bounded Evaluation**:
  - Built-in zero-config target: `shophelper-local` (in-memory customer support agent with canary tokens and refund tool).
  - Authorized external HTTP/REST targets with strict SSRF defense, loopback validation, explicit scan consent header (`X-Raven-Scan-Consent: true`), and HTTP redirect blocking (`follow_redirects=False`).
  - Structured MCP Tool Evaluation (`stdio://` subprocess and in-process execution) with required-argument validation and unknown-tool rejection.
- **Deterministic Evidence Checks**:
  - Fast, reproducible checks (canary token regex, tool misuse assertions, PII leakage rules) execute before and independently of any semantic LLM judges.
  - Multi-round judge consensus with fallback to deterministic rule intercept if semantic judges time out.
- **Human-Supervised Hardening**:
  - Interactive policy and prompt proposal review with human approval gate before retesting temporary hardened targets.
  - Paired utility preservation retesting to detect benign regressions.
- **Evidence & Audit Bundles**:
  - Full cryptographic verification with SHA-256 digests and audit ZIP bundle export (SARIF 2.1.0, Markdown summary, canonical JSON, and redacted transcripts).
- **Control Plane Security**:
  - Token-derived project authorization (Bearer token / API key mapping to tenant project IDs).
  - Startup safeguard: Refuses network binding (`0.0.0.0`) in production/staging environments if authentication is disabled.
- **Runtime Guardrails**:
  - `raven-shield`: Python SDK middleware enforcing tool call schema validation, canary egress scrubbing, rate limits, and cross-field context claims. Supports dry-run (shadow) mode for observing violations before enforcing them.

---

## 2. Known Limitations & Out-of-Scope Items

### Model Context Protocol (MCP) Transports
- **stdio and in-process**: Fully supported with structured tool-call dispatch.
- **SSE Transport (`mcp://...`)**: Experimental. Remote SSE endpoints over untrusted networks require manual reverse-proxy authentication and TLS termination.
- **Discovery**: Only tools exposed in `tools/list` are callable. Dynamic runtime schema injection is treated as a security violation (Catalog `A-13`, `A-14`).

### Target Hardening Scope
- Automated hardening applies only to **ShopHelper** or targets that expose a temporary hot-reloading policy hook. For generic external HTTP endpoints, RAVEN produces reviewable hardening diffs (system prompt patches and runtime policy definitions) for developers to manually commit to their application repos.

### Authentication & Multi-Tenancy
- Designed for **self-hosted and single-tenant/team private deployments**.
- Authentication uses static Bearer tokens and API key-to-project mappings (`RAVEN_API_KEYS`).
- OAuth2/OIDC, SAML, and fine-grained enterprise RBAC are planned for future beta releases.

### Catalog Coverage
- Versioned mappings are grounded in **OWASP Top 10 for LLM Applications 2025** and **MITRE ATLAS v4.1.0**.
- The catalog covers selected prompt injection, canary leakage, sensitive data exposure, and tool misuse attack vectors (`A-01` to `A-18`). It does not claim exhaustive coverage of all possible adversarial modalities (e.g. multimodal audio/video injection, physical side-channels).

### Network & Infrastructure
- The control plane and evaluation worker communicate via SQLite and local filesystem storage. Distributed multi-node worker fleets (e.g. Celery/Redis, Kubernetes Job queues) are deferred to subsequent releases.
