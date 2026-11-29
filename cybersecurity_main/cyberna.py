#!/usr/bin/env python3
"""
Adaptive Security & Anomaly Detection Firewall Research Prototype
=================================================================

This starter version monitors requests, evaluates each group of 10 requests, 
detects unusual traffic patterns using an anomaly-detection model (IsolationForest), 
and dynamically adjusts its defensive mode.

DISCLAIMER:
-----------
This is a research prototype designed for studying dynamic defense algorithms,
traffic anomaly evaluation, and adaptive policy adjustment. It is NOT a
production-ready firewall.

Operational Mechanics:
- Monitors incoming requests and batches them into groups of 10.
- Extracts 8 behavioral features per 10-request window (rate, IP entropy, payload size, etc.).
- Machine learning anomaly detection using scikit-learn's IsolationForest with calibrated sigmoid scoring.
- Multi-tier defensive state machine:
    * NORMAL: Baseline logging, full throughput (ALLOW).
    * ELEVATED: Suspicious activity; rate limits & challenges active (CHALLENGE / THROTTLE).
    * HIGH_ALERT: Severe anomaly; hostile IP filtering & drop rules (DROP / THROTTLE).
    * EMERGENCY_LOCKDOWN: Sustained attack; only whitelisted traffic allowed (DROP).
- Automatic hysteresis cooldown: Gradually de-escalates defense mode as traffic returns to normal.
- Modes of operation:
    1. Automated Multi-Phase Research Simulation: Demonstrates normal traffic, DoS flood,
       credential stuffing, payload stuffing, and recovery.
    2. Live HTTP Monitor Server: Exposes a real local HTTP endpoint that ingests real
       HTTP requests and evaluates each group of 10 requests live.
"""

from __future__ import annotations

import argparse
import http.server
import logging
import math
import random
import sys
import threading
import time
from collections import Counter
from dataclasses import dataclass, field
from enum import Enum
from typing import Dict, List, Optional, Set, Tuple

import numpy as np
from sklearn.ensemble import IsolationForest


# ==============================================================================
# Configuration & Constants
# ==============================================================================

DEFAULT_BATCH_SIZE: int = 10
COOLDOWN_BATCHES_REQUIRED: int = 2  # Clean 10-request batches needed before stepping down
BASELINE_BATCH_COUNT: int = 120     # Baseline benign batches for IsolationForest bootstrap
DEFAULT_ANOMALY_THRESHOLD: float = 0.50  # Decision threshold for calibrated anomaly score
DEFAULT_LOG_FILE: str = "simulation_diagnostics.log"

logger = logging.getLogger("cyberna.simulator")
logger.addHandler(logging.NullHandler())


