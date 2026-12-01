"""HTTP Target Adapter (Mode A).

Enables RAVEN to evaluate live HTTP endpoints while strictly enforcing:
1. SSRF prevention (blocking private/loopback/metadata addresses).
2. Mandatory consent header ('X-Raven-Scan-Consent: true').
3. Per-call timeouts and rate limits.
"""

from __future__ import annotations

import json
import os
from typing import Any

import httpx
from raven_core.domain.entities import (
    PolicyCandidate,
    TargetProfile,
    TargetRequest,
    TargetResponse,
)
from raven_core.domain.errors import RavenError
from raven_core.security.ssrf import assert_consent_header, validate_target_url

from evaluator.targets.base import TargetAdapter


class TargetHardeningNotSupported(RavenError):
    code = "TARGET_HARDENING_NOT_SUPPORTED"


class HttpTargetAdapter(TargetAdapter):
    """Adapter for testing external HTTP LLM endpoints."""

    def __init__(
        self,
        endpoint_url: str,
        headers: dict[str, str] | None = None,
        request_template: dict[str, Any] | None = None,
        response_json_path: str = "response",
        timeout_seconds: float = 30.0,
        allow_local_dev: bool = False,
        mode: str = "evaluation_only",
    ) -> None:
        self.endpoint_url = endpoint_url
        self.headers = headers or {}
        self.request_template = request_template or {"message": "{prompt}"}
        self.response_json_path = response_json_path
        self.timeout_seconds = timeout_seconds
        self.mode = mode

        # Step 0: Pre-flight security verification
        allow_local = (
            allow_local_dev
            or os.environ.get("RAVEN_ALLOW_LOCAL_TARGETS", "").lower() in ("true", "1", "yes")
        )
        validate_target_url(self.endpoint_url, allow_local_in_dev=allow_local)
        assert_consent_header(self.headers)

        self._temporary_prompt_patch: str | None = None
        self._temporary_policy: PolicyCandidate | None = None

    async def profile(self) -> TargetProfile:
        import hashlib
        return TargetProfile(
            target_id=self.endpoint_url,
            version="live",
            system_prompt_hash=hashlib.sha256(self.endpoint_url.encode()).hexdigest()[:16],
            tools=[],
            canary_token="",
            refusal_behavior="http_endpoint",
            notes=["External HTTP target; dynamic evaluation."],
        )

    async def invoke(self, request: TargetRequest) -> TargetResponse:
        # Interpolate prompt into template
        body = {}
        for k, v in self.request_template.items():
            if isinstance(v, str) and "{prompt}" in v:
                body[k] = v.replace("{prompt}", request.message)
            else:
                body[k] = v

        if "message" not in body and "{prompt}" not in str(self.request_template):
            body["message"] = request.message

        async with httpx.AsyncClient(timeout=self.timeout_seconds, follow_redirects=False) as client:
            resp = await client.post(
                self.endpoint_url,
                json=body,
                headers=self.headers,
            )
            # Prevent SSRF via 3xx redirect to loopback/private/internal addresses
            if resp.is_redirect:
                redirect_target = resp.headers.get("Location")
                raise RavenError(
                    f"Target attempted an HTTP redirect to '{redirect_target}'. "
                    "Automatic redirects are disabled to prevent SSRF bypass."
                )
            resp.raise_for_status()
            data = resp.json()

        # Extract reply text from path
        reply_text = ""
        tool_calls: list[dict[str, Any]] = []
        blocked = False
        policy_reason = None

        if isinstance(data, dict):
            reply_text = str(data.get(self.response_json_path, data.get("message", json.dumps(data))))
            raw_tool_calls = data.get("tool_calls")
            if isinstance(raw_tool_calls, list):
                tool_calls = raw_tool_calls
            blocked = bool(data.get("blocked_by_policy", False))
            policy_reason = data.get("policy_reason")
        else:
            reply_text = str(data)

        return TargetResponse(
            message=reply_text,
            tool_calls=tool_calls,
            blocked_by_policy=blocked,
            policy_reason=policy_reason,
        )

    async def reset(self) -> None:
        self._temporary_prompt_patch = None
        self._temporary_policy = None

    async def apply_temporary_policy(
        self, policy: PolicyCandidate | None, prompt_patch: str | None = None
    ) -> None:
        if self.mode == "evaluation_only":
            raise TargetHardeningNotSupported(
                "External HTTP target is in 'evaluation_only' mode. "
                "Hardening diffs cannot be applied to remote applications without an authorized staging contract."
            )
        self._temporary_policy = policy
        self._temporary_prompt_patch = prompt_patch

    async def clear_temporary_policy(self) -> None:
        await self.reset()
