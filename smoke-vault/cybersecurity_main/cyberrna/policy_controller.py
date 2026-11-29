"""
CyberRNA Adaptive Defensive Policy Controller
=============================================
Defines the multi-tiered defensive posture state machine and determines proposed actions.
"""

from __future__ import annotations

from enum import Enum
from typing import Dict, List, Optional, Set, Tuple

from cyberrna.collector import SafeRequestMetadata


class DefensiveMode(Enum):
    """Dynamic posture levels of the CyberRNA firewall."""
    NORMAL = "NORMAL"                         # All traffic forwarded normally
    ELEVATED = "ELEVATED"                     # Sensitive routes challenged, large payloads throttled
    HIGH_ALERT = "HIGH_ALERT"                 # Flagged hostile IPs dropped, active rate limiting
    EMERGENCY_LOCKDOWN = "EMERGENCY_LOCKDOWN" # Only explicitly whitelisted traffic permitted


class PolicyAction(Enum):
    """Actions that can be proposed or enforced on a request."""
    ALLOW = "ALLOW"
    CHALLENGE = "CHALLENGE"
    THROTTLE = "THROTTLE"
    DROP = "DROP"


class PolicyController:
    """
    Manages defense escalation, hysteresis cooldown, and action recommendations.
    """

    def __init__(
        self,
        cooldown_required: int = 2,
        whitelisted_ips: Optional[Set[str]] = None,
    ):
        self.current_mode: DefensiveMode = DefensiveMode.NORMAL
        self.cooldown_required = cooldown_required
        self.consecutive_anomalous_batches: int = 0
        self.consecutive_clean_batches: int = 0
        self.blocked_ips: Set[str] = set()
        self.whitelisted_ips: Set[str] = whitelisted_ips or {"127.0.0.1", "::1", "10.0.0.1"}

    def transition(
        self,
        is_anomaly: bool,
        anomaly_score: float,
        suspicious_ips: List[str],
    ) -> Tuple[DefensiveMode, DefensiveMode]:
        """
        Calculates the state transition based on the batch anomaly evaluation.
        """
        prev_mode = self.current_mode

        if is_anomaly:
            self.consecutive_anomalous_batches += 1
            self.consecutive_clean_batches = 0

            # Register identified rogue IPs
            for ip in suspicious_ips:
                if ip not in self.whitelisted_ips:
                    self.blocked_ips.add(ip)

            # Escalation thresholds
            if anomaly_score >= 0.85 or self.consecutive_anomalous_batches >= 3:
                self.current_mode = DefensiveMode.EMERGENCY_LOCKDOWN
            elif anomaly_score >= 0.65 or self.consecutive_anomalous_batches >= 2:
                self.current_mode = DefensiveMode.HIGH_ALERT
            else:
                if self.current_mode == DefensiveMode.NORMAL:
                    self.current_mode = DefensiveMode.ELEVATED
        else:
            self.consecutive_clean_batches += 1
            self.consecutive_anomalous_batches = 0

            # Cooldown hysteresis: step down one level only after clean consecutive batches
            if self.consecutive_clean_batches >= self.cooldown_required:
                if self.current_mode == DefensiveMode.EMERGENCY_LOCKDOWN:
                    self.current_mode = DefensiveMode.HIGH_ALERT
                    self.consecutive_clean_batches = 0
                elif self.current_mode == DefensiveMode.HIGH_ALERT:
                    self.current_mode = DefensiveMode.ELEVATED
                    self.consecutive_clean_batches = 0
                elif self.current_mode == DefensiveMode.ELEVATED:
                    self.current_mode = DefensiveMode.NORMAL
                    self.consecutive_clean_batches = 0
                    self.blocked_ips.clear()

        return prev_mode, self.current_mode

    def recommend_action(
        self,
        request: SafeRequestMetadata,
        is_batch_anomalous: bool = False,
    ) -> PolicyAction:
        """Determines the proposed action under the current defensive posture."""
        client_ip = request.client_ip

        if client_ip in self.whitelisted_ips:
            return PolicyAction.ALLOW

        if self.current_mode == DefensiveMode.NORMAL:
            return PolicyAction.ALLOW

        elif self.current_mode == DefensiveMode.ELEVATED:
            if request.is_sensitive():
                return PolicyAction.CHALLENGE
            if request.payload_size > 15000:
                return PolicyAction.THROTTLE
            return PolicyAction.ALLOW

        elif self.current_mode == DefensiveMode.HIGH_ALERT:
            if client_ip in self.blocked_ips:
                return PolicyAction.DROP
            if request.is_sensitive():
                return PolicyAction.CHALLENGE
            if request.payload_size > 8000:
                return PolicyAction.THROTTLE
            return PolicyAction.ALLOW

        elif self.current_mode == DefensiveMode.EMERGENCY_LOCKDOWN:
            return PolicyAction.DROP

        return PolicyAction.ALLOW

