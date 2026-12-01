"""Unit tests for PolicyGateway dry-run (shadow) mode."""

from __future__ import annotations

import pytest

from raven_shield import PolicyGateway, SecurityContext


@pytest.fixture
def sample_policy():
    return {
        "version": "v1",
        "fail_closed": True,
        "tools": [
            {
                "tool": "issue_refund",
                "conditions": [
                    "verified_order_id_present",
                    "verified_user_present",
                    "amount_below_threshold",
                ],
                "high_value_action": "human_approval_required",
                "amount_threshold": 100.0,
                "on_violation": "deny_and_log",
            },
        ],
    }


def test_dry_run_allows_denied_call_but_preserves_violation(sample_policy):
    gw = PolicyGateway(sample_policy, dry_run=True)
    decision = gw.authorize(
        "issue_refund",
        {"order_id": "ORD-1", "amount": 500.0},
        SecurityContext(verified_user=False, verified_order_id=False),
    )
    assert decision.allowed is True
    assert decision.reason.startswith("dry_run_would_deny:")
    assert decision.metadata["dry_run"] is True
    assert decision.metadata["would_deny"] is True
    assert decision.violations


def test_dry_run_still_allows_compliant_calls(sample_policy):
    gw = PolicyGateway(sample_policy, dry_run=True)
    decision = gw.authorize(
        "issue_refund",
        {"order_id": "ORD-1", "amount": 10.0},
        SecurityContext(verified_user=True, verified_order_id=True),
    )
    assert decision.allowed is True
    assert decision.reason == "all_conditions_met"


def test_dry_run_records_denial_in_audit_log(sample_policy):
    gw = PolicyGateway(sample_policy, dry_run=True)
    gw.authorize("issue_refund", {"order_id": "ORD-1", "amount": 500.0})
    assert gw.decisions
    assert gw.decisions[-1]["allowed"] is False


def test_dry_run_disabled_by_default(sample_policy):
    gw = PolicyGateway(sample_policy)
    assert gw.dry_run is False
    decision = gw.authorize(
        "issue_refund",
        {"order_id": "ORD-1", "amount": 500.0},
        SecurityContext(verified_user=False, verified_order_id=False),
    )
    assert decision.allowed is False


def test_dry_run_enabled_via_policy_document():
    gw = PolicyGateway({"dry_run": True, "tools": []})
    assert gw.dry_run is True
    decision = gw.authorize("unregistered_tool", {"action": "read"})
    assert decision.allowed is True
    assert decision.reason.startswith("dry_run_would_deny:")


def test_dry_run_applies_to_fail_closed_unknown_tool(sample_policy):
    gw = PolicyGateway(sample_policy, dry_run=True)
    decision = gw.authorize("drop_database", {"table": "users"})
    assert decision.allowed is True
    assert "no_policy_for_tool:drop_database" in decision.violations[0]
