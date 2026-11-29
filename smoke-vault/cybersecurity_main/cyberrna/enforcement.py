"""
CyberRNA Enforcement Engine
===========================
Executes approved, bounded, and reversible actions on network requests.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict

from cyberrna.policy_controller import PolicyAction


@dataclass
class EnforcementOutcome:
    """The concrete HTTP enforcement decision returned to the proxy layer."""
    action: PolicyAction
    should_forward_upstream: bool
    status_code: int = 200
    headers: Dict[str, str] = field(default_factory=dict)
    body: bytes = b""


class EnforcementEngine:
    """Translates approved PolicyActions into concrete HTTP responses or forward instructions."""

    @classmethod
    def enforce(cls, action: PolicyAction) -> EnforcementOutcome:
        """Generates the appropriate HTTP response or forward authorization."""
        if action == PolicyAction.ALLOW:
            return EnforcementOutcome(
                action=PolicyAction.ALLOW,
                should_forward_upstream=True,
            )

        elif action == PolicyAction.THROTTLE:
            return EnforcementOutcome(
                action=PolicyAction.THROTTLE,
                should_forward_upstream=False,
                status_code=429,
                headers={
                    "Content-Type": "application/json",
                    "Retry-After": "5",
                },
                body=b'{"error": "Too Many Requests", "message": "Rate limit applied by CyberRNA dynamic defense", "retry_after_seconds": 5}\n',
            )

        elif action == PolicyAction.CHALLENGE:
            return EnforcementOutcome(
                action=PolicyAction.CHALLENGE,
                should_forward_upstream=False,
                status_code=401,
                headers={
                    "Content-Type": "application/json",
                    "WWW-Authenticate": "CyberRNA-Challenge realm='SecurityVerification'",
                },
                body=b'{"error": "Challenge Required", "message": "Elevated defensive mode requires verification"}\n',
            )

        elif action == PolicyAction.DROP:
            return EnforcementOutcome(
                action=PolicyAction.DROP,
                should_forward_upstream=False,
                status_code=403,
                headers={"Content-Type": "application/json"},
                body=b'{"error": "Access Denied", "message": "Request blocked by CyberRNA adaptive policy"}\n',
            )

        # Default fallback
        return EnforcementOutcome(action=PolicyAction.ALLOW, should_forward_upstream=True)

