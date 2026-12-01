"""Authentication and token-derived project authorization for RAVEN control plane.

Supports Bearer token / API-Key authentication:
- Header: Authorization: Bearer <key>
- Header: X-Raven-API-Key: <key>

Security Architecture:
- Local single-user mode: Authentication may be disabled only when API binds strictly to localhost.
  If bound to non-localhost (e.g. 0.0.0.0, public interfaces) without auth, startup is blocked.
- Token-Derived Project Scoping:
  The token is looked up in server configuration (api_keys mapping or master api_key).
  The server assigns permitted project IDs directly from the token principal, never trusting
  arbitrary client-supplied project headers to expand privilege.
- Principle:
  Bearer token -> identity -> permitted_projects -> authorize.
  Client X-Raven-Project-Id header can only narrow down to one of the token's allowed projects.
"""

from __future__ import annotations

import hmac
from dataclasses import dataclass, field

from fastapi import Depends, Header, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from raven_core.config import Settings, get_settings


@dataclass
class AuthContext:
    authenticated: bool
    principal_id: str
    allowed_projects: list[str] = field(default_factory=lambda: ["*"])
    active_project_id: str = "default"


_bearer_security = HTTPBearer(auto_error=False)


def resolve_token_principal(token: str, settings: Settings) -> tuple[str, list[str]] | None:
    """Resolve token to (principal_id, allowed_projects). Constant-time comparisons used."""
    token_bytes = token.encode("utf-8")

    # 1. Check api_keys dictionary mapping: key -> [project_ids]
    if settings.api_keys:
        for registered_key, allowed_projects in settings.api_keys.items():
            if hmac.compare_digest(token_bytes, registered_key.encode("utf-8")):
                return registered_key[:8] + "...", list(allowed_projects)

    # 2. Check master api_key
    if settings.api_key and hmac.compare_digest(token_bytes, settings.api_key.encode("utf-8")):
        # Master key has access to default or all projects
        return "master_admin", ["*"]

    return None


def get_auth_context(
    request: Request,
    auth_header: HTTPAuthorizationCredentials | None = Depends(_bearer_security),
    x_api_key: str | None = Header(default=None, alias="X-Raven-API-Key"),
    x_project_id: str | None = Header(default=None, alias="X-Raven-Project-Id"),
    settings: Settings = Depends(get_settings),
) -> AuthContext:
    """Validate Bearer token or X-Raven-API-Key and derive project authorization."""
    # Check if auth is disabled
    if not settings.auth_enabled:
        # Localhost single-user bypass
        req_project = x_project_id or settings.default_project_id
        return AuthContext(
            authenticated=True,
            principal_id="local_user",
            allowed_projects=["*"],
            active_project_id=req_project,
        )

    token = None
    if auth_header and auth_header.credentials:
        token = auth_header.credentials
    elif x_api_key:
        token = x_api_key

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "UNAUTHORIZED", "message": "Missing API Key or Bearer token"},
            headers={"WWW-Authenticate": "Bearer"},
        )

    resolved = resolve_token_principal(token, settings)
    if resolved is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "UNAUTHORIZED", "message": "Invalid API Key or Bearer token"},
            headers={"WWW-Authenticate": "Bearer"},
        )

    principal_id, allowed_projects = resolved

    # Derive active project: client may request a project, but it must be in allowed_projects
    if "*" in allowed_projects:
        active_project = x_project_id or settings.default_project_id
    else:
        if x_project_id:
            if x_project_id not in allowed_projects:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail={
                        "code": "FORBIDDEN",
                        "message": f"Token is not authorized for requested project '{x_project_id}'.",
                    },
                )
            active_project = x_project_id
        else:
            active_project = allowed_projects[0] if allowed_projects else settings.default_project_id

    return AuthContext(
        authenticated=True,
        principal_id=principal_id,
        allowed_projects=allowed_projects,
        active_project_id=active_project,
    )


def verify_project_access(
    resource_project_id: str,
    auth_ctx: AuthContext,
) -> None:
    """Verifies that the authenticated context has permission to access the resource's project.
    
    Returns HTTP 403 Forbidden on cross-project access attempts.
    """
    if "*" in auth_ctx.allowed_projects:
        return

    if resource_project_id not in auth_ctx.allowed_projects:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "FORBIDDEN",
                "message": f"Access denied to project '{resource_project_id}'. Allowed projects: {auth_ctx.allowed_projects}.",
            },
        )
