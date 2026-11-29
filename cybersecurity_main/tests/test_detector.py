"""
Tests for CyberRNA IsolationForest Anomaly Detector
"""

import numpy as np

from cyberna import TrafficGenerator
from cyberrna.collector import SafeRequestMetadata
from cyberrna.detector import AnomalyDetector
from cyberrna.feature_extractor import FeatureExtractor


def test_detector_fit_and_calibration():
    detector = AnomalyDetector(contamination=0.01, threshold=0.50)
    extractor = FeatureExtractor()

    # Generate baseline batches
    vectors = []
    metrics_list = []
    for i in range(20):
        raw = TrafficGenerator.generate_benign_batch(start_time=100.0 + i * 2.0, count=10)
        safe = [
            SafeRequestMetadata(
                request_id=r.request_id,
                timestamp=r.timestamp,
                client_ip=r.client_ip,
                method=r.method,
                endpoint=r.endpoint,
                payload_size=r.payload_size,
                status_code=r.status_code,
            )
            for r in raw
        ]
        vec, m = extractor.extract_from_batch(safe)
        vectors.append(vec)
        metrics_list.append(m)

    detector.fit_baseline(np.array(vectors), metrics_list)
    assert detector.is_trained

    # Evaluate normal batch -> score should be low (< 0.50)
    norm_raw = TrafficGenerator.generate_benign_batch(start_time=200.0, count=10)
    norm_safe = [
        SafeRequestMetadata(
            request_id=r.request_id,
            timestamp=r.timestamp,
            client_ip=r.client_ip,
            method=r.method,
            endpoint=r.endpoint,
            payload_size=r.payload_size,
            status_code=r.status_code,
        )
        for r in norm_raw
    ]
    norm_vec, norm_m = extractor.extract_from_batch(norm_safe)
    is_anom, raw_score, norm_score, reasons = detector.evaluate_batch(norm_vec, norm_m)
    assert norm_score < 0.50
    assert not is_anom

    # Evaluate DoS attack batch -> score should be high (> 0.50)
    dos_raw = TrafficGenerator.generate_dos_flood_batch(start_time=300.0, count=10)
    dos_safe = [
        SafeRequestMetadata(
            request_id=r.request_id,
            timestamp=r.timestamp,
            client_ip=r.client_ip,
            method=r.method,
            endpoint=r.endpoint,
            payload_size=r.payload_size,
            status_code=r.status_code,
        )
        for r in dos_raw
    ]
    dos_vec, dos_m = extractor.extract_from_batch(dos_safe)
    is_anom, raw_score, norm_score, reasons = detector.evaluate_batch(dos_vec, dos_m)
    assert is_anom
    assert norm_score >= 0.50
    assert len(reasons) > 0


if __name__ == "__main__":
    test_detector_fit_and_calibration()
    print("test_detector_fit_and_calibration PASSED")