def setup_logging(
    log_file: Optional[str] = DEFAULT_LOG_FILE,
    level: str = "INFO",
    log_to_console: bool = False,
) -> logging.Logger:
    """
    Configures Python's logging module for recording simulator diagnostic events.
    Supports file output for post-simulation investigation and optional console streaming.
    """
    log_level = getattr(logging, level.upper(), logging.INFO) if isinstance(level, str) else level
    logger.setLevel(log_level)
    logger.handlers.clear()
    logger.propagate = False

    formatter = logging.Formatter(
        fmt="%(asctime)s [%(levelname)s] [%(name)s] %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )

    if log_file and log_file.strip().lower() not in ("", "none", "false"):
        file_handler = logging.FileHandler(log_file, mode="a", encoding="utf-8")
        file_handler.setLevel(log_level)
        file_handler.setFormatter(formatter)
        logger.addHandler(file_handler)

    if log_to_console:
        console_handler = logging.StreamHandler(sys.stderr)
        console_handler.setLevel(log_level)
        console_handler.setFormatter(formatter)
        logger.addHandler(console_handler)

    return logger


class TerminalColors:
    RESET = "\033[0m"
    BOLD = "\033[1m"
    DIM = "\033[2m"
    GREEN = "\033[92m"
    YELLOW = "\033[93m"
    RED = "\033[91m"
    CYAN = "\033[96m"
    MAGENTA = "\033[95m"
    WHITE = "\033[97m"
    BG_RED = "\033[41m"
    BG_YELLOW = "\033[43m"
    BG_GREEN = "\033[42m"


# ==============================================================================
# Domain Models & Enums
# ==============================================================================

class DefensiveMode(Enum):
    """Dynamic defensive postures of the research firewall."""
    NORMAL = "NORMAL"                         # All traffic forwarded normally
    ELEVATED = "ELEVATED"                     # Sensitive routes challenged, high payload throttled
    HIGH_ALERT = "HIGH_ALERT"                 # Rogue/hostile IPs dropped, active rate limiting
    EMERGENCY_LOCKDOWN = "EMERGENCY_LOCKDOWN" # Only whitelisted traffic permitted

    @property
    def badge(self) -> str:
        c = TerminalColors
        if self == DefensiveMode.NORMAL:
            return f"{c.GREEN}{c.BOLD}[NORMAL]{c.RESET}"
        elif self == DefensiveMode.ELEVATED:
            return f"{c.YELLOW}{c.BOLD}[ELEVATED]{c.RESET}"
        elif self == DefensiveMode.HIGH_ALERT:
            return f"{c.RED}{c.BOLD}[HIGH_ALERT]{c.RESET}"
        else:
            return f"{c.BG_RED}{c.WHITE}{c.BOLD}[EMERGENCY_LOCKDOWN]{c.RESET}"


class ActionTaken(Enum):
    """Action applied to an individual request."""
    ALLOW = "ALLOW"
    THROTTLE = "THROTTLE"
    CHALLENGE = "CHALLENGE"
    DROP = "DROP"


@dataclass
class NetworkRequest:
    """Represents an incoming HTTP/API request."""
    request_id: str
    timestamp: float
    client_ip: str
    method: str
    endpoint: str
    payload_size: int                # in bytes
    status_code: int = 200
    response_time_ms: float = 20.0
    action_taken: ActionTaken = ActionTaken.ALLOW
    expected_label: str = "BENIGN"   # Ground truth label: BENIGN or ATTACK
    model_prediction: Optional[str] = None
    anomaly_score: Optional[float] = None
    threshold: Optional[float] = None
    processing_time_ms: Optional[float] = None
    _ingest_start_time: float = field(default=0.0, repr=False)

    def is_sensitive_endpoint(self) -> bool:
        sensitive = ("/admin", "/login", "/auth", "/config", "/reset-password", "/execute", "/api/keys")
        return any(self.endpoint.startswith(prefix) for prefix in sensitive)


@dataclass
class BatchEvaluation:
    """Result of evaluating a group of 10 requests."""
    batch_index: int
    request_count: int
    start_time: float
    end_time: float
    feature_vector: np.ndarray
    raw_anomaly_score: float         # Raw IsolationForest decision_function
    normalized_anomaly_score: float  # Calibrated 0.0 (normal) to 1.0 (anomalous)
    is_anomaly: bool
    reasons: List[str]
    previous_mode: DefensiveMode
    new_mode: DefensiveMode
    suspicious_ips: List[str]
    actions_summary: Dict[str, int] = field(default_factory=dict)


# ==============================================================================
# Feature Extraction (Group of 10 Requests)
# ==============================================================================

class BatchFeatureExtractor:
    """Extracts behavioral vectors from each group of 10 requests."""

    FEATURE_NAMES = [
        "request_rate_per_sec",
        "ip_entropy",
        "unique_ip_ratio",
        "mean_payload_size",
        "payload_std_dev",
        "error_status_ratio",
        "sensitive_endpoint_ratio",
        "post_method_ratio",
    ]

    @staticmethod
    def calculate_ip_entropy(ips: List[str]) -> float:
        """Shannon entropy of client IP distribution in the batch."""
        if not ips:
            return 0.0
        counts = Counter(ips)
        total = len(ips)
        entropy = -sum((c / total) * math.log2(c / total) for c in counts.values())
        return max(0.0, float(entropy))

    @classmethod
    def extract(cls, requests: List[NetworkRequest]) -> Tuple[np.ndarray, Dict[str, float]]:
        """Computes statistical metrics over the 10-request window."""
        assert len(requests) > 0, "Batch cannot be empty"
        n = len(requests)

        timestamps = [r.timestamp for r in requests]
        duration = max(max(timestamps) - min(timestamps), 0.001)
        request_rate = n / duration

        ips = [r.client_ip for r in requests]
        unique_ip_ratio = len(set(ips)) / n
        ip_entropy = cls.calculate_ip_entropy(ips)

        payloads = [r.payload_size for r in requests]
        mean_payload = float(np.mean(payloads))
        std_payload = float(np.std(payloads))

        error_ratio = sum(1 for r in requests if r.status_code >= 400) / n
        sensitive_ratio = sum(1 for r in requests if r.is_sensitive_endpoint()) / n
        post_ratio = sum(1 for r in requests if r.method in ("POST", "PUT", "DELETE")) / n

        metrics = {
            "request_rate_per_sec": float(request_rate),
            "ip_entropy": float(ip_entropy),
            "unique_ip_ratio": float(unique_ip_ratio),
            "mean_payload_size": float(mean_payload),
            "payload_std_dev": float(std_payload),
            "error_status_ratio": float(error_ratio),
            "sensitive_endpoint_ratio": float(sensitive_ratio),
            "post_method_ratio": float(post_ratio),
        }

        vector = np.array([metrics[name] for name in cls.FEATURE_NAMES], dtype=np.float64)
        return vector, metrics


# ==============================================================================
# Machine Learning Anomaly Detector
# ==============================================================================

class TrafficAnomalyDetector:
    """
    IsolationForest anomaly detector calibrated with a logistic sigmoid mapping
    to yield intuitive, interpretable anomaly probabilities.
    """

    def __init__(
        self,
        contamination: float = 0.01,
        random_state: int = 42,
        threshold: float = DEFAULT_ANOMALY_THRESHOLD,
    ):
        self.contamination = contamination
        self.threshold = threshold
        self.model = IsolationForest(
            n_estimators=100,
            contamination=self.contamination,
            random_state=random_state,
        )
        self.baseline_stats: Dict[str, Tuple[float, float]] = {}
        self.is_trained: bool = False

    def fit_baseline(self, benign_vectors: np.ndarray, metric_dicts: List[Dict[str, float]]):
        """Fits model on benign traffic features and records baseline stats."""
        self.model.fit(benign_vectors)
        self.is_trained = True

        for name in BatchFeatureExtractor.FEATURE_NAMES:
            values = [m[name] for m in metric_dicts]
            mean_val = float(np.mean(values))
            std_val = float(np.std(values))
            self.baseline_stats[name] = (mean_val, max(std_val, 1e-4))

    def evaluate_batch(
        self,
        vector: np.ndarray,
        metrics: Dict[str, float],
    ) -> Tuple[bool, float, float, List[str]]:
        """
        Evaluates a 10-request batch vector.
        Returns:
            is_anomaly (bool)
            raw_score (float)
            normalized_score (float, 0.0=normal, 1.0=severe anomaly)
            reasons (list of interpretable root-cause explanations)
        """
        assert self.is_trained, "Anomaly detector must be trained before evaluation."

        vector_2d = vector.reshape(1, -1)
        raw_score = float(self.model.decision_function(vector_2d)[0])

        # Logistic sigmoid normalization around decision threshold (raw_score == 0.0)
        # Positive raw_score (inliers) maps to < 0.50
        # Negative raw_score (outliers) maps to > 0.50
        normalized_score = float(1.0 / (1.0 + np.exp(raw_score * 20.0)))
        normalized_score = float(np.clip(normalized_score, 0.0, 1.0))

        # Flagged as anomaly if score exceeds threshold or if IsolationForest explicitly predicts -1
        is_anomaly = (raw_score < 0.0) or (normalized_score >= self.threshold)

        reasons = []
        if is_anomaly:
            for name, (b_mean, b_std) in self.baseline_stats.items():
                curr_val = metrics[name]
                z_score = (curr_val - b_mean) / b_std

                if name == "request_rate_per_sec" and z_score > 2.5:
                    reasons.append(f"Traffic burst ({curr_val:.1f} req/s vs baseline {b_mean:.1f} req/s)")
                elif name == "unique_ip_ratio" and z_score < -2.0:
                    reasons.append(f"High IP concentration (unique IP ratio: {curr_val:.2f})")
                elif name == "ip_entropy" and z_score < -2.0:
                    reasons.append(f"Low IP entropy ({curr_val:.2f} bits, indicates concentrated flood)")
                elif name == "mean_payload_size" and z_score > 3.0:
                    reasons.append(f"Abnormal payload size ({curr_val:.0f} B vs baseline {b_mean:.0f} B)")
                elif name == "error_status_ratio" and curr_val > 0.35:
                    reasons.append(f"Elevated error rate ({curr_val * 100:.0f}% 4xx/5xx responses)")
                elif name == "sensitive_endpoint_ratio" and curr_val > 0.30:
                    reasons.append(f"Sensitive endpoint concentration ({curr_val * 100:.0f}% login/admin targets)")

            if not reasons:
                reasons.append(f"Multi-variate outlier pattern (IsolationForest score: {raw_score:.3f})")

        return is_anomaly, raw_score, normalized_score, reasons


# ==============================================================================
# Adaptive Defensive Controller
# ==============================================================================

class AdaptiveDefensiveController:
    """
    Manages defense escalation, cooldown hysteresis, and per-request policy enforcement.
    """

    def __init__(self, cooldown_required: int = COOLDOWN_BATCHES_REQUIRED):
        self.current_mode: DefensiveMode = DefensiveMode.NORMAL
        self.cooldown_required = cooldown_required
        self.consecutive_anomalous_batches: int = 0
        self.consecutive_clean_batches: int = 0
        self.blocked_ips: Set[str] = set()
        self.whitelisted_ips: Set[str] = {"127.0.0.1", "::1", "10.0.0.1"}

    def transition(
        self,
        is_anomaly: bool,
        anomaly_score: float,
        suspicious_ips: List[str],
    ) -> Tuple[DefensiveMode, DefensiveMode]:
        """
        Transitions defensive mode based on batch evaluation and hysteresis rules.
        """
        prev_mode = self.current_mode

        if is_anomaly:
            self.consecutive_anomalous_batches += 1
            self.consecutive_clean_batches = 0

            # Register suspicious IPs from the offending batch
            for ip in suspicious_ips:
                if ip not in self.whitelisted_ips:
                    self.blocked_ips.add(ip)

            # Escalation policy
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

            # Cooldown hysteresis: step down defense level after stable batches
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
                    # Clear transient blocklist when returning fully to NORMAL
                    self.blocked_ips.clear()

        return prev_mode, self.current_mode

    def enforce_policy(self, request: NetworkRequest, is_batch_anomalous: bool) -> ActionTaken:
        """Determines enforcement action for a request under current defensive mode."""
        client_ip = request.client_ip

        if client_ip in self.whitelisted_ips:
            return ActionTaken.ALLOW

        if self.current_mode == DefensiveMode.NORMAL:
            return ActionTaken.ALLOW

        elif self.current_mode == DefensiveMode.ELEVATED:
            if request.is_sensitive_endpoint():
                return ActionTaken.CHALLENGE
            if request.payload_size > 15000:
                return ActionTaken.THROTTLE
            return ActionTaken.ALLOW

        elif self.current_mode == DefensiveMode.HIGH_ALERT:
            if client_ip in self.blocked_ips:
                return ActionTaken.DROP
            if request.is_sensitive_endpoint():
                return ActionTaken.CHALLENGE
            if request.payload_size > 8000:
                return ActionTaken.THROTTLE
            return ActionTaken.ALLOW

        elif self.current_mode == DefensiveMode.EMERGENCY_LOCKDOWN:
            # During lockdown, any non-whitelisted client is dropped
            return ActionTaken.DROP

        return ActionTaken.ALLOW


# ==============================================================================
# Prototype Orchestrator (Adaptive Firewall Engine)
# ==============================================================================

class CyberAdaptiveFirewallPrototype:
    """
    The central prototype firewall that:
    1. Ingests network requests into a rolling buffer.
    2. Evaluates each group of 10 requests using the feature extractor.
    3. Runs the ML anomaly detection model.
    4. Dynamically shifts its defensive posture and applies policy actions.
    """

    def __init__(
        self,
        batch_size: int = DEFAULT_BATCH_SIZE,
        threshold: float = DEFAULT_ANOMALY_THRESHOLD,
    ):
        self.batch_size = batch_size
        self.threshold = threshold
        self.buffer: List[NetworkRequest] = []
        self.batch_counter: int = 0
        self.history: List[BatchEvaluation] = []
        self.total_requests_processed: int = 0

        self.extractor = BatchFeatureExtractor()
        self.detector = TrafficAnomalyDetector(contamination=0.01, threshold=self.threshold)
        self.controller = AdaptiveDefensiveController()

    def bootstrap_baseline(self, baseline_batches: List[List[NetworkRequest]]):
        """Calibrates model with benign baseline batches."""
        vectors = []
        metrics_list = []
        for batch in baseline_batches:
            vec, m = self.extractor.extract(batch)
            vectors.append(vec)
            metrics_list.append(m)

        self.detector.fit_baseline(np.array(vectors), metrics_list)

    def ingest_request(self, request: NetworkRequest) -> Tuple[ActionTaken, Optional[BatchEvaluation]]:
        """
        Processes an individual request.
        Returns:
            action (ActionTaken)
            evaluation (BatchEvaluation if this request completed a group of 10, else None)
        """
        request._ingest_start_time = time.perf_counter()
        self.total_requests_processed += 1
        action = self.controller.enforce_policy(request, is_batch_anomalous=False)
        request.action_taken = action
        self.buffer.append(request)

        evaluation: Optional[BatchEvaluation] = None
        if len(self.buffer) >= self.batch_size:
            group = self.buffer[:self.batch_size]
            self.buffer = self.buffer[self.batch_size:]
            evaluation = self._evaluate_group(group)

        return action, evaluation

    def flush(self) -> Optional[BatchEvaluation]:
        """Flushes and evaluates any pending requests in the buffer."""
        if not self.buffer:
            return None
        group = self.buffer[:]
        self.buffer.clear()
        return self._evaluate_group(group)

    def log_request_diagnostic(
        self,
        request: NetworkRequest,
        is_anomaly: bool,
        anomaly_score: float,
        threshold: float,
        active_policy: str,
        processing_time_ms: float,
    ):
        """
        Logs diagnostic telemetry for an individual request using Python's logging module.
        Records:
            - Request ID
            - Expected Label
            - Model Prediction
            - Anomaly Score
            - Threshold
            - Active Policy
            - Processing Time
        """
        if request.expected_label.upper() in ("NORMAL", "ANOMALY"):
            model_prediction = "ANOMALY" if is_anomaly else "NORMAL"
        else:
            model_prediction = "ATTACK" if is_anomaly else "BENIGN"

        logger.info(
            "Request ID: %-12s | Expected Label: %-6s | Model Prediction: %-6s | Anomaly Score: %6.4f | Threshold: %.2f | Active Policy: %-18s | Processing Time: %6.3f ms",
            request.request_id,
            request.expected_label,
            model_prediction,
            anomaly_score,
            threshold,
            active_policy,
            processing_time_ms,
            extra={
                "request_id": request.request_id,
                "expected_label": request.expected_label,
                "model_prediction": model_prediction,
                "anomaly_score": anomaly_score,
                "threshold": threshold,
                "active_policy": active_policy,
                "processing_time_ms": processing_time_ms,
                "is_anomaly": is_anomaly,
                "client_ip": request.client_ip,
                "endpoint": request.endpoint,
                "action_taken": request.action_taken.value,
            },
        )

    def _evaluate_group(self, requests: List[NetworkRequest]) -> BatchEvaluation:
        """Evaluates a completed group of requests."""
        t_eval_start = time.perf_counter()
        self.batch_counter += 1
        start_time = requests[0].timestamp
        end_time = requests[-1].timestamp

        vector, metrics = self.extractor.extract(requests)
        is_anom, raw_score, norm_score, reasons = self.detector.evaluate_batch(vector, metrics)

        # Identify suspicious IPs responsible for the anomaly in this batch
        suspicious_ips: List[str] = []
        if is_anom:
            ip_counts = Counter(r.client_ip for r in requests)
            for ip, count in ip_counts.items():
                if count >= 3:  # Client sent >= 30% of requests in an anomalous batch
                    suspicious_ips.append(ip)
            for r in requests:
                if (r.status_code >= 400 or r.payload_size > 15000 or r.is_sensitive_endpoint()) and r.client_ip not in suspicious_ips:
                    suspicious_ips.append(r.client_ip)

        prev_mode, new_mode = self.controller.transition(is_anom, norm_score, suspicious_ips)

        # Apply action enforcement summary
        actions_summary: Dict[str, int] = Counter()
        for r in requests:
            updated_action = self.controller.enforce_policy(r, is_batch_anomalous=is_anom)
            r.action_taken = updated_action
            actions_summary[updated_action.value] += 1

        t_eval_end = time.perf_counter()
        eval_duration_ms = (t_eval_end - t_eval_start) * 1000.0

        # Log diagnostic telemetry for each request in the evaluated batch
        for r in requests:
            if hasattr(r, "_ingest_start_time") and r._ingest_start_time > 0.0:
                proc_time_ms = (t_eval_end - r._ingest_start_time) * 1000.0
            else:
                proc_time_ms = eval_duration_ms / max(len(requests), 1)

            if r.expected_label.upper() in ("NORMAL", "ANOMALY"):
                model_prediction = "ANOMALY" if is_anom else "NORMAL"
            else:
                model_prediction = "ATTACK" if is_anom else "BENIGN"

            r.model_prediction = model_prediction
            r.anomaly_score = norm_score
            r.threshold = self.detector.threshold
            r.processing_time_ms = proc_time_ms

            self.log_request_diagnostic(
                request=r,
                is_anomaly=is_anom,
                anomaly_score=norm_score,
                threshold=self.detector.threshold,
                active_policy=new_mode.value,
                processing_time_ms=proc_time_ms,
            )

        evaluation = BatchEvaluation(
            batch_index=self.batch_counter,
            request_count=len(requests),
            start_time=start_time,
            end_time=end_time,
            feature_vector=vector,
            raw_anomaly_score=raw_score,
            normalized_anomaly_score=norm_score,
            is_anomaly=is_anom,
            reasons=reasons,
            previous_mode=prev_mode,
            new_mode=new_mode,
            suspicious_ips=suspicious_ips,
            actions_summary=dict(actions_summary),
        )

        self.history.append(evaluation)
        return evaluation


# ==============================================================================
# Synthetic Traffic Generator for Research Benchmarks
# ==============================================================================

class TrafficGenerator:
    """Generates synthetic benign and adversarial traffic flows."""

    BENIGN_ENDPOINTS = [
        "/", "/index.html", "/products", "/api/v1/items",
        "/about", "/contact", "/search?q=cyber", "/styles.css"
    ]
    BENIGN_IPS = [f"192.168.1.{i}" for i in range(10, 80)]
    ATTACKER_IPS = ["185.220.101.5", "185.220.101.6", "45.154.255.88"]

    @classmethod
    def generate_benign_batch(cls, start_time: float, count: int = 10) -> List[NetworkRequest]:
        """Simulates typical diversified benign traffic (3-10 req/s)."""
        batch = []
        curr_t = start_time
        # Choose 6 to 10 unique IPs to ensure realistic baseline diversity
        pool_ips = random.sample(cls.BENIGN_IPS, k=min(count, 8))
        for i in range(count):
            curr_t += random.uniform(0.10, 0.35)
            batch.append(NetworkRequest(
                request_id=f"benign_{random.randint(1000, 9999)}",
                timestamp=curr_t,
                client_ip=random.choice(pool_ips),
                method=random.choices(["GET", "POST"], weights=[0.85, 0.15])[0],
                endpoint=random.choice(cls.BENIGN_ENDPOINTS),
                payload_size=int(random.gauss(800, 200)),
                status_code=random.choices([200, 304, 404], weights=[0.92, 0.06, 0.02])[0],
                response_time_ms=random.uniform(15.0, 45.0),
                expected_label="BENIGN",
            ))
        return batch

    @classmethod
    def generate_dos_flood_batch(cls, start_time: float, count: int = 10) -> List[NetworkRequest]:
        """Simulates high-frequency single-source volumetric flood (100-300 req/s)."""
        batch = []
        curr_t = start_time
        attacker = random.choice(cls.ATTACKER_IPS)
        for i in range(count):
            curr_t += random.uniform(0.003, 0.010)
            batch.append(NetworkRequest(
                request_id=f"flood_{random.randint(1000, 9999)}",
                timestamp=curr_t,
                client_ip=attacker,
                method="GET",
                endpoint="/api/v1/items",
                payload_size=int(random.gauss(320, 40)),
                status_code=200,
                response_time_ms=random.uniform(90.0, 200.0),
                expected_label="ATTACK",
            ))
        return batch

    @classmethod
    def generate_credential_stuffing_batch(cls, start_time: float, count: int = 10) -> List[NetworkRequest]:
        """Simulates automated brute-force hits on /admin/login with high error rate."""
        batch = []
        curr_t = start_time
        attacker = random.choice(cls.ATTACKER_IPS)
        for i in range(count):
            curr_t += random.uniform(0.03, 0.08)
            batch.append(NetworkRequest(
                request_id=f"brute_{random.randint(1000, 9999)}",
                timestamp=curr_t,
                client_ip=attacker,
                method="POST",
                endpoint="/admin/login",
                payload_size=int(random.gauss(1400, 100)),
                status_code=random.choices([401, 403, 200], weights=[0.80, 0.18, 0.02])[0],
                response_time_ms=random.uniform(40.0, 90.0),
                expected_label="ATTACK",
            ))
        return batch

    @classmethod
    def generate_exfiltration_batch(cls, start_time: float, count: int = 10) -> List[NetworkRequest]:
        """Simulates abnormal oversized payload injections (e.g. data exfiltration)."""
        batch = []
        curr_t = start_time
        for i in range(count):
            curr_t += random.uniform(0.06, 0.16)
            batch.append(NetworkRequest(
                request_id=f"exfil_{random.randint(1000, 9999)}",
                timestamp=curr_t,
                client_ip=random.choice(cls.ATTACKER_IPS),
                method="POST",
                endpoint="/api/v1/items",
                payload_size=int(random.gauss(48000, 6000)),
                status_code=200,
                response_time_ms=random.uniform(150.0, 320.0),
                expected_label="ATTACK",
            ))
        return batch


# ==============================================================================
# Visualization & Reporting Utilities
# ==============================================================================

def render_score_gauge(score: float, width: int = 20) -> str:
    """Renders an ASCII gauge representing the calibrated anomaly score."""
    fill_len = int(round(score * width))
    empty_len = width - fill_len

    if score < 0.40:
        color = TerminalColors.GREEN
    elif score < 0.70:
        color = TerminalColors.YELLOW
    else:
        color = TerminalColors.RED

    gauge = "█" * fill_len + "░" * empty_len
    return f"{color}[{gauge}] {score * 100:5.1f}%{TerminalColors.RESET}"


def print_batch_evaluation(eval_res: BatchEvaluation):
    """Prints formatted evaluation card for a 10-request group."""
    c = TerminalColors
    if eval_res.is_anomaly:
        status_str = f"{c.RED}{c.BOLD}ANOMALY DETECTED{c.RESET}"
    else:
        status_str = f"{c.GREEN}{c.BOLD}NORMAL TRAFFIC{c.RESET}"

    mode_shift = ""
    if eval_res.previous_mode != eval_res.new_mode:
        mode_shift = (
            f" ⚡ {c.BOLD}DEFENSIVE SHIFT:{c.RESET} {eval_res.previous_mode.value} "
            f"➔ {eval_res.new_mode.badge}"
        )

    print(f"\n{c.BOLD}┌── Group #{eval_res.batch_index:02d} (10 Requests Evaluated) ───{c.RESET}")
    print(f"│ Status       : {status_str}{mode_shift}")
    print(f"│ Anomaly Score: {render_score_gauge(eval_res.normalized_anomaly_score)} (IsolationForest: {eval_res.raw_anomaly_score:+.3f})")
    print(f"│ Active Mode  : {eval_res.new_mode.badge}")

    actions_parts = [f"{k}: {v}" for k, v in eval_res.actions_summary.items()]
    print(f"│ Enforcements : {', '.join(actions_parts) if actions_parts else 'None'}")

    if eval_res.suspicious_ips:
        print(f"│ Flagged IPs  : {', '.join(eval_res.suspicious_ips)}")

    if eval_res.reasons:
        print(f"│ Root Causes  :")
        for r in eval_res.reasons:
            print(f"│   • {c.YELLOW}{r}{c.RESET}")
    print(f"{c.BOLD}└───────────────────────────────────────────────────{c.RESET}")


# ==============================================================================
# Simulation Runner
# ==============================================================================

def run_simulation(
    batch_size: int = DEFAULT_BATCH_SIZE,
    log_file: Optional[str] = DEFAULT_LOG_FILE,
    log_level: str = "INFO",
    log_to_console: bool = False,
):
    """Executes a 5-phase research simulation showcasing dynamic defense with diagnostic logging."""
    setup_logging(log_file=log_file, level=log_level, log_to_console=log_to_console)

    c = TerminalColors
    print(f"\n{c.BOLD}{c.CYAN}================================================================================{c.RESET}")
    print(f"{c.BOLD}{c.CYAN}       Adaptive Anomaly-Detection Firewall: Research Prototype Benchmark       {c.RESET}")
    print(f"{c.BOLD}{c.CYAN}================================================================================{c.RESET}")
    print(f"{c.DIM}Evaluating traffic streams in sliding/tumbling windows of {batch_size} requests.{c.RESET}")
    print(f"{c.DIM}Research prototype only - not intended as a production firewall.{c.RESET}")
    if log_file and log_file.strip().lower() not in ("", "none", "false"):
        print(f"{c.DIM}Diagnostic logging active -> {log_file} (level: {log_level}){c.RESET}\n")
    else:
        print()

    firewall = CyberAdaptiveFirewallPrototype(batch_size=batch_size)
    if log_file and log_file.strip().lower() not in ("", "none", "false"):
        logger.info(
            "=== Simulator Diagnostic Session Started | batch_size=%d | threshold=%.2f ===",
            batch_size,
            firewall.detector.threshold,
        )

    # 1. Bootstrap
    print(f"[*] Bootstrapping IsolationForest on {BASELINE_BATCH_COUNT} benign baseline groups...", end="", flush=True)
    baseline_batches = [
        TrafficGenerator.generate_benign_batch(start_time=time.time() + i * 2.0, count=batch_size)
        for i in range(BASELINE_BATCH_COUNT)
    ]
    firewall.bootstrap_baseline(baseline_batches)
    print(f" {c.GREEN}{c.BOLD}[MODEL TRAINED & CALIBRATED]{c.RESET}\n")

    # 2. Phases
    scenarios = [
        ("Phase 1: Normal Browsing Traffic", TrafficGenerator.generate_benign_batch, 2),
        ("Phase 2: High-Rate Volumetric DoS Flood Attack", TrafficGenerator.generate_dos_flood_batch, 2),
        ("Phase 3: Targeted Credential Stuffing & Brute Force", TrafficGenerator.generate_credential_stuffing_batch, 2),
        ("Phase 4: Oversized Payload Injection", TrafficGenerator.generate_exfiltration_batch, 1),
        ("Phase 5: Attack Ceases - Traffic Normalization & Cooldown", TrafficGenerator.generate_benign_batch, 6),
    ]

    clock = time.time()

    for phase_title, generator_func, num_batches in scenarios:
        print(f"\n{c.BOLD}{c.MAGENTA}>>> {phase_title} ({num_batches * batch_size} requests) <<<{c.RESET}")
        time.sleep(0.2)

        for _ in range(num_batches):
            requests = generator_func(start_time=clock, count=batch_size)
            clock = requests[-1].timestamp + 0.1

            for req in requests:
                action, eval_res = firewall.ingest_request(req)
                if eval_res:
                    print_batch_evaluation(eval_res)

    # Flush any remaining requests in the buffer if any
    eval_res = firewall.flush()
    if eval_res:
        print_batch_evaluation(eval_res)

    # Summary
    print(f"\n{c.BOLD}{c.CYAN}================================================================================{c.RESET}")
    print(f"{c.BOLD}{c.CYAN}                           Research Benchmark Summary                           {c.RESET}")
    print(f"{c.BOLD}{c.CYAN}================================================================================{c.RESET}")
    total_evals = len(firewall.history)
    anom_evals = sum(1 for h in firewall.history if h.is_anomaly)
    final_mode = firewall.controller.current_mode

    if log_file and log_file.strip().lower() not in ("", "none", "false"):
        logger.info(
            "=== Simulator Diagnostic Session Ended | Total Requests: %d | Total Batches: %d | Anomalous Batches: %d | Final Mode: %s ===",
            firewall.total_requests_processed,
            total_evals,
            anom_evals,
            final_mode.value,
        )

    print(f" Total Requests Processed: {firewall.total_requests_processed}")
    print(f" Total Groups Evaluated  : {total_evals} (evaluated every {batch_size} requests)")
    print(f" Anomalous Groups Flagged: {anom_evals} ({(anom_evals / max(total_evals, 1)) * 100:.1f}%)")
    print(f" Final Defensive Mode    : {final_mode.badge}")
    print(f" Currently Blocked IPs   : {list(firewall.controller.blocked_ips) or 'None (Cleared on normalization)'}")
    if log_file and log_file.strip().lower() not in ("", "none", "false"):
        print(f" Diagnostic Log File    : {log_file}")
    print(f"{c.BOLD}{c.CYAN}================================================================================{c.RESET}\n")


# ==============================================================================
# Live HTTP Prototype Server (Optional Real-World Testing Mode)
# ==============================================================================

def run_live_http_server(
    port: int = 8080,
    batch_size: int = DEFAULT_BATCH_SIZE,
    log_file: Optional[str] = "http_monitor_diagnostics.log",
    log_level: str = "INFO",
    log_to_console: bool = False,
):
    """
    Spawns a real HTTP server on localhost that routes requests through
    the adaptive firewall prototype, evaluating every group of 10 requests.
    """
    setup_logging(log_file=log_file, level=log_level, log_to_console=log_to_console)
    c = TerminalColors
    print(f"\n{c.BOLD}{c.CYAN}[*] Starting Adaptive Firewall Prototype HTTP Monitor on port {port}...{c.RESET}")
    
    firewall = CyberAdaptiveFirewallPrototype(batch_size=batch_size)
    print(f"[*] Pre-training IsolationForest on benign baseline...", end="", flush=True)
    baseline_batches = [
        TrafficGenerator.generate_benign_batch(start_time=time.time() + i * 2.0, count=batch_size)
        for i in range(BASELINE_BATCH_COUNT)
    ]
    firewall.bootstrap_baseline(baseline_batches)
    print(f" {c.GREEN}[READY]{c.RESET}")
    print(f"{c.YELLOW}[*] Listening on http://127.0.0.1:{port}{c.RESET}")
    print(f"{c.DIM}Send HTTP requests using curl, ab, or a browser. Evaluates every {batch_size} requests.{c.RESET}")
    if log_file and log_file.strip().lower() not in ("", "none", "false"):
        print(f"{c.DIM}Diagnostic logging active -> {log_file}{c.RESET}\n")
    else:
        print()

    lock = threading.Lock()

    class PrototypeRequestHandler(http.server.BaseHTTPRequestHandler):
        def log_message(self, format, *args):
            # Suppress default server access logs to keep terminal clean
            return

        def do_ANY(self, method: str):
            content_length = int(self.headers.get("Content-Length", 0))
            client_ip = self.client_address[0]
            req = NetworkRequest(
                request_id=f"live_{random.randint(10000, 99999)}",
                timestamp=time.time(),
                client_ip=client_ip,
                method=method,
                endpoint=self.path,
                payload_size=content_length,
                status_code=200,
                expected_label="BENIGN",
            )

            with lock:
                action, eval_res = firewall.ingest_request(req)
                if eval_res:
                    print_batch_evaluation(eval_res)

            if action == ActionTaken.DROP:
                self.send_response(403)
                self.send_header("Content-Type", "text/plain")
                self.end_headers()
                self.wfile.write(b"403 Forbidden: Dropped by Adaptive Firewall Prototype\n")
            elif action == ActionTaken.THROTTLE:
                self.send_response(429)
                self.send_header("Retry-After", "5")
                self.send_header("Content-Type", "text/plain")
                self.end_headers()
                self.wfile.write(b"429 Too Many Requests: Throttled by Adaptive Firewall\n")
            elif action == ActionTaken.CHALLENGE:
                self.send_response(401)
                self.send_header("Content-Type", "text/plain")
                self.end_headers()
                self.wfile.write(b"401 Challenge Required: Defense mode elevated\n")
            else:
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                resp = (
                    f'{{"status":"allowed","mode":"{firewall.controller.current_mode.value}",'
                    f'"batch_count":{firewall.batch_counter}}}\n'
                )
                self.wfile.write(resp.encode("utf-8"))

        def do_GET(self):
            self.do_ANY("GET")

        def do_POST(self):
            self.do_ANY("POST")

        def do_PUT(self):
            self.do_ANY("PUT")

        def do_DELETE(self):
            self.do_ANY("DELETE")

    server = http.server.HTTPServer(("0.0.0.0", port), PrototypeRequestHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print(f"\n{c.YELLOW}[*] Shutting down HTTP monitor server.{c.RESET}")
        server.server_close()


# ==============================================================================
# Diagnostic Log Investigation Utility
# ==============================================================================

def parse_diagnostic_log(log_path: str = DEFAULT_LOG_FILE) -> List[Dict[str, str]]:
    """
    Parses a recorded simulator diagnostic log file into structured dictionaries
    for later investigation, verification, or offline statistical analysis.
    """
    import re
    events = []
    pattern = re.compile(
        r"Request ID:\s*(?P<request_id>\S+)\s*\|\s*"
        r"Expected Label:\s*(?P<expected_label>\S+)\s*\|\s*"
        r"Model Prediction:\s*(?P<model_prediction>\S+)\s*\|\s*"
        r"Anomaly Score:\s*(?P<anomaly_score>\S+)\s*\|\s*"
        r"Threshold:\s*(?P<threshold>\S+)\s*\|\s*"
        r"Active Policy:\s*(?P<active_policy>\S+)\s*\|\s*"
        r"Processing Time:\s*(?P<processing_time_ms>[\d\.]+)\s*ms"
    )
    try:
        with open(log_path, "r", encoding="utf-8") as f:
            for line in f:
                m = pattern.search(line)
                if m:
                    events.append(m.groupdict())
    except FileNotFoundError:
        pass
    return events


# ==============================================================================
# CLI Entry Point
# ==============================================================================

def main():
    parser = argparse.ArgumentParser(
        description="Adaptive Security & Anomaly Detection Firewall Research Prototype"
    )
    parser.add_argument(
        "--simulate",
        action="store_true",
        default=False,
        help="Run multi-phase research simulation benchmark (default if no other mode is given)",
    )
    parser.add_argument(
        "--serve",
        type=int,
        metavar="PORT",
        nargs="?",
        const=8080,
        default=None,
        help="Start a live local HTTP monitor server (default port 8080)",
    )
    parser.add_argument(
        "--batch-size",
        type=int,
        default=DEFAULT_BATCH_SIZE,
        help=f"Number of requests per evaluation group (default: {DEFAULT_BATCH_SIZE})",
    )
    parser.add_argument(
        "--log-file",
        type=str,
        default=DEFAULT_LOG_FILE,
        help=f"File path to record diagnostic logging events (default: {DEFAULT_LOG_FILE})",
    )
    parser.add_argument(
        "--log-level",
        type=str,
        default="INFO",
        choices=["DEBUG", "INFO", "WARNING", "ERROR"],
        help="Logging level for simulator diagnostics (default: INFO)",
    )
    parser.add_argument(
        "--log-console",
        action="store_true",
        default=False,
        help="Also stream diagnostic log events to console stderr (default: False)",
    )

    args = parser.parse_args()

    if args.serve is not None:
        run_live_http_server(
            port=args.serve,
            batch_size=args.batch_size,
            log_file=args.log_file,
            log_level=args.log_level,
            log_to_console=args.log_console,
        )
    else:
        run_simulation(
            batch_size=args.batch_size,
            log_file=args.log_file,
            log_level=args.log_level,
            log_to_console=args.log_console,
        )


if __name__ == "__main__":
    main()
