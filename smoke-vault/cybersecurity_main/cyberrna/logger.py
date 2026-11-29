"""
CyberRNA Diagnostic & Audit Logger
==================================
Handles structured logging for incoming requests, ML anomaly scores, policy decisions,
safety validation checks, and enforcement outcomes.
"""

from __future__ import annotations

import logging
import os
import sys
from typing import Any, Dict, List, Optional

DEFAULT_LOG_FILE = "logs/cyberrna.log"

logger = logging.getLogger("cyberrna")
logger.addHandler(logging.NullHandler())


def setup_logger(
    log_file: Optional[str] = DEFAULT_LOG_FILE,
    level: str = "INFO",
    log_to_console: bool = False,
) -> logging.Logger:
    """Configures the CyberRNA application logger."""
    log_level = getattr(logging, level.upper(), logging.INFO) if isinstance(level, str) else level
    logger.setLevel(log_level)
    logger.handlers.clear()
    logger.propagate = False

    formatter = logging.Formatter(
        fmt="%(asctime)s [%(levelname)s] [%(name)s] %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )

    if log_file and log_file.strip().lower() not in ("", "none", "false"):
        os.makedirs(os.path.dirname(os.path.abspath(log_file)), exist_ok=True)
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


def log_request_event(
    request_id: str,
    client_ip: str,
    method: str,
    endpoint: str,
    expected_label: str,
    model_prediction: str,
    anomaly_score: float,
    threshold: float,
    active_policy: str,
    safety_verdict: str,
    action_taken: str,
    processing_time_ms: float,
    is_shadow_mode: bool = True,
    extra_details: Optional[Dict[str, Any]] = None,
):
    """
    Logs an individual request event with all diagnostic telemetry for post-incident review.
    """
    mode_tag = "[SHADOW]" if is_shadow_mode else "[ACTIVE]"
    logger.info(
        "%s ID: %-12s | IP: %-15s | %-6s %-20s | Label: %-6s | Pred: %-6s | Score: %6.4f (Thr: %.2f) | Policy: %-18s | Safety: %-14s | Action: %-10s | Latency: %6.2f ms",
        mode_tag,
        request_id,
        client_ip,
        method,
        endpoint[:20],
        expected_label,
        model_prediction,
        anomaly_score,
        threshold,
        active_policy,
        safety_verdict,
        action_taken,
        processing_time_ms,
        extra=extra_details or {},
    )

