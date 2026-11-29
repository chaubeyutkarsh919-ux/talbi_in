"""
CyberRNA Entrypoint & CLI Orchestrator
======================================
Launches the CyberRNA security layer as a reverse proxy in front of your website,
or runs simulation benchmarks and upstream diagnostics.
"""

from __future__ import annotations

import argparse
import http.client
import os
import random
import sys
import time
from typing import List

import numpy as np
import yaml

from cyberna import TerminalColors, TrafficGenerator  # Reuse calibrated benchmark generator
from cyberrna.collector import SafeRequestMetadata
from cyberrna.detector import AnomalyDetector
from cyberrna.logger import logger, setup_logger
from cyberrna.proxy import CyberRNAProxyHandler, CyberRNASecurityEngine, ThreadedHTTPServer


def load_config(config_path: str = "config/policies.yaml") -> dict:
    """Loads YAML configuration with sane defaults."""
    if os.path.exists(config_path):
        with open(config_path, "r", encoding="utf-8") as f:
            return yaml.safe_load(f) or {}
    return {}


def check_upstream_connection(host: str = "127.0.0.1", port: int = 8000) -> bool:
    """Tests if the target website is alive and reachable on port 8000."""
    try:
        conn = http.client.HTTPConnection(host, port, timeout=2.0)
        conn.request("GET", "/")
        resp = conn.getresponse()
        conn.close()
        return True
    except Exception:
        return False


def bootstrap_or_load_detector(
    detector: AnomalyDetector,
    model_path: str = "models/isolation_forest.pkl",
    baseline_batch_count: int = 120,
    batch_size: int = 10,
) -> bool:
    """Loads pre-trained model or bootstraps a fresh baseline and saves it."""
    if detector.load_model(model_path):
        return True

    print(f"[*] Bootstrapping IsolationForest detector on {baseline_batch_count} benign baseline windows...", end="", flush=True)
    from cyberrna.collector import SafeRequestMetadata
    from cyberrna.feature_extractor import FeatureExtractor

    extractor = FeatureExtractor()
    vectors = []
    metrics_list = []
    curr_time = time.time()

    for i in range(baseline_batch_count):
        raw_batch = TrafficGenerator.generate_benign_batch(start_time=curr_time + i * 2.0, count=batch_size)
        safe_batch = [
            SafeRequestMetadata(
                request_id=r.request_id,
                timestamp=r.timestamp,
                client_ip=r.client_ip,
                method=r.method,
                endpoint=r.endpoint,
                payload_size=r.payload_size,
                status_code=r.status_code,
                response_time_ms=r.response_time_ms,
                expected_label="BENIGN",
            )
            for r in raw_batch
        ]
        vec, m = extractor.extract_from_batch(safe_batch)
        vectors.append(vec)
        metrics_list.append(m)

    detector.fit_baseline(np.array(vectors), metrics_list)
    detector.save_model(model_path)
    print(f" {TerminalColors.GREEN}[CALIBRATED & SAVED -> {model_path}]{TerminalColors.RESET}")
    return True


