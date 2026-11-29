"""
CyberRNA Feature Extraction Engine
==================================
Computes statistical and behavioral features over sliding request batches and time windows.
"""

from __future__ import annotations

import math
from collections import Counter
from typing import Dict, List, Tuple

import numpy as np

from cyberrna.collector import SafeRequestMetadata


class FeatureExtractor:
    """Extracts 8 core behavioral features for ML anomaly detection."""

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
        """Shannon entropy of client IP distribution."""
        if not ips:
            return 0.0
        counts = Counter(ips)
        total = len(ips)
        entropy = -sum((c / total) * math.log2(c / total) for c in counts.values())
        return max(0.0, float(entropy))

    @classmethod
    def extract_from_batch(
        cls, requests: List[SafeRequestMetadata]
    ) -> Tuple[np.ndarray, Dict[str, float]]:
        """
        Computes the standard 8-dimensional feature vector from a batch of requests.
        """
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
        sensitive_ratio = sum(1 for r in requests if r.is_sensitive()) / n
        post_ratio = sum(1 for r in requests if r.method in ("POST", "PUT", "DELETE", "PATCH")) / n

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

    @classmethod
    def extract_multi_window_metrics(
        cls,
        w1_requests: List[SafeRequestMetadata],
        w10_requests: List[SafeRequestMetadata],
        w60_requests: List[SafeRequestMetadata],
    ) -> Dict[str, float]:
        """Calculates multi-window rate signals (1s, 10s, 60s)."""
        return {
            "rate_1s": float(len(w1_requests)),
            "rate_10s": float(len(w10_requests) / 10.0),
            "rate_60s": float(len(w60_requests) / 60.0),
        }

