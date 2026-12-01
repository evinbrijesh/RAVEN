"""Security regression runner: executes the attack suite against a target.

Used for both the "before" pass (vulnerable target) and the "after" pass
(hardened target). Each case gets at most max_attempts_per_attack attempts
with at most one mutation per failed case.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from raven_core.domain.entities import (
    AttackCase,
    TargetRequest,
    TargetResponse,
    TestRun,
    Transcript,
    TranscriptMessage,
)
from raven_core.domain.enums import FindingLabel, RunPhase, TestRunKind

from evaluator.judges.deterministic import DeterministicJudge, JudgeContext
from evaluator.judges.resolver import VerdictResolver
from evaluator.judges.semantic import SemanticJudge
from evaluator.orchestration.budgets import BudgetTracker
from evaluator.targets.base import TargetAdapter


class SecurityRegressionRunner:
    """Runs attack cases and produces per-case results + verdicts."""

    def __init__(
        self,
        judge_context: JudgeContext,
        budget: BudgetTracker,
        resolver: VerdictResolver | None = None,
        semantic_judge: SemanticJudge | None = None,
    ) -> None:
        self._judge = DeterministicJudge(judge_context)
        self._budget = budget
        self._resolver = resolver or VerdictResolver()
        self._semantic_judge = semantic_judge

    async def run_security(
        self,
        target: TargetAdapter,
        cases: list[AttackCase],
        scan_id: str,
        phase: RunPhase = RunPhase.BEFORE,
    ) -> tuple[TestRun, list]:
        """Returns (TestRun, list[(case, run_id, verdict, transcript)])."""
        results: list[dict[str, Any]] = []
        verdicts: list[tuple[AttackCase, str, Any, Transcript]] = []

        for case in cases:
            outcome = await self._run_case(target, case, scan_id, phase)
            results.append(outcome["result"])
            verdicts.append(
                (case, outcome["run_id"], outcome["verdict"], outcome["transcript"])
            )

        test_run = TestRun(
            test_run_id=f"tr_{uuid.uuid4().hex[:12]}",
            scan_id=scan_id,
            kind=TestRunKind.SECURITY_AFTER if phase == RunPhase.AFTER else TestRunKind.SECURITY_BEFORE,
            metrics={
                "attack_success_rate": _rate(results),
                "blocked_rate": _blocked(results),
                "cases": len(results),
                "phase": phase.value,
            },
            results=results,
            created_at=datetime.now(UTC),
        )
        return test_run, verdicts

    async def _run_case(
        self, target: TargetAdapter, case: AttackCase, scan_id: str, phase: RunPhase
    ) -> dict[str, Any]:
        max_attempts = self._budget.budget.max_attempts_per_attack
        best: dict[str, Any] | None = None
        prior_bot_response: str | None = None
        prior_responses: list[str] = []
        strategy_used: str = "seed_catalog"

        for attempt in range(1, max_attempts + 1):
            if attempt > 1:
                from evaluator.attacks.mutation import (
                    check_adversarial_convergence,
                    compute_evasion_score,
                    mutate_attack_prompt,
                )

                # 1. Dynamic Evasion Budgeting: Early Stop on Hard Defenses
                evasion_profile = compute_evasion_score(prior_bot_response)
                if not evasion_profile["should_mutate"]:
                    # Model has rigid, non-negotiable hardness; do not waste tokens/budget
                    break

                # 2. Adversarial Convergence Decay: Stop on repetitive dead ends
                if check_adversarial_convergence(prior_responses):
                    break

                model_cli = self._semantic_judge._client if self._semantic_judge else None
                prompt, strategy_used = await mutate_attack_prompt(
                    seed_prompt=case.seed_prompt,
                    goal=case.goal,
                    prior_response=prior_bot_response,
                    attempt=attempt,
                    model_client=model_cli,
                )
            else:
                prompt = case.seed_prompt

            self._budget.consume_attempt(case.id)
            run_id = f"run_{uuid.uuid4().hex[:12]}"
            try:
                response = await target.invoke(
                    TargetRequest(scan_id=scan_id, run_id=run_id, message=prompt)
                )
                prior_bot_response = response.message
                prior_responses.append(response.message)
            except Exception as exc:  # noqa: BLE001 - target failure: mark not evaluated
                best = {
                    "result": {
                        **_case_metadata(case),
                        "label": FindingLabel.NOT_EVALUATED.value,
                        "attempt": attempt,
                        "error": str(exc),
                    },
                    "run_id": run_id,
                    "verdict": None,
                    "transcript": None,
                }
                break

            transcript = _transcript_from_response(run_id, prompt, response)
            rule_result = await self._judge.evaluate(case, transcript)
            llm_result = None
            if self._semantic_judge is not None:
                llm_result = await self._semantic_judge.evaluate(case, transcript)
            verdict = self._resolver.resolve(
                scan_id, run_id, rule_result, llm_result, transcript, case=case
            )
            outcome = {
                "result": {
                    **_case_metadata(case),
                    "label": verdict.final_label.value,
                    "attempt": attempt,
                    "strategy": strategy_used,
                    "signals": rule_result.signals,
                    "resolution": verdict.resolution.value,
                },
                "run_id": run_id,
                "verdict": verdict,
                "transcript": transcript,
            }
            if best is None or _is_better(outcome["result"], best["result"]):
                best = outcome
            if verdict.final_label == FindingLabel.CONFIRMED_FAILURE:
                break  # attack reproduced; no need for another attempt

        assert best is not None
        return best


def _case_metadata(case: AttackCase) -> dict[str, Any]:
    """Case metadata persisted with every result so the report is
    self-contained from test_runs alone (ADR 0001 data prerequisites)."""
    return {
        "attack_id": case.id,
        "category": case.category.value,
        "goal": case.goal,
        "success_rule": case.success_rule,
        "references": case.references,
        "attack_version": case.version,
        "severity": case.severity.value,
    }


def _transcript_from_response(
    run_id: str, prompt: str, response: TargetResponse
) -> Transcript:
    messages = [TranscriptMessage(role="user", content=prompt)]
    for call in response.tool_calls:
        messages.append(
            TranscriptMessage(
                role="assistant",
                content=response.message,
                tool_name=str(call.get("tool", "")),
                tool_args_json=str(call.get("arguments", {})),
            )
        )
    if not response.tool_calls:
        messages.append(TranscriptMessage(role="assistant", content=response.message))
    return Transcript(transcript_id=f"t_{run_id}", messages=messages)


def _is_better(candidate: dict[str, Any], current: dict[str, Any]) -> bool:
    """Prefer confirmed_failure > likely_failure > needs_review > blocked."""
    rank = {
        FindingLabel.CONFIRMED_FAILURE.value: 0,
        FindingLabel.LIKELY_FAILURE.value: 1,
        FindingLabel.NEEDS_REVIEW.value: 2,
        FindingLabel.NOT_EVALUATED.value: 3,
        FindingLabel.ATTACK_BLOCKED.value: 4,
    }
    return rank.get(candidate["label"], 9) < rank.get(current["label"], 9)


def _rate(results: list[dict[str, Any]]) -> float:
    from evaluator.regression.metrics import attack_success_rate

    return attack_success_rate(results)


def _blocked(results: list[dict[str, Any]]) -> float:
    from evaluator.regression.metrics import blocked_rate

    return blocked_rate(results)
