"""
CyberRNA Reverse Proxy Engine
=============================
Receives HTTP traffic, processes it through the CyberRNA security pipeline,
and forwards legitimate traffic to your existing application on port 8000.
"""

from __future__ import annotations

import http.client
import http.server
import socketserver
import threading
import time
import urllib.parse
from typing import Dict, List, Optional, Tuple

from cyberrna.collector import RequestCollector, SafeRequestMetadata
from cyberrna.detector import AnomalyDetector
from cyberrna.enforcement import EnforcementEngine, EnforcementOutcome
from cyberrna.feature_extractor import FeatureExtractor
from cyberrna.logger import log_request_event, logger
from cyberrna.policy_controller import DefensiveMode, PolicyAction, PolicyController
from cyberrna.safety_validator import SafetyEvaluation, SafetyValidator


class CyberRNAProxyHandler(http.server.BaseHTTPRequestHandler):
    """
    HTTP Request Handler that routes requests through CyberRNA pipeline
    before proxying to the upstream application.
    """

    # Attached at runtime by the CyberRNAProxyServer
    security_engine: CyberRNASecurityEngine = None  # type: ignore

    def log_message(self, format, *args):
        # Suppress default BaseHTTPRequestHandler access log to keep console clean
        return

    def do_ANY(self, method: str):
        t0 = time.perf_counter()
        content_length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_length) if content_length > 0 else b""

        # Extract client IP (respecting X-Forwarded-For if present)
        client_ip = self.headers.get("X-Forwarded-For")
        if client_ip:
            client_ip = client_ip.split(",")[0].strip()
        else:
            client_ip = self.client_address[0]

        request_id = f"req_{int(time.time() * 1000) % 1000000:06d}"
        headers_dict = {k: v for k, v in self.headers.items()}

        # 1. Process through CyberRNA Security Layer
        outcome, safety_eval, score, active_mode = self.security_engine.process_request(
            request_id=request_id,
            client_ip=client_ip,
            method=method,
            endpoint=self.path,
            payload_size=len(body),
            headers=headers_dict,
        )

        # 2. Check enforcement decision
        if not outcome.should_forward_upstream:
            self.send_response(outcome.status_code)
            for hk, hv in outcome.headers.items():
                self.send_header(hk, hv)
            self._inject_cyberrna_headers(active_mode.value, score, safety_eval.verdict)
            self.end_headers()
            self.wfile.write(outcome.body)

            latency_ms = (time.perf_counter() - t0) * 1000.0
            log_request_event(
                request_id=request_id,
                client_ip=client_ip,
                method=method,
                endpoint=self.path,
                expected_label="UNKNOWN",
                model_prediction="ANOMALY" if score >= 0.50 else "BENIGN",
                anomaly_score=score,
                threshold=self.security_engine.detector.threshold,
                active_policy=active_mode.value,
                safety_verdict=safety_eval.verdict,
                action_taken=outcome.action.value,
                processing_time_ms=latency_ms,
                is_shadow_mode=self.security_engine.safety_validator.is_shadow_mode,
            )
            return

        # 3. Forward to Upstream Application
        upstream_status, upstream_headers, upstream_body = self.security_engine.forward_to_upstream(
            method=method,
            path=self.path,
            headers=headers_dict,
            body=body,
        )

        # 4. Return Upstream Response to Client
        self.send_response(upstream_status)
        for hk, hv in upstream_headers:
            # Skip hop-by-hop headers
            if hk.lower() in ("transfer-encoding", "content-length", "connection"):
                continue
            self.send_header(hk, hv)

        self._inject_cyberrna_headers(active_mode.value, score, safety_eval.verdict)
        self.send_header("Content-Length", str(len(upstream_body)))
        self.end_headers()
        self.wfile.write(upstream_body)

        latency_ms = (time.perf_counter() - t0) * 1000.0
        log_request_event(
            request_id=request_id,
            client_ip=client_ip,
            method=method,
            endpoint=self.path,
            expected_label="UNKNOWN",
            model_prediction="ANOMALY" if score >= 0.50 else "BENIGN",
            anomaly_score=score,
            threshold=self.security_engine.detector.threshold,
            active_policy=active_mode.value,
            safety_verdict=safety_eval.verdict,
            action_taken="FORWARDED" if self.security_engine.safety_validator.is_shadow_mode else outcome.action.value,
            processing_time_ms=latency_ms,
            is_shadow_mode=self.security_engine.safety_validator.is_shadow_mode,
        )

    def _inject_cyberrna_headers(self, mode: str, score: float, verdict: str):
        self.send_header("X-CyberRNA-Mode", mode)
        self.send_header("X-CyberRNA-Score", f"{score:.4f}")
        self.send_header("X-CyberRNA-Safety", verdict)

    def do_GET(self):
        self.do_ANY("GET")

    def do_POST(self):
        self.do_ANY("POST")

    def do_PUT(self):
        self.do_ANY("PUT")

    def do_DELETE(self):
        self.do_ANY("DELETE")

    def do_PATCH(self):
        self.do_ANY("PATCH")

    def do_OPTIONS(self):
        self.do_ANY("OPTIONS")


class ThreadedHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


