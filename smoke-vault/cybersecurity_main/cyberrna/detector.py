"""
CyberRNA Machine Learning Anomaly Detector
=========================================
IsolationForest detector with calibrated logistic sigmoid scoring and
interpretable root-cause attribution.
"""

from __future__ import annotations

import os
import pickle
from typing import Dict, List, Optional, Tuple

import numpy as np
from sklearn.ensemble import IsolationForest

from cyberrna.feature_extractor import FeatureExtractor


class AnomalyDetector:
    """
    Unsupervised traffic anomaly detector wrapping scikit-learn's IsolationForest.
    Calibrates decision boundary to a [0.0, 1.0] anomaly probability scale.
    """

    def __init__(
        self,
        contamination: float = 0.01,
        random_state: int = 42,
        threshold: float = 0.50,
    ):
        self.contamination = contamination
        self.random_state = random_state
        self.threshold = threshold
        self.model = IsolationForest(
            n_estimators=100,
            contamination=self.contamination,
            random_state=self.random_state,
        )
        self.baseline_stats: Dict[str, Tuple[float, float]] = {}
        self.is_trained: bool = False

    def fit_baseline(
        self,
        benign_vectors: np.ndarray,
        metric_dicts: List[Dict[str, float]],
    ):
        """Fits model on benign traffic features and calculates baseline mean/std."""
        self.model.fit(benign_vectors)
        self.is_trained = True

        for name in FeatureExtractor.FEATURE_NAMES:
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
        Evaluates a batch feature vector.
        Returns:
            is_anomaly (bool)
            raw_score (float, IsolationForest decision function)
            normalized_score (float, 0.0=normal, 1.0=severe anomaly)
            reasons (list of interpretable root-cause diagnostic strings)
        """
        assert self.is_trained, "Detector must be calibrated/trained before evaluation."

        vector_2d = vector.reshape(1, -1)
        raw_score = float(self.model.decision_function(vector_2d)[0])

        # Logistic sigmoid normalization around raw_score == 0.0 decision threshold
        normalized_score = float(1.0 / (1.0 + np.exp(raw_score * 20.0)))
        normalized_score = float(np.clip(normalized_score, 0.0, 1.0))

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
                    reasons.append(f"Sensitive endpoint concentration ({curr_val * 100:.0f}% auth/admin targets)")

            if not reasons:
                reasons.append(f"Multi-variate outlier anomaly (Raw score: {raw_score:.3f})")

        return is_anomaly, raw_score, normalized_score, reasons

    def save_model(self, file_path: str):
        """Serializes trained model state and baseline statistics to disk."""
        os.makedirs(os.path.dirname(os.path.abspath(file_path)), exist_ok=True)
        payload = {
            "model": self.model,
            "baseline_stats": self.baseline_stats,
            "is_trained": self.is_trained,
            "threshold": self.threshold,
            "contamination": self.contamination,
        }
        with open(file_path, "wb") as f:
            pickle.dump(payload, f)

    def load_model(self, file_path: str) -> bool:
        """Loads serialized model state from disk if it exists."""
        if not os.path.exists(file_path):
            return False
        with open(file_path, "rb") as f:
            data = pickle.load(f)
        self.model = data["model"]
        self.baseline_stats = data["baseline_stats"]
        self.is_trained = data["is_trained"]
        self.threshold = data.get("threshold", self.threshold)
        self.contamination = data.get("contamination", self.contamination)
        return True
