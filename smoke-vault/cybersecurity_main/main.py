"""
CyberRNA Adaptive Security Backend Server
=========================================
High-performance FastAPI service providing real-time ML anomaly detection,
dynamic policy state transitions, and reverse-proxy gateway capabilities
to protect SmokeVault (Node.js/Express e-commerce store).

Run locally:
    python3 main.py
or:
    uvicorn main:app --host 0.0.0.0 --port 8000
"""

from __future__ import annotations

import collections
import os
import sys
import time
from typing import Any, Dict, List, Optional

# Ensure cybersecurity_main directory is in Python module search path
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from fastapi import Body, FastAPI, HTTPException, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse
import httpx
from pydantic import BaseModel, Field
import uvicorn
import yaml

from cyberna import TrafficGenerator
from cyberrna.collector import EndpointCategory, RequestSanitizer, SafeRequestMetadata
from cyberrna.detector import AnomalyDetector
from cyberrna.logger import log_request_event, logger, setup_logger
from cyberrna.policy_controller import DefensiveMode, PolicyAction
from cyberrna.proxy import CyberRNASecurityEngine

# ---------------------------------------------------------
# Configuration & Engine Initialization
# ---------------------------------------------------------
CONFIG_FILE = os.path.join(BASE_DIR, "config", "policies.yaml")
MODEL_FILE = os.path.join(BASE_DIR, "models", "isolation_forest.pkl")
LOGS_DIR = os.path.join(BASE_DIR, "logs")
os.makedirs(LOGS_DIR, exist_ok=True)

setup_logger(
    log_file=os.path.join(LOGS_DIR, "cyberrna.log"),
    level="INFO",
    log_to_console=False,
)

# Load YAML policies
config_data = {}
if os.path.exists(CONFIG_FILE):
    with open(CONFIG_FILE, "r", encoding="utf-8") as f:
        config_data = yaml.safe_load(f) or {}

upstream_cfg = config_data.get("upstream", {})
upstream_host = upstream_cfg.get("host", "127.0.0.1")
upstream_port = int(upstream_cfg.get("port", 3000))
upstream_base_url = f"http://{upstream_host}:{upstream_port}"

initial_mode = config_data.get("mode", "shadow").lower()
is_shadow = (initial_mode == "shadow")

detector_cfg = config_data.get("detector", {})
batch_size = detector_cfg.get("batch_size", 10)
threshold = float(detector_cfg.get("anomaly_threshold", 0.50))

# Initialize the core CyberRNA Security Engine
security_engine = CyberRNASecurityEngine(
    upstream_host=upstream_host,
    upstream_port=upstream_port,
    batch_size=batch_size,
    is_shadow_mode=is_shadow,
    threshold=threshold,
)

# Load trained IsolationForest model
if os.path.exists(MODEL_FILE):
    loaded = security_engine.detector.load_model(MODEL_FILE)
    if loaded:
        logger.info(f"Loaded IsolationForest model from {MODEL_FILE}")
    else:
        logger.warning(f"Could not load model from {MODEL_FILE}")
else:
    logger.warning(f"Model file {MODEL_FILE} not found. Baseline fit may be required.")

# In-memory circular telemetry buffer for dashboard display
MAX_EVENT_LOGS = 100
audit_events: collections.deque = collections.deque(maxlen=MAX_EVENT_LOGS)
stats = {
    "total_inspected": 0,
    "total_anomalies": 0,
    "total_blocks": 0,
    "start_time": time.time(),
}

# ---------------------------------------------------------
# FastAPI App Definition
# ---------------------------------------------------------
app = FastAPI(
    title="CyberRNA Adaptive Security Intelligence Server",
    description="Backend ML anomaly detection & policy state engine protecting SmokeVault",
    version="2.0.0",
)

# Allow CORS so SmokeVault frontend and backend can call telemetry freely
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------
# Request Models
# ---------------------------------------------------------
class InspectPayload(BaseModel):
    client_ip: Optional[str] = "127.0.0.1"
    method: Optional[str] = "GET"
    endpoint: Optional[str] = "/"
    payload_size: Optional[int] = 0
    headers: Optional[Dict[str, str]] = Field(default_factory=dict)
    status_code: Optional[int] = 200
    response_time_ms: Optional[float] = 5.0
    request_id: Optional[str] = None


class ModePayload(BaseModel):
    mode: str = Field(..., description="'shadow' (observe only) or 'active' (enforcing)")


