"""Authentication and authorization middleware for FastAPI."""

from __future__ import annotations

from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

from raven_core.config import get_settings

PUBLIC_PATHS = {"/health", "/ready", "/docs", "/openapi.json", "/redoc"}


class AuthenticationMiddleware(BaseHTTPMiddleware):
    """Enforces Bearer token / X-Raven-API-Key and localhost security check."""

    async def dispatch(self, request: Request, call_next):
        settings = get_settings()

        # Public endpoints bypass
        if request.url.path in PUBLIC_PATHS:
            return await call_next(request)

        # Security check: If bound to non-localhost (e.g. 0.0.0.0 in production),
        # warn/require auth if RAVEN_ENV is production
        if settings.env == "production" and not settings.auth_enabled:
            client_host = request.client.host if request.client else ""
            if client_host not in ("127.0.0.1", "::1", "localhost", "testclient"):
                return JSONResponse(
                    status_code=403,
                    content={
                        "code": "AUTH_REQUIRED",
                        "message": "Production deployments require RAVEN_AUTH_ENABLED=true and RAVEN_API_KEY.",
                    },
                )

        if not settings.auth_enabled:
            return await call_next(request)

        # Auth is enabled: check Authorization header or X-Raven-API-Key
        auth_header = request.headers.get("Authorization")
        api_key_header = request.headers.get("X-Raven-API-Key")

        token = None
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ", 1)[1].strip()
        elif api_key_header:
            token = api_key_header.strip()

        if not token:
            return JSONResponse(
                status_code=401,
                content={
                    "code": "UNAUTHORIZED",
                    "message": "Missing API Key or Bearer token",
                    "detail": {"code": "UNAUTHORIZED", "message": "Missing API Key or Bearer token"},
                },
                headers={"WWW-Authenticate": "Bearer"},
            )

        from raven_core.security.auth import resolve_token_principal
        resolved = resolve_token_principal(token, settings)
        if resolved is None:
            return JSONResponse(
                status_code=401,
                content={
                    "code": "UNAUTHORIZED",
                    "message": "Invalid API Key or Bearer token",
                    "detail": {"code": "UNAUTHORIZED", "message": "Invalid API Key or Bearer token"},
                },
                headers={"WWW-Authenticate": "Bearer"},
            )

        principal_id, allowed_projects = resolved
        requested_project = request.headers.get("X-Raven-Project-Id")
        if requested_project and "*" not in allowed_projects and requested_project not in allowed_projects:
            return JSONResponse(
                status_code=403,
                content={
                    "code": "FORBIDDEN",
                    "message": f"Token is not authorized for requested project '{requested_project}'.",
                    "detail": {
                        "code": "FORBIDDEN",
                        "message": f"Token is not authorized for requested project '{requested_project}'.",
                    },
                },
            )

        request.state.principal_id = principal_id
        request.state.allowed_projects = allowed_projects
        request.state.project_id = requested_project or (allowed_projects[0] if allowed_projects and "*" not in allowed_projects else settings.default_project_id)
        return await call_next(request)
