"""
CyberRNA Request Collector
==========================
Captures and sanitizes incoming request metadata without collecting passwords,
tokens, cookies, or sensitive payload bodies.
"""

from __future__ import annotations

import re
import time
from collections import deque
from dataclasses import dataclass, field
from enum import Enum
from typing import Deque, Dict, List, Optional, Set, Tuple


class EndpointCategory(Enum):
    PUBLIC = "PUBLIC"
    AUTH = "AUTH"
    ADMIN = "ADMIN"
    API = "API"
    STATIC = "STATIC"


@dataclass
class SafeRequestMetadata:
    """Safe representation of an HTTP request for traffic analysis."""
    request_id: str
    timestamp: float
    client_ip: str
    method: str
    endpoint: str                    # Sanitized path (sensitive query parameters stripped)
    payload_size: int                # In bytes
    category: EndpointCategory = EndpointCategory.PUBLIC
    status_code: int = 200
    response_time_ms: float = 0.0
    expected_label: str = "BENIGN"   # "BENIGN" or "ATTACK" (for benchmark testing)
    headers_summary: Dict[str, str] = field(default_factory=dict)
    _start_time: float = field(default=0.0, repr=False)

    def is_sensitive(self) -> bool:
        return self.category in (EndpointCategory.AUTH, EndpointCategory.ADMIN)


class RequestSanitizer:
    """Strips credentials, secret tokens, and sensitive query strings."""

    SENSITIVE_PARAM_PATTERN = re.compile(
        r"(password|token|secret|api_key|apikey|auth|session|credit_card)=[^&]+",
        re.IGNORECASE,
    )
    SAFE_HEADER_NAMES = {
        "user-agent",
        "content-type",
        "content-length",
        "host",
        "x-forwarded-for",
        "accept",
    }

    @classmethod
    def sanitize_endpoint(cls, endpoint: str) -> str:
        """Removes sensitive query parameter values from URL."""
        if "?" in endpoint:
            path, query = endpoint.split("?", 1)
            sanitized_query = cls.SENSITIVE_PARAM_PATTERN.sub(r"\1=[REDACTED]", query)
            return f"{path}?{sanitized_query}"
        return endpoint

    @classmethod
    def categorize_endpoint(cls, path: str) -> EndpointCategory:
        """Determines behavioral category based on route path."""
        p = path.lower().split("?")[0]
        if any(p.startswith(pref) for pref in ("/login", "/auth", "/signin", "/reset-password", "/oauth")):
            return EndpointCategory.AUTH
        if any(p.startswith(pref) for pref in ("/admin", "/config", "/dashboard", "/manage")):
            return EndpointCategory.ADMIN
        if any(p.startswith(pref) for pref in ("/api/", "/v1/", "/v2/", "/graphql", "/rest/")):
            return EndpointCategory.API
        if any(p.endswith(ext) for ext in (".css", ".js", ".png", ".jpg", ".jpeg", ".svg", ".ico", ".woff", ".woff2")):
            return EndpointCategory.STATIC
        return EndpointCategory.PUBLIC

    @classmethod
    def filter_headers(cls, headers: Dict[str, str]) -> Dict[str, str]:
        """Keeps only non-sensitive headers."""
        return {
            k.lower(): v
            for k, v in headers.items()
            if k.lower() in cls.SAFE_HEADER_NAMES
        }


class RequestCollector:
    """
    Maintains safe in-memory sliding windows (1s, 10s, 60s) and batch queues
    for real-time behavioral feature extraction.
    """

    def __init__(self, max_history_seconds: float = 120.0):
        self.max_history_seconds = max_history_seconds
        self.history: Deque[SafeRequestMetadata] = deque()
        self.batch_queue: List[SafeRequestMetadata] = []
        self.total_collected: int = 0

    def collect(
        self,
        request_id: str,
        client_ip: str,
        method: str,
        endpoint: str,
        payload_size: int,
        headers: Optional[Dict[str, str]] = None,
        status_code: int = 200,
        response_time_ms: float = 0.0,
        expected_label: str = "BENIGN",
    ) -> SafeRequestMetadata:
        """Records safe metadata for an incoming HTTP request."""
        sanitized_endpoint = RequestSanitizer.sanitize_endpoint(endpoint)
        category = RequestSanitizer.categorize_endpoint(sanitized_endpoint)
        safe_headers = RequestSanitizer.filter_headers(headers or {})

        now = time.time()
        record = SafeRequestMetadata(
            request_id=request_id,
            timestamp=now,
            client_ip=client_ip,
            method=method.upper(),
            endpoint=sanitized_endpoint,
            payload_size=max(0, payload_size),
            category=category,
            status_code=status_code,
            response_time_ms=response_time_ms,
            expected_label=expected_label,
            headers_summary=safe_headers,
            _start_time=time.perf_counter(),
        )

        self.history.append(record)
        self.batch_queue.append(record)
        self.total_collected += 1
        self._prune_history(now)

        return record

    def _prune_history(self, current_time: float):
        """Removes records older than the maximum history horizon."""
        cutoff = current_time - self.max_history_seconds
        while self.history and self.history[0].timestamp < cutoff:
            self.history.popleft()

    def get_window(self, seconds: float) -> List[SafeRequestMetadata]:
        """Returns requests observed within the last `seconds`."""
        cutoff = time.time() - seconds
        return [r for r in self.history if r.timestamp >= cutoff]

    def pop_batch(self, batch_size: int = 10) -> Optional[List[SafeRequestMetadata]]:
        """Pops a full batch of `batch_size` requests if available."""
        if len(self.batch_queue) >= batch_size:
            batch = self.batch_queue[:batch_size]
            self.batch_queue = self.batch_queue[batch_size:]
            return batch
        return None

    def flush_remaining_batch(self) -> Optional[List[SafeRequestMetadata]]:
        """Flushes any remaining requests in the batch queue."""
        if self.batch_queue:
            batch = list(self.batch_queue)
            self.batch_queue.clear()
            return batch
        return None

