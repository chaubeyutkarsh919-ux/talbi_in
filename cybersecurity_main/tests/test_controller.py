"""
Tests for CyberRNA Policy Controller & Defensive State Machine
"""

from cyberrna.collector import EndpointCategory, SafeRequestMetadata
from cyberrna.policy_controller import DefensiveMode, PolicyAction, PolicyController


def test_policy_escalation_and_cooldown():
    controller = PolicyController(cooldown_required=2)
    assert controller.current_mode == DefensiveMode.NORMAL

    # Anomaly with high score escalates to HIGH_ALERT
    prev, new_mode = controller.transition(is_anomaly=True, anomaly_score=0.70, suspicious_ips=["192.0.2.1"])
    assert new_mode == DefensiveMode.HIGH_ALERT
    assert "192.0.2.1" in controller.blocked_ips

    # Severe anomaly escalates to EMERGENCY_LOCKDOWN
    prev, new_mode = controller.transition(is_anomaly=True, anomaly_score=0.90, suspicious_ips=["192.0.2.2"])
    assert new_mode == DefensiveMode.EMERGENCY_LOCKDOWN

    # Clean batch 1 (cooldown requires 2 clean batches)
    prev, new_mode = controller.transition(is_anomaly=False, anomaly_score=0.10, suspicious_ips=[])
    assert new_mode == DefensiveMode.EMERGENCY_LOCKDOWN

    # Clean batch 2 -> steps down to HIGH_ALERT
    prev, new_mode = controller.transition(is_anomaly=False, anomaly_score=0.10, suspicious_ips=[])
    assert new_mode == DefensiveMode.HIGH_ALERT

    # Clean batches step down to ELEVATED then NORMAL
    controller.transition(is_anomaly=False, anomaly_score=0.10, suspicious_ips=[])
    controller.transition(is_anomaly=False, anomaly_score=0.10, suspicious_ips=[])
    assert controller.current_mode == DefensiveMode.ELEVATED

    controller.transition(is_anomaly=False, anomaly_score=0.10, suspicious_ips=[])
    controller.transition(is_anomaly=False, anomaly_score=0.10, suspicious_ips=[])
    assert controller.current_mode == DefensiveMode.NORMAL
    assert len(controller.blocked_ips) == 0


def test_action_recommendation():
    controller = PolicyController()
    req = SafeRequestMetadata(
        request_id="test1",
        timestamp=100.0,
        client_ip="192.0.2.5",
        method="GET",
        endpoint="/api/items",
        payload_size=500,
    )

    # In NORMAL mode -> ALLOW
    assert controller.recommend_action(req) == PolicyAction.ALLOW

    # In ELEVATED mode -> sensitive challenged, large payload throttled
    controller.current_mode = DefensiveMode.ELEVATED
    sensitive_req = SafeRequestMetadata(
        request_id="test2",
        timestamp=101.0,
        client_ip="192.0.2.5",
        method="POST",
        endpoint="/admin/login",
        payload_size=500,
        category=EndpointCategory.ADMIN,
    )
    assert controller.recommend_action(sensitive_req) == PolicyAction.CHALLENGE

    # In HIGH_ALERT mode -> blocked IP dropped
    controller.current_mode = DefensiveMode.HIGH_ALERT
    controller.blocked_ips.add("192.0.2.99")
    bad_req = SafeRequestMetadata(
        request_id="test3",
        timestamp=102.0,
        client_ip="192.0.2.99",
        method="GET",
        endpoint="/index.html",
        payload_size=100,
    )
    assert controller.recommend_action(bad_req) == PolicyAction.DROP


if __name__ == "__main__":
    test_policy_escalation_and_cooldown()
    test_action_recommendation()
    print("test_controller PASSED")