class ThreatSimulationPayload(BaseModel):
    attack_type: str = Field(
        "credential_stuffing",
        description="'credential_stuffing', 'ddos', 'payload_burst', or 'recon_scan'",
    )
    count: Optional[int] = 10


# ---------------------------------------------------------
# Core Helper Functions
# ---------------------------------------------------------
async def check_upstream_health() -> Dict[str, Any]:
    """Tests if SmokeVault is reachable on port 3000."""
    try:
        async with httpx.AsyncClient(timeout=1.5) as client:
            resp = await client.get(f"{upstream_base_url}/api/network-info")
            if resp.status_code == 200:
                data = resp.json()
                return {"online": True, "status": "connected", "details": data}
            return {"online": True, "status": f"HTTP {resp.status_code}"}
    except Exception as e:
        return {"online": False, "status": "offline", "error": str(e)}


# ---------------------------------------------------------
# Routes
# ---------------------------------------------------------
@app.get("/", response_class=HTMLResponse)
async def root():
    posture = security_engine.controller.current_mode.value
    mode_str = "SHADOW (Observe & Log)" if security_engine.safety_validator.is_shadow_mode else "ACTIVE (Enforcing)"
    score = security_engine.latest_anomaly_score
    upstream_info = await check_upstream_health()

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>CyberRNA Security Backend Server</title>
    <style>
        body {{ font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0f172a; color: #f8fafc; margin: 0; padding: 2rem; }}
        .container {{ max-width: 900px; margin: 0 auto; }}
        .card {{ background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 1.5rem; margin-bottom: 1.5rem; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.3); }}
        h1 {{ color: #38bdf8; margin-top: 0; display: flex; align-items: center; gap: 0.5rem; }}
        .badge {{ display: inline-block; padding: 0.25rem 0.75rem; border-radius: 9999px; font-weight: bold; font-size: 0.85rem; }}
        .badge-normal {{ background: #065f46; color: #34d399; }}
        .badge-alert {{ background: #991b1b; color: #f87171; }}
        .grid {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-top: 1rem; }}
        .stat-box {{ background: #0f172a; border: 1px solid #334155; border-radius: 8px; padding: 1rem; }}
        .stat-label {{ font-size: 0.8rem; color: #94a3b8; text-transform: uppercase; }}
        .stat-val {{ font-size: 1.4rem; font-weight: bold; color: #f1f5f9; margin-top: 0.25rem; }}
        code {{ background: #334155; padding: 0.2rem 0.4rem; border-radius: 4px; font-family: monospace; font-size: 0.9em; }}
        a {{ color: #38bdf8; text-decoration: none; }}
        a:hover {{ text-decoration: underline; }}
    </style>
</head>
<body>
    <div class="container">
        <h1>🛡️ CyberRNA Adaptive Security Backend</h1>
        <p>Real-time statistical & Machine Learning defense server protecting <strong>SmokeVault</strong>.</p>
        
        <div class="card">
            <h3>Defensive Posture: <span class="badge {'badge-normal' if posture == 'NORMAL' else 'badge-alert'}">{posture}</span></h3>
            <p><strong>Operating Mode:</strong> {mode_str}</p>
            <p><strong>Upstream Target:</strong> <a href="{upstream_base_url}" target="_blank">{upstream_base_url}</a> ({'🟢 ONLINE' if upstream_info['online'] else '🔴 OFFLINE'})</p>

            <div class="grid">
                <div class="stat-box">
                    <div class="stat-label">Anomaly Score</div>
                    <div class="stat-val">{score:.3f} / {security_engine.detector.threshold:.2f}</div>
                </div>
                <div class="stat-box">
                    <div class="stat-label">Total Inspected</div>
                    <div class="stat-val">{stats['total_inspected']}</div>
                </div>
                <div class="stat-box">
                    <div class="stat-label">Anomalies Detected</div>
                    <div class="stat-val">{stats['total_anomalies']}</div>
                </div>
                <div class="stat-box">
                    <div class="stat-label">Blocked Hostile IPs</div>
                    <div class="stat-val">{len(security_engine.controller.blocked_ips)}</div>
                </div>
            </div>
        </div>

        <div class="card">
            <h3>API Endpoints for SmokeVault</h3>
            <ul>
                <li><code>GET /health</code> - Service and upstream connectivity status</li>
                <li><code>POST /api/security/inspect</code> - Real-time ML inspection of incoming request metadata</li>
                <li><code>GET /api/security/telemetry</code> - Full telemetry feed & threat metrics for Admin Portal</li>
                <li><code>POST /api/security/mode</code> - Switch between <code>shadow</code> and <code>active</code> mode</li>
                <li><code>POST /api/security/simulate-threat</code> - Trigger simulated attack burst for live testing</li>
                <li><code>POST /api/security/reset-threats</code> - Reset posture to NORMAL</li>
                <li><code>GET /docs</code> - Interactive Swagger API documentation</li>
            </ul>
        </div>
    </div>
</body>
</html>"""


@app.get("/health")
async def health_check():
    upstream = await check_upstream_health()
    return {
        "status": "healthy",
        "service": "cybersecurity_main",
        "engine": "CyberRNA Adaptive ML Security Layer",
        "posture": security_engine.controller.current_mode.value,
        "is_shadow_mode": security_engine.safety_validator.is_shadow_mode,
        "model_loaded": security_engine.detector.is_trained,
        "upstream_host": upstream_host,
        "upstream_port": upstream_port,
        "upstream_alive": upstream["online"],
        "uptime_seconds": int(time.time() - stats["start_time"]),
    }


@app.post("/api/security/inspect")
async def inspect_request(payload: InspectPayload):
    """
    Called by SmokeVault middleware or reverse proxy to inspect an HTTP request.
    Feeds metadata into IsolationForest sliding window and returns defensive decision.
    """
    req_id = payload.request_id or f"req_{int(time.time() * 1000) % 1000000:06d}"
    t0 = time.perf_counter()

    outcome, safety_eval, score, active_mode = security_engine.process_request(
        request_id=req_id,
        client_ip=payload.client_ip or "127.0.0.1",
        method=(payload.method or "GET").upper(),
        endpoint=payload.endpoint or "/",
        payload_size=payload.payload_size or 0,
        headers=payload.headers or {},
    )

    proc_time_ms = round((time.perf_counter() - t0) * 1000.0, 3)

    stats["total_inspected"] += 1
    is_anomaly = (score >= security_engine.detector.threshold)
    if is_anomaly:
        stats["total_anomalies"] += 1
    if outcome.action == PolicyAction.DROP:
        stats["total_blocks"] += 1

    event_record = {
        "timestamp": time.time(),
        "request_id": req_id,
        "client_ip": payload.client_ip,
        "method": payload.method,
        "endpoint": payload.endpoint,
        "anomaly_score": round(score, 4),
        "posture": active_mode.value,
        "decision": outcome.action.value,
        "shadow_would_action": safety_eval.shadow_would_action.value,
        "safety_verdict": safety_eval.verdict,
        "is_shadow_mode": security_engine.safety_validator.is_shadow_mode,
        "processing_time_ms": proc_time_ms,
        "reasons": security_engine.latest_reasons,
    }
    audit_events.appendleft(event_record)

    log_request_event(
        request_id=req_id,
        client_ip=payload.client_ip or "127.0.0.1",
        method=payload.method or "GET",
        endpoint=payload.endpoint or "/",
        expected_label="UNKNOWN",
        model_prediction="ANOMALY" if is_anomaly else "BENIGN",
        anomaly_score=score,
        threshold=security_engine.detector.threshold,
        active_policy=active_mode.value,
        safety_verdict=safety_eval.verdict,
        action_taken=outcome.action.value if not security_engine.safety_validator.is_shadow_mode else "FORWARDED (SHADOW)",
        processing_time_ms=proc_time_ms,
        is_shadow_mode=security_engine.safety_validator.is_shadow_mode,
    )

    return {
        "status": "success",
        "decision": outcome.action.value,
        "should_forward": outcome.should_forward_upstream,
        "anomaly_score": round(score, 4),
        "threshold": security_engine.detector.threshold,
        "posture": active_mode.value,
        "safety_verdict": safety_eval.verdict,
        "is_shadow_mode": security_engine.safety_validator.is_shadow_mode,
        "shadow_would_action": safety_eval.shadow_would_action.value,
        "reasons": security_engine.latest_reasons,
        "processing_time_ms": proc_time_ms,
    }


@app.get("/api/security/telemetry")
async def get_telemetry():
    """
    Returns live defense posture, anomaly metrics, and recent threat events
    to power the SmokeVault Admin Portal.
    """
    upstream = await check_upstream_health()
    return {
        "service": "CyberRNA Adaptive Defense Layer",
        "posture": security_engine.controller.current_mode.value,
        "operating_mode": "shadow" if security_engine.safety_validator.is_shadow_mode else "active",
        "is_shadow_mode": security_engine.safety_validator.is_shadow_mode,
        "anomaly_score": round(security_engine.latest_anomaly_score, 4),
        "anomaly_threshold": security_engine.detector.threshold,
        "reasons": security_engine.latest_reasons,
        "stats": {
            "total_inspected": stats["total_inspected"],
            "total_anomalies": stats["total_anomalies"],
            "total_blocks": stats["total_blocks"],
            "uptime_seconds": int(time.time() - stats["start_time"]),
        },
        "blocked_ips": list(security_engine.controller.blocked_ips),
        "whitelisted_ips": list(security_engine.controller.whitelisted_ips),
        "upstream": {
            "host": upstream_host,
            "port": upstream_port,
            "url": upstream_base_url,
            "alive": upstream["online"],
            "status": upstream["status"],
        },
        "recent_events": list(audit_events)[:25],
    }


@app.post("/api/security/mode")
async def set_mode(payload: ModePayload):
    """Dynamically toggle between shadow (monitoring) and active (enforcement) mode."""
    mode = payload.mode.lower().strip()
    if mode not in ("shadow", "active"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Mode must be either 'shadow' or 'active'",
        )

    is_shadow_mode = (mode == "shadow")
    security_engine.safety_validator.is_shadow_mode = is_shadow_mode
    security_engine.is_shadow_mode = is_shadow_mode
    logger.info(f"CyberRNA operating mode switched to: {mode.upper()}")

    return {
        "status": "success",
        "operating_mode": mode,
        "is_shadow_mode": is_shadow_mode,
        "message": f"Operating mode switched to {mode.upper()}",
    }


@app.post("/api/security/simulate-threat")
async def simulate_threat(payload: ThreatSimulationPayload):
    """
    Generates a burst of attack traffic through the pipeline to demonstrate
    dynamic posture escalation (NORMAL -> ELEVATED -> HIGH_ALERT -> EMERGENCY_LOCKDOWN).
    """
    attack_type = payload.attack_type.lower()
    count = min(max(payload.count or 10, 5), 50)
    curr_time = time.time()

    if attack_type == "credential_stuffing":
        raw_batch = TrafficGenerator.generate_credential_stuffing_batch(curr_time, count=count)
    elif attack_type == "payload_burst":
        raw_batch = TrafficGenerator.generate_large_payload_batch(curr_time, count=count)
    elif attack_type == "recon_scan":
        raw_batch = TrafficGenerator.generate_mixed_attack_batch(curr_time, count=count)
    else:  # ddos
        raw_batch = TrafficGenerator.generate_dos_flood_batch(curr_time, count=count)

    inspected_results = []
    for r in raw_batch:
        req_id = f"sim_{int(time.time() * 1000) % 1000000:06d}"
        outcome, safety_eval, score, active_mode = security_engine.process_request(
            request_id=req_id,
            client_ip=r.client_ip,
            method=r.method,
            endpoint=r.endpoint,
            payload_size=r.payload_size,
            headers={"user-agent": "AttackSimulator/2.0"},
            expected_label="ATTACK",
        )
        stats["total_inspected"] += 1
        stats["total_anomalies"] += 1

        rec = {
            "timestamp": time.time(),
            "request_id": req_id,
            "client_ip": r.client_ip,
            "method": r.method,
            "endpoint": r.endpoint,
            "anomaly_score": round(score, 4),
            "posture": active_mode.value,
            "decision": outcome.action.value,
            "shadow_would_action": safety_eval.shadow_would_action.value,
            "safety_verdict": safety_eval.verdict,
            "is_shadow_mode": security_engine.safety_validator.is_shadow_mode,
            "processing_time_ms": 0.45,
            "reasons": security_engine.latest_reasons,
        }
        audit_events.appendleft(rec)
        inspected_results.append(rec)

    return {
        "status": "simulated",
        "attack_type": attack_type,
        "count": count,
        "new_posture": security_engine.controller.current_mode.value,
        "anomaly_score": round(security_engine.latest_anomaly_score, 4),
        "reasons": security_engine.latest_reasons,
        "blocked_ips": list(security_engine.controller.blocked_ips),
    }


@app.post("/api/security/reset-threats")
async def reset_threats():
    """Resets defense state back to NORMAL baseline."""
    security_engine.controller.current_mode = DefensiveMode.NORMAL
    security_engine.controller.consecutive_anomalous_batches = 0
    security_engine.controller.consecutive_clean_batches = 0
    security_engine.controller.blocked_ips.clear()
    security_engine.latest_anomaly_score = 0.04
    security_engine.latest_reasons = []

    logger.info("Defense posture manually reset to NORMAL baseline.")
    return {
        "status": "reset",
        "posture": "NORMAL",
        "anomaly_score": 0.04,
        "blocked_ips": [],
        "message": "Security state returned to baseline NORMAL.",
    }


# ---------------------------------------------------------
# Optional WAF Reverse Proxy: Forward non-security routes to SmokeVault
# ---------------------------------------------------------
@app.api_route("/{path_name:path}", methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS", "HEAD"])
async def gateway_proxy(request: Request, path_name: str):
    """
    Transparent WAF gateway: forwards any non-API traffic to SmokeVault (port 3000)
    after passing it through CyberRNA inspection!
    """
    # Exclude CyberRNA native documentation and OpenAPI paths
    if path_name.startswith(("docs", "openapi.json", "redoc", "api/security", "health")):
        raise HTTPException(status_code=404, detail="Not Found")

    target_url = f"{upstream_base_url}/{path_name}"
    if request.url.query:
        target_url += f"?{request.url.query}"

    client_ip = request.headers.get("x-forwarded-for", request.client.host if request.client else "127.0.0.1")
    if "," in client_ip:
        client_ip = client_ip.split(",")[0].strip()

    body = await request.body()

    # Pass through CyberRNA inspection
    req_id = f"waf_{int(time.time() * 1000) % 1000000:06d}"
    headers_dict = dict(request.headers)
    outcome, safety_eval, score, active_mode = security_engine.process_request(
        request_id=req_id,
        client_ip=client_ip,
        method=request.method,
        endpoint=f"/{path_name}",
        payload_size=len(body),
        headers=headers_dict,
    )

    stats["total_inspected"] += 1
    if score >= security_engine.detector.threshold:
        stats["total_anomalies"] += 1

    # Record event
    rec = {
        "timestamp": time.time(),
        "request_id": req_id,
        "client_ip": client_ip,
        "method": request.method,
        "endpoint": f"/{path_name}",
        "anomaly_score": round(score, 4),
        "posture": active_mode.value,
        "decision": outcome.action.value,
        "shadow_would_action": safety_eval.shadow_would_action.value,
        "safety_verdict": safety_eval.verdict,
        "is_shadow_mode": security_engine.safety_validator.is_shadow_mode,
        "processing_time_ms": 1.2,
        "reasons": security_engine.latest_reasons,
    }
    audit_events.appendleft(rec)

    # In active mode, block if DROP was decided
    if not outcome.should_forward_upstream:
        stats["total_blocks"] += 1
        return Response(
            content=outcome.body,
            status_code=outcome.status_code,
            headers={
                **outcome.headers,
                "X-CyberRNA-Mode": active_mode.value,
                "X-CyberRNA-Score": f"{score:.4f}",
                "X-CyberRNA-Action": outcome.action.value,
            },
        )

    # Forward to SmokeVault
    exclude_headers = {"host", "content-length"}
    forward_headers = {k: v for k, v in request.headers.items() if k.lower() not in exclude_headers}
    forward_headers["X-Forwarded-For"] = client_ip
    forward_headers["X-CyberRNA-Inspected"] = "true"

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.request(
                method=request.method,
                url=target_url,
                headers=forward_headers,
                content=body if body else None,
            )

            resp_headers = dict(resp.headers)
            for h in ("content-encoding", "transfer-encoding", "content-length"):
                resp_headers.pop(h, None)

            # Inject CyberRNA telemetry headers
            resp_headers["X-CyberRNA-Posture"] = active_mode.value
            resp_headers["X-CyberRNA-Score"] = f"{score:.4f}"
            resp_headers["X-CyberRNA-Verdict"] = safety_eval.verdict

            return Response(
                content=resp.content,
                status_code=resp.status_code,
                headers=resp_headers,
            )
    except Exception as exc:
        return JSONResponse(
            status_code=502,
            content={
                "error": "Bad Gateway",
                "message": f"CyberRNA could not forward request to SmokeVault at {upstream_base_url}",
                "detail": str(exc),
            },
        )


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8080))
    print(f"\n=======================================================")
    print(f"🛡️  Starting CyberRNA Adaptive Security Backend Server")
    print(f"    Target Upstream Website: {upstream_base_url}")
    print(f"    Operating Mode:          {'SHADOW' if is_shadow else 'ACTIVE'}")
    print(f"    FastAPI Server Port:     {port}")
    print(f"=======================================================\n")
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
