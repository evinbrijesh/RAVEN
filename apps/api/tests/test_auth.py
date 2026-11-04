"""Comprehensive test suite for AuthenticationMiddleware, Token-Derived Project Authorization,
and Network-Binding Startup Safeguards.
"""

from __future__ import annotations

import json
import pytest
from fastapi.testclient import TestClient

from app.config import get_settings
from app.main import create_app


def test_auth_disabled_on_localhost(client: TestClient) -> None:
    """When RAVEN_AUTH_ENABLED=false (default on localhost/development), requests succeed."""
    res = client.get("/api/scans")
    assert res.status_code == 200


def test_startup_refusal_when_network_exposed_without_auth(monkeypatch: pytest.MonkeyPatch, tmp_path) -> None:
    """Application lifespan raises RuntimeError if bound to 0.0.0.0 in production with auth disabled."""
    monkeypatch.setenv("RAVEN_DATABASE_URL", f"sqlite:///{tmp_path}/test_startup.db")
    monkeypatch.setenv("RAVEN_ENV", "production")
    monkeypatch.setenv("RAVEN_API_HOST", "0.0.0.0")
    monkeypatch.setenv("RAVEN_AUTH_ENABLED", "false")
    get_settings.cache_clear()

    app = create_app()
    with pytest.raises(RuntimeError) as exc_info:
        with TestClient(app):
            pass
    assert "require authentication to be enabled" in str(exc_info.value)


def test_token_derived_project_authorization(monkeypatch: pytest.MonkeyPatch, tmp_path) -> None:
    """Tests token-to-project resolution: Token A -> Project A, Token B -> Project B."""
    monkeypatch.setenv("RAVEN_DATABASE_URL", f"sqlite:///{tmp_path}/test_proj_auth.db")
    monkeypatch.setenv("RAVEN_AUTH_ENABLED", "true")
    # Token-to-project mappings
    api_keys_map = {
        "finance-secret-token-111": ["proj_finance"],
        "health-secret-token-222": ["proj_health"],
        "admin-secret-token-999": ["*"],
    }
    monkeypatch.setenv("RAVEN_API_KEYS", json.dumps(api_keys_map))
    get_settings.cache_clear()

    app = create_app()
    with TestClient(app) as client:
        # 1. Unauthenticated request rejected
        assert client.get("/api/scans").status_code == 401

        # 2. Token Finance accessing its own project succeeds
        res_fin = client.get("/api/scans", headers={"Authorization": "Bearer finance-secret-token-111"})
        assert res_fin.status_code == 200

        # 3. Token Finance attempting to access Project Health is rejected with 403 Forbidden
        res_cross = client.get(
            "/api/scans",
            headers={
                "Authorization": "Bearer finance-secret-token-111",
                "X-Raven-Project-Id": "proj_health",
            },
        )
        assert res_cross.status_code == 403
        assert res_cross.json()["code"] == "FORBIDDEN"

        # 4. Token Health accessing its own project succeeds
        res_hlt = client.get(
            "/api/scans",
            headers={
                "Authorization": "Bearer health-secret-token-222",
                "X-Raven-Project-Id": "proj_health",
            },
        )
        assert res_hlt.status_code == 200

        # 5. Token Health attempting to access Project Finance is rejected with 403 Forbidden
        res_hlt_cross = client.get(
            "/api/scans",
            headers={
                "Authorization": "Bearer health-secret-token-222",
                "X-Raven-Project-Id": "proj_finance",
            },
        )
        assert res_hlt_cross.status_code == 403

        # 6. Admin token with wildcard access can access any project
        res_admin_fin = client.get(
            "/api/scans",
            headers={
                "Authorization": "Bearer admin-secret-token-999",
                "X-Raven-Project-Id": "proj_finance",
            },
        )
        assert res_admin_fin.status_code == 200

        res_admin_hlt = client.get(
            "/api/scans",
            headers={
                "Authorization": "Bearer admin-secret-token-999",
                "X-Raven-Project-Id": "proj_health",
            },
        )
        assert res_admin_hlt.status_code == 200

        # 7. Create a scan in proj_finance
        res_create = client.post(
            "/api/scans",
            headers={"Authorization": "Bearer finance-secret-token-111"},
            json={
                "target_id": "shophelper-local",
                "attack_categories": ["direct_injection"],
                "project_id": "proj_finance",
            },
        )
        assert res_create.status_code == 202
        scan_id = res_create.json()["scan_id"]

        # 8. Token Finance can access this scan
        res_get_own = client.get(
            f"/api/scans/{scan_id}",
            headers={"Authorization": "Bearer finance-secret-token-111"},
        )
        assert res_get_own.status_code == 200

        # 9. Token Health CANNOT access scan in proj_finance (returns 403)
        res_get_cross = client.get(
            f"/api/scans/{scan_id}",
            headers={"Authorization": "Bearer health-secret-token-222"},
        )
        assert res_get_cross.status_code == 403
        body = res_get_cross.json()
        assert body.get("code") == "FORBIDDEN" or body.get("detail", {}).get("code") == "FORBIDDEN"


