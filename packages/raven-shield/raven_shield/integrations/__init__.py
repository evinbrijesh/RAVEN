"""Framework integrations for raven-shield."""

from raven_shield.integrations.fastapi import RavenShieldMiddleware
from raven_shield.integrations.langchain import (
    RavenShieldCallbackHandler,
    RavenShieldToolNode,
    RavenToolInterceptor,
    wrap_tool,
)
from raven_shield.integrations.opentelemetry import (
    OpenTelemetrySecurityListener,
    setup_opentelemetry,
    trace_tool_execution,
)

__all__ = [
    "OpenTelemetrySecurityListener",
    "RavenShieldCallbackHandler",
    "RavenShieldMiddleware",
    "RavenShieldToolNode",
    "RavenToolInterceptor",
    "setup_opentelemetry",
    "trace_tool_execution",
    "wrap_tool",
]