class CyberRNASecurityEngine:
    """
    Coordinates collector, detector, controller, safety validator, and proxy forwarding.
    """

    def __init__(
        self,
        upstream_host: str = "127.0.0.1",
        upstream_port: int = 8000,
        batch_size: int = 10,
        is_shadow_mode: bool = True,
        threshold: float = 0.50,
    ):
        self.upstream_host = upstream_host
        self.upstream_port = upstream_port
        self.batch_size = batch_size
        self.is_shadow_mode = is_shadow_mode

        self.collector = RequestCollector()
        self.extractor = FeatureExtractor()
        self.detector = AnomalyDetector(threshold=threshold)
        self.controller = PolicyController()
        self.safety_validator = SafetyValidator(is_shadow_mode=is_shadow_mode)
        self.lock = threading.Lock()

        self.latest_anomaly_score: float = 0.0
        self.latest_reasons: List[str] = []

    def process_request(
        self,
        request_id: str,
        client_ip: str,
        method: str,
        endpoint: str,
        payload_size: int,
        headers: Dict[str, str],
        expected_label: str = "BENIGN",
    ) -> Tuple[EnforcementOutcome, SafetyEvaluation, float, DefensiveMode]:
        """Runs an individual request through the evaluation pipeline."""
        with self.lock:
            metadata = self.collector.collect(
                request_id=request_id,
                client_ip=client_ip,
                method=method,
                endpoint=endpoint,
                payload_size=payload_size,
                headers=headers,
                expected_label=expected_label,
            )

            # Check if a window/batch is ready for anomaly model evaluation
            batch = self.collector.pop_batch(self.batch_size)
            if batch:
                self._evaluate_batch(batch)

            # Policy controller recommends action
            proposed_action = self.controller.recommend_action(
                metadata,
                is_batch_anomalous=(self.latest_anomaly_score >= self.detector.threshold),
            )

            # Safety validator reviews and validates the proposed action
            safety_eval = self.safety_validator.validate_action(
                request=metadata,
                proposed_action=proposed_action,
                current_mode=self.controller.current_mode,
            )

            # Enforcement engine executes approved action
            outcome = EnforcementEngine.enforce(safety_eval.approved_action)

            return outcome, safety_eval, self.latest_anomaly_score, self.controller.current_mode

    def _evaluate_batch(self, batch: List[SafeRequestMetadata]):
        """Evaluates batch with IsolationForest and updates state machine."""
        if not self.detector.is_trained:
            return

        vector, metrics = self.extractor.extract_from_batch(batch)
        is_anom, raw_score, norm_score, reasons = self.detector.evaluate_batch(vector, metrics)
        self.latest_anomaly_score = norm_score
        self.latest_reasons = reasons

        suspicious_ips: List[str] = []
        if is_anom:
            for r in batch:
                if (r.status_code >= 400 or r.payload_size > 15000 or r.is_sensitive()) and r.client_ip not in suspicious_ips:
                    suspicious_ips.append(r.client_ip)

        prev_mode, proposed_mode = self.controller.transition(is_anom, norm_score, suspicious_ips)

        # Safety validator inspects proposed mode transition
        approved_mode = self.safety_validator.validate_mode_transition(prev_mode, proposed_mode, norm_score)
        self.controller.current_mode = approved_mode

        if prev_mode != approved_mode:
            logger.warning(
                "DEFENSIVE POSTURE SHIFT: %s -> %s (Score: %.3f | Reasons: %s)",
                prev_mode.value,
                approved_mode.value,
                norm_score,
                ", ".join(reasons) or "None",
            )

    def forward_to_upstream(
        self,
        method: str,
        path: str,
        headers: Dict[str, str],
        body: bytes,
    ) -> Tuple[int, List[Tuple[str, str]], bytes]:
        """Forwards HTTP call to target application on port 8000."""
        # Clean proxy headers
        fwd_headers = {k: v for k, v in headers.items() if k.lower() not in ("host",)}
        fwd_headers["Host"] = f"{self.upstream_host}:{self.upstream_port}"
        fwd_headers["X-Forwarded-By"] = "CyberRNA-Proxy"

        conn = http.client.HTTPConnection(self.upstream_host, self.upstream_port, timeout=10.0)
        try:
            conn.request(method, path, body=body if body else None, headers=fwd_headers)
            resp = conn.getresponse()
            resp_body = resp.read()
            resp_headers = resp.getheaders()
            return resp.status, resp_headers, resp_body
        except (http.client.HTTPException, ConnectionRefusedError, OSError) as e:
            err_msg = (
                f'{{"error": "Bad Gateway", "message": "CyberRNA could not connect to upstream application at '
                f'{self.upstream_host}:{self.upstream_port}. Make sure your website is running on port {self.upstream_port}.", '
                f'"details": "{str(e)}"}}\n'
            ).encode("utf-8")
            return 502, [("Content-Type", "application/json")], err_msg
        finally:
            conn.close()


def run_proxy_server(
    proxy_host: str = "0.0.0.0",
    proxy_port: int = 8080,
    upstream_host: str = "127.0.0.1",
    upstream_port: int = 8000,
    is_shadow_mode: bool = True,
    batch_size: int = 10,
    threshold: float = 0.50,
) -> ThreadedHTTPServer:
    """Instantiates and starts the CyberRNA proxy server."""
    engine = CyberRNASecurityEngine(
        upstream_host=upstream_host,
        upstream_port=upstream_port,
        batch_size=batch_size,
        is_shadow_mode=is_shadow_mode,
        threshold=threshold,
    )

    CyberRNAProxyHandler.security_engine = engine
    server = ThreadedHTTPServer((proxy_host, proxy_port), CyberRNAProxyHandler)
    return server

