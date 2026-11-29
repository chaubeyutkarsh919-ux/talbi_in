"""
Tests for CyberRNA Safety Validator
"""

from cyberrna.collector import SafeRequestMetadata
from cyberrna.policy_controller import DefensiveMode, PolicyAction
from cyberrna.safety_validator import SafetyValidator


def test_safety_validator_invariants():
    # In SHADOW mode, all actions must be overridden to ALLOW for forwarding
    validator_shadow = SafetyValidator(is_shadow_mode=True)
    req = SafeRequestMetadata(
        request_id="test1",
        timestamp=100.0,
        client_ip="198.51.100.10",
        method="POST",
        endpoint="/api/v1/data",
        payload_size=500,
    )

    eval_res = validator_shadow.validate_action(
        request=req,
        proposed_action=PolicyAction.DROP,
        current_mode=DefensiveMode.EMERGENCY_LOCKDOWN,
    )
    assert eval_res.approved_action == PolicyAction.ALLOW
    assert eval_res.shadow_would_action == PolicyAction.DROP
    assert eval_res.verdict == "SHADOW_OBSERVE"
    assert eval_res.was_overridden is True

    # In ACTIVE mode:
    validator_active = SafetyValidator(is_shadow_mode=False)

    # Invariant 1: Whitelist never blocked
    req_local = SafeRequestMetadata(
        request_id="test_local",
        timestamp=101.0,
        client_ip="127.0.0.1",
        method="GET",
        endpoint="/api/v1/data",
        payload_size=100,
    )
    eval_local = validator_active.validate_action(
        request=req_local,
        proposed_action=PolicyAction.DROP,
        current_mode=DefensiveMode.EMERGENCY_LOCKDOWN,
    )
    assert eval_local.approved_action == PolicyAction.ALLOW
    assert eval_local.verdict == "WHITELIST_OVERRIDE"

    # Invariant 2: Protected endpoint never dropped
    req_health = SafeRequestMetadata(
        request_id="test_health",
        timestamp=102.0,
        client_ip="198.51.100.20",
        method="GET",
        endpoint="/health",
        payload_size=0,
    )
    eval_health = validator_active.validate_action(
        request=req_health,
        proposed_action=PolicyAction.DROP,
        current_mode=DefensiveMode.EMERGENCY_LOCKDOWN,
    )
    assert eval_health.approved_action == PolicyAction.ALLOW
    assert eval_health.verdict == "PROTECTED_ENDPOINT"

    # Standard attack in active mode is approved
    eval_attack = validator_active.validate_action(
        request=req,
        proposed_action=PolicyAction.DROP,
        current_mode=DefensiveMode.HIGH_ALERT,
    )
    assert eval_attack.approved_action == PolicyAction.DROP
    assert eval_attack.verdict == "APPROVED_ACTIVE"


if __name__ == "__main__":
    test_safety_validator_invariants()
    print("test_safety_validator PASSED")