def run_proxy(
    proxy_host: str = "0.0.0.0",
    proxy_port: int = 8080,
    upstream_host: str = "127.0.0.1",
    upstream_port: int = 8000,
    mode: str = "shadow",
    config_path: str = "config/policies.yaml",
):
    """Starts the CyberRNA Reverse Proxy in front of the target website."""
    cfg = load_config(config_path)
    log_cfg = cfg.get("logging", {})
    setup_logger(
        log_file=log_cfg.get("log_file", "logs/cyberrna.log"),
        level=log_cfg.get("level", "INFO"),
        log_to_console=log_cfg.get("log_to_console", False),
    )
              
    is_shadow = (mode.lower() == "shadow")
    detector_cfg = cfg.get("detector", {})
    batch_size = detector_cfg.get("batch_size", 10)
    threshold = detector_cfg.get("anomaly_threshold", 0.50)
    model_path = detector_cfg.get("model_path", "models/isolation_forest.pkl")

    engine = CyberRNASecurityEngine(
        upstream_host=upstream_host,
        upstream_port=upstream_port,
        batch_size=batch_size,
        is_shadow_mode=is_shadow,
        threshold=threshold,
    )

    bootstrap_or_load_detector(
        detector=engine.detector,
        model_path=model_path,
        baseline_batch_count=detector_cfg.get("bootstrap_baseline_batches", 120),
        batch_size=batch_size,
    )

    c = TerminalColors
    print(f"\n{c.BOLD}{c.CYAN}================================================================================{c.RESET}")
    print(f"{c.BOLD}{c.CYAN}                    CyberRNA Adaptive Security Layer                            {c.RESET}")
    print(f"{c.BOLD}{c.CYAN}================================================================================{c.RESET}")
    mode_badge = (
        f"{c.GREEN}{c.BOLD}[SHADOW MODE - OBSERVE ONLY]{c.RESET}"
        if is_shadow
        else f"{c.RED}{c.BOLD}[ACTIVE ENFORCEMENT]{c.RESET}"
    )
    print(f" Operating Mode       : {mode_badge}")
    print(f" Proxy Entry Point    : {c.BOLD}http://127.0.0.1:{proxy_port}{c.RESET} (Send your traffic here)")
    print(f" Protected Upstream   : {c.BOLD}http://{upstream_host}:{upstream_port}{c.RESET}")
    print(f" Anomaly Threshold    : {threshold:.2f} (IsolationForest calibrated probability)")
    print(f" Safety Validator     : Active (Whitelisted IPs, protected routes, escalation limits)")
    print(f" Audit & Telemetry    : {log_cfg.get('log_file', 'logs/cyberrna.log')}")
    print(f"{c.BOLD}{c.CYAN}================================================================================{c.RESET}")

    upstream_alive = check_upstream_connection(upstream_host, upstream_port)
    if upstream_alive:
        print(f" [*] Upstream website connection: {c.GREEN}[CONNECTED]{c.RESET}")
    else:
        print(f" [!] Upstream website on {upstream_host}:{upstream_port} {c.YELLOW}[NOT DETECTED YET]{c.RESET}")
        print(f"     CyberRNA proxy is running and will forward requests when your app starts.")
        print(f"     (Or run demo app: python3 demo_app.py)")

    print(f"\n{c.DIM}Press Ctrl+C to stop the proxy.{c.RESET}\n")

    CyberRNAProxyHandler.security_engine = engine
    server = ThreadedHTTPServer((proxy_host, proxy_port), CyberRNAProxyHandler)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print(f"\n{c.YELLOW}[*] Stopping CyberRNA Proxy Server...{c.RESET}")
        server.server_close()
        print(f"[*] Proxy stopped cleanly.")


def main():
    parser = argparse.ArgumentParser(description="CyberRNA Adaptive Security Layer")
    parser.add_argument(
        "--mode",
        choices=["shadow", "active"],
        default="shadow",
        help="Operating mode: 'shadow' (observe & log only) or 'active' (enforce rate limits & drops)",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=8080,
        help="Local port for CyberRNA reverse proxy entrypoint (default: 8080)",
    )
    parser.add_argument(
        "--upstream-host",
        type=str,
        default="127.0.0.1",
        help="Host of your existing website application (default: 127.0.0.1)",
    )
    parser.add_argument(
        "--upstream-port",
        type=int,
        default=8000,
        help="Port of your existing website application (default: 8000)",
    )
    parser.add_argument(
        "--config",
        type=str,
        default="config/policies.yaml",
        help="Path to YAML configuration file (default: config/policies.yaml)",
    )
    parser.add_argument(
        "--check-upstream",
        action="store_true",
        help="Check connectivity to the upstream application on port 8000 and exit",
    )

    args = parser.parse_args()

    if args.check_upstream:
        alive = check_upstream_connection(args.upstream_host, args.upstream_port)
        if alive:
            print(f"SUCCESS: Upstream website at http://{args.upstream_host}:{args.upstream_port} is ONLINE.")
            sys.exit(0)
        else:
            print(f"WARNING: Upstream website at http://{args.upstream_host}:{args.upstream_port} is NOT reachable.")
            sys.exit(1)

    run_proxy(
        proxy_port=args.port,
        upstream_host=args.upstream_host,
        upstream_port=args.upstream_port,
        mode=args.mode,
        config_path=args.config,
    )


# ASGI application instance for uvicorn compatibility
try:
    from main import app  # Expose target app if launched via uvicorn cyberrna.main:app
except ImportError:
    from fastapi import FastAPI
    app = FastAPI(title="CyberRNA Security Layer")


if __name__ == "__main__":
    main()