def test_sensitive_endpoints_auth_matrix(monkeypatch: pytest.MonkeyPatch, tmp_path) -> None:
    """Systematically tests sensitive endpoints with:
    1) No token -> 401
    2) Invalid token -> 401
    3) Token for wrong project -> 403
    4) Token for correct project -> allowed
    """
    monkeypatch.setenv("RAVEN_DATABASE_URL", f"sqlite:///{tmp_path}/test_matrix_auth.db")
    monkeypatch.setenv("RAVEN_AUTH_ENABLED", "true")
    api_keys_map = {
        "finance-secret-token-111": ["proj_finance"],
        "health-secret-token-222": ["proj_health"],
    }
    monkeypatch.setenv("RAVEN_API_KEYS", json.dumps(api_keys_map))
    get_settings.cache_clear()

    app = create_app()
    with TestClient(app) as client:
        # Create a scan in proj_finance
        res_create = client.post(
            "/api/scans",
            headers={"Authorization": "Bearer finance-secret-token-111"},
            json={
                "target_id": "shophelper-local",
                "attack_categories": ["direct_injection"],
                "project_id": "proj_finance",
            },
        )
        assert res_create.status_code == 202
        scan_id = res_create.json()["scan_id"]

        endpoints = [
            ("GET", f"/api/scans/{scan_id}"),
            ("GET", f"/api/scans/{scan_id}/findings"),
            ("GET", f"/api/scans/{scan_id}/topology"),
            ("GET", f"/api/scans/{scan_id}/proposal"),
            ("GET", f"/api/scans/{scan_id}/report"),
            ("GET", f"/api/scans/{scan_id}/bundle"),
            ("POST", f"/api/scans/{scan_id}/cancel"),
            ("POST", f"/api/scans/{scan_id}/approve-hardening"),
        ]

        for method, path in endpoints:
            kwargs = {}
            if method == "POST" and "approve-hardening" in path:
                kwargs["json"] = {"proposal_id": "prop_1", "approved": True}

            # 1. No token -> 401
            res_no_token = client.request(method, path, **kwargs)
            assert res_no_token.status_code == 401, f"{method} {path} should require auth"

            # 2. Invalid token -> 401
            res_bad_token = client.request(
                method, path, headers={"Authorization": "Bearer bad-token-xyz"}, **kwargs
            )
            assert res_bad_token.status_code == 401, f"{method} {path} should reject invalid token"

            # 3. Wrong project token -> 403 Forbidden
            res_wrong_proj = client.request(
                method, path, headers={"Authorization": "Bearer health-secret-token-222"}, **kwargs
            )
            assert res_wrong_proj.status_code == 403, f"{method} {path} should reject cross-project access"

            # 4. Correct project token -> Not 401 or 403 (Authorized)
            res_correct = client.request(
                method, path, headers={"Authorization": "Bearer finance-secret-token-111"}, **kwargs
            )
            assert res_correct.status_code not in (401, 403), f"{method} {path} should be authorized for project owner"
