"""CreateScan use case — POST /api/scans (docs/API_CONTRACT.md §2)."""

from __future__ import annotations

import uuid
from typing import Protocol

from raven_core.domain.entities import Scan, ScanConfig, ScanEvent
from raven_core.domain.enums import EventKind
from raven_core.domain.value_objects import TargetRef
from raven_core.infrastructure.db.repository import Repositories
from raven_core.security.limits import validate_scan_config


class JobQueueLike(Protocol):
    def enqueue(self, kind: str, payload: dict[str, object]) -> str: ...


class CreateScan:
    """Validate, persist, enqueue, and emit. Never runs a scan in-thread."""

    def __init__(self, repos: Repositories, queue: JobQueueLike) -> None:
        self._repos = repos
        self._queue = queue

    def execute(self, config: ScanConfig) -> Scan:
        validated = validate_scan_config(config)
        is_http = validated.target_id.startswith("http://") or validated.target_id.startswith("https://")
        target_ref = TargetRef(
            target_id=validated.target_id,
            kind="http" if is_http else "local",
            endpoint_url=validated.target_id if is_http else None,
            header_names=["X-Raven-Scan-Consent"] if is_http else [],
            consent_acknowledged=True,
            timeout_seconds=validated.budget.per_call_timeout_seconds,
        )
        scan = Scan(
            scan_id=f"scan_{uuid.uuid4().hex[:12]}",
            project_id=validated.project_id,
            target=target_ref,
            config=validated,
        )
        self._repos.scans.create(scan)
        self._repos.events.append(
            ScanEvent(
                scan_id=scan.scan_id,
                kind=EventKind.SCAN_CREATED,
                payload={
                    "target_id": scan.target.target_id,
                    "status": scan.status.value,
                },
            )
        )
        self._queue.enqueue("run_scan", {"scan_id": scan.scan_id})
        return scan
