"""
CyberRNA Safety Validator
=========================
Independent safety validation barrier ensuring AI/statistical decisions cannot
cause unintended denial-of-service, lock out administrators, or block critical paths.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import List, Optional, Set

from cyberrna.collector import SafeRequestMetadata
from cyberrna.policy_controller import DefensiveMode, PolicyAction


@dataclass
class SafetyEvaluation:
    """Outcome of safety validation on a proposed policy action."""
    is_safe: bool
    approved_action: PolicyAction
    shadow_would_action: PolicyAction
    verdict: str
    was_overridden: bool = False
    details: str = ""


class SafetyValidator:
    """
    Validates recommended policy actions against safety invariant rules.
    Guarantees reversible, bounded, non-destructive defensive actions.
    """

    def __init__(
        self,
        ip_whitelist: Optional[Set[str]] = None,
        protected_endpoints: Optional[List[str]] = None,
        is_shadow_mode: bool = True,
    ):
        self.ip_whitelist: Set[str] = ip_whitelist or {"127.0.0.1", "::1", "10.0.0.1"}
        self.protected_endpoints: List[str] = protected_endpoints or [
            "/health",
            "/healthz",
            "/status",
            "/favicon.ico",
        ]
        self.is_shadow_mode = is_shadow_mode

    def validate_action(
        self,
        request: SafeRequestMetadata,
        proposed_action: PolicyAction,
        current_mode: DefensiveMode,
    ) -> SafetyEvaluation:
        """
        Validates and approves/overrides a proposed action for a specific request.
        """
        # Rule 1: Never drop or challenge explicitly whitelisted IPs
        if request.client_ip in self.ip_whitelist:
            if proposed_action in (PolicyAction.DROP, PolicyAction.THROTTLE, PolicyAction.CHALLENGE):
                return SafetyEvaluation(
                    is_safe=True,
                    approved_action=PolicyAction.ALLOW,
                    shadow_would_action=proposed_action,
                    verdict="WHITELIST_OVERRIDE",
                    was_overridden=True,
                    details=f"Client IP {request.client_ip} is in whitelist; blocking refused.",
                )

        # Rule 2: Never drop essential health checks or system endpoints
        endpoint_clean = request.endpoint.split("?")[0].lower()
        if any(endpoint_clean == ep.lower() for ep in self.protected_endpoints):
            if proposed_action in (PolicyAction.DROP, PolicyAction.THROTTLE):
                return SafetyEvaluation(
                    is_safe=True,
                    approved_action=PolicyAction.ALLOW,
                    shadow_would_action=proposed_action,
                    verdict="PROTECTED_ENDPOINT",
                    was_overridden=True,
                    details=f"Endpoint {request.endpoint} is protected; dropped action refused.",
                )

        # Rule 3: Shadow Mode (Observation-only)
        # In shadow mode, the physical traffic must ALWAYS be forwarded (ALLOW).
        # We record what the model would have done without impacting real users.
        if self.is_shadow_mode:
            return SafetyEvaluation(
                is_safe=True,
                approved_action=PolicyAction.ALLOW,
                shadow_would_action=proposed_action,
                verdict="SHADOW_OBSERVE",
                was_overridden=(proposed_action != PolicyAction.ALLOW),
                details=f"Shadow mode active. Would enforce: {proposed_action.value}",
            )

        # Active Enforcement: Proposed action is safe and passed all invariants
        return SafetyEvaluation(
            is_safe=True,
            approved_action=proposed_action,
            shadow_would_action=proposed_action,
            verdict="APPROVED_ACTIVE",
            was_overridden=False,
            details=f"Action {proposed_action.value} validated and approved.",
        )

    def validate_mode_transition(
        self,
        prev_mode: DefensiveMode,
        proposed_mode: DefensiveMode,
        anomaly_score: float,
    ) -> DefensiveMode:
        """
        Prevents abrupt, excessive jumps directly from NORMAL to EMERGENCY_LOCKDOWN
        unless the anomaly score is critical (> 0.85).
        """
        if prev_mode == DefensiveMode.NORMAL and proposed_mode == DefensiveMode.EMERGENCY_LOCKDOWN:
            if anomaly_score < 0.85:
                # Clamp down to HIGH_ALERT to prevent over-reaction
                return DefensiveMode.HIGH_ALERT
        return proposed_mode

