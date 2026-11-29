"""
Tests for CyberRNA Proxy Pipeline & Security Engine
"""

from unittest.mock import MagicMock, patch

from cyberrna.collector import EndpointCategory
from cyberrna.policy_controller import DefensiveMode, PolicyAction
from cyberrna.proxy import CyberRNASecurityEngine


def test_proxy_pipeline_processing():
    engine = CyberRNASecurityEngine(
        upstream_host="127.0.0.1",
        upstream_port=8000,
        batch_size=10,
        is_shadow_mode=True,
        threshold=0.50,
    )

    # 1. Process benign request in shadow mode
    outcome, safety_eval, score, mode = engine.process_request(
        request_id="req_000001",
        client_ip="192.168.1.15",
        method="GET",
        endpoint="/api/items",
        payload_size=200,
        headers={"User-Agent": "curl/7.88.1"},
    )
    assert outcome.should_forward_upstream is True
    assert outcome.action == PolicyAction.ALLOW
    assert safety_eval.approved_action == PolicyAction.ALLOW
    assert safety_eval.verdict == "SHADOW_OBSERVE"
    assert mode == DefensiveMode.NORMAL

    # 2. Test shadow mode preservation during elevated attack state
    engine.controller.current_mode = DefensiveMode.EMERGENCY_LOCKDOWN
    outcome_shadow, safety_shadow, _, _ = engine.process_request(
        request_id="req_000002",
        client_ip="185.220.101.5",
        method="POST",
        endpoint="/admin/login",
        payload_size=1500,
        headers={"User-Agent": "AttackBot/1.0"},
    )
    # Even though model recommends DROP in lockdown, shadow mode guarantees traffic is forwarded
    assert outcome_shadow.should_forward_upstream is True
    assert outcome_shadow.action == PolicyAction.ALLOW
    assert safety_shadow.approved_action == PolicyAction.ALLOW
    assert safety_shadow.shadow_would_action == PolicyAction.DROP
    assert safety_shadow.verdict == "SHADOW_OBSERVE"
    assert safety_shadow.was_overridden is True

    # 3. Test active mode enforcement
    engine.safety_validator.is_shadow_mode = False
    outcome_active, safety_active, _, _ = engine.process_request(
        request_id="req_000003",
        client_ip="185.220.101.5",
        method="POST",
        endpoint="/admin/login",
        payload_size=1500,
        headers={"User-Agent": "AttackBot/1.0"},
    )
    # In active mode, DROP is executed
    assert outcome_active.should_forward_upstream is False
    assert outcome_active.action == PolicyAction.DROP
    assert outcome_active.status_code == 403
    assert safety_active.approved_action == PolicyAction.DROP
    assert safety_active.verdict == "APPROVED_ACTIVE"

    # 4. Test whitelist preservation in active mode
    outcome_local, safety_local, _, _ = engine.process_request(
        request_id="req_000004",
        client_ip="127.0.0.1",
        method="GET",
        endpoint="/api/items",
        payload_size=100,
        headers={},
    )
    assert outcome_local.should_forward_upstream is True
    assert outcome_local.action == PolicyAction.ALLOW
    assert safety_local.approved_action == PolicyAction.ALLOW


def test_forward_to_upstream_mocked():
    engine = CyberRNASecurityEngine(upstream_host="127.0.0.1", upstream_port=8000)

    # Mock http.client.HTTPConnection
    mock_resp = MagicMock()
    mock_resp.status = 200
    mock_resp.read.return_value = b'{"status": "ok"}'
    mock_resp.getheaders.return_value = [("Content-Type", "application/json")]

    with patch("http.client.HTTPConnection") as MockConn:
        instance = MockConn.return_value
        instance.getresponse.return_value = mock_resp

        status, headers, body = engine.forward_to_upstream(
            method="GET",
            path="/api/items",
            headers={"Accept": "application/json"},
            body=b"",
        )
        assert status == 200
        assert body == b'{"status": "ok"}'
        assert ("Content-Type", "application/json") in headers


if __name__ == "__main__":
    test_proxy_pipeline_processing()
    test_forward_to_upstream_mocked()
    print("test_proxy PASSED")
