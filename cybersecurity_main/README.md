# CyberRNA: Adaptive Security & Anomaly Detection Layer

A modular, adaptive cyber-defense prototype and reverse proxy security layer for web applications. The system sits between incoming client traffic and your existing website (e.g., Python FastAPI / Flask / Django on port 8000), evaluates traffic in sliding windows, detects anomalous traffic patterns using an unsupervised **IsolationForest** model, verifies decisions through a **Safety Validator**, and dynamically adapts its defensive posture.

> **Key Architectural Principle**: Always separate detection from enforcement. CyberRNA defaults to **Shadow Mode** (observation-only), logging decisions and simulated actions without blocking real users until policies are validated.

---

## Architecture: Protecting a Local Website

```mermaid
flowchart TD
    Client["Browser / API Client"] --> Proxy["CyberRNA Reverse Proxy (Port 8080)"]
    
    subgraph "CyberRNA Security Engine"
        Proxy --> Coll["1. Request Collector (Sanitized Metadata)"]
        Coll --> Feat["2. Feature Extractor (8 Behavioral Metrics)"]
        Feat --> Det["3. IsolationForest Anomaly Detector"]
        Det --> Ctrl["4. Policy Controller (NORMAL / ELEVATED / HIGH_ALERT / LOCKDOWN)"]
        Ctrl --> Safe["5. Safety Validator (Guards Whitelist, Health Endpoints & Escalation Limits)"]
        Safe --> Enf["6. Enforcement Engine (SHADOW / ACTIVE Mode)"]
    end
    
    Enf -->|Approved / Shadow Mode| WebApp["Your Website (Port 8000)"]
    Enf -.->|Active Mode Block| Client
    
    Enf --> Log["Audit & Diagnostic Log (logs/cyberrna.log)"]
```

---

## Project Structure

```
cybersecurity_main/
├── cyberrna/                   # Core Modular Security Layer
│   ├── collector.py            # Sanitized metadata capture (no passwords/tokens)
│   ├── feature_extractor.py    # 8-dimensional traffic behavioral metrics
│   ├── detector.py             # Calibrated IsolationForest anomaly detector
│   ├── policy_controller.py    # Multi-tier state machine & hysteresis cooldown
│   ├── safety_validator.py     # Independent guardrail for whitelist & route protection
│   ├── enforcement.py          # Action execution (ALLOW, CHALLENGE, THROTTLE, DROP)
│   ├── proxy.py                # Pure Python threaded reverse proxy
│   ├── logger.py               # Structured request diagnostic logging
│   └── main.py                 # CLI launcher for proxy and checks
├── config/
│   └── policies.yaml           # Security rules, thresholds, whitelist & upstream settings
├── models/
│   └── isolation_forest.pkl    # Serialized calibrated model
├── nginx/
│   └── cyberrna.conf           # Optional Nginx reverse proxy configuration
├── tests/
│   ├── test_detector.py        # Detector calibration tests
│   ├── test_controller.py      # State transition & cooldown tests
│   ├── test_safety_validator.py# Guardrail invariant tests
│   └── test_proxy.py           # End-to-end security pipeline tests
├── demo_app.py                 # Standalone sample website on port 8000 for testing
├── cyberna.py                  # Standalone benchmark simulation engine
├── compare.py                  # Baseline comparative benchmarking script
└── requirements.txt            # Python dependencies
```

---

## Quick Start: Protecting Your Local Website

### Step 1: Start Your Existing Website (Port 8000)
Make sure your existing application (FastAPI, Flask, Django, etc.) is running locally on port 8000:
```bash
# E.g., if you have your own app:
# uvicorn main:app --port 8000
# OR run the included sample app:
python3 demo_app.py
```

### Step 2: Check Connectivity
Verify that CyberRNA can reach your application:
```bash
python3 -m cyberrna.main --check-upstream
```

### Step 3: Launch CyberRNA in Shadow Mode (Observation-Only)
Start the CyberRNA reverse proxy on port 8080:
```bash
python3 -m cyberrna.main --mode shadow --port 8080
```
- Your website is now safely accessible at `http://127.0.0.1:8080`.
- All requests are forwarded to your application at `http://127.0.0.1:8000`.
- Telemetry, anomaly scores, and model decisions are recorded in `logs/cyberrna.log` without interfering with real users.

### Step 4: Controlled Enforcement (Active Mode)
Once baseline observation confirms accuracy, enable active enforcement:
```bash
python3 -m cyberrna.main --mode active --port 8080
```
In active mode, approved rate limits, challenges, and hostile IP drops are actively enforced. The **Safety Validator** prevents accidental lockouts of `127.0.0.1` and protected endpoints like `/health`.

---

## Running the Unit Test Suite

Run the comprehensive unit test suite:
```bash
PYTHONPATH=. python3 tests/test_detector.py
PYTHONPATH=. python3 tests/test_controller.py
PYTHONPATH=. python3 tests/test_safety_validator.py
PYTHONPATH=. python3 tests/test_proxy.py
```

## Quick Start

### 1. Run the Multi-Phase Simulation Benchmark
Executes a 5-phase benchmark displaying a live terminal dashboard:
```bash
python3 cyberna.py
```
**Simulated Phases:**
1. Baseline benign user browsing (`NORMAL`).
2. Volumetric HTTP flood attack (`HIGH_ALERT`).
3. Targeted credential stuffing & brute force (`EMERGENCY_LOCKDOWN`).
4. Oversized payload injection / exfiltration.
5. Traffic normalization & hysteresis cooldown back to `NORMAL`.

### 2. Run as a Live HTTP Monitoring Server
You can run the prototype as a live local HTTP server that evaluates every 10 real requests:
```bash
python3 cyberna.py --serve 8080
```
Test with `curl` or automated traffic generators:
```bash
# Send test requests
curl http://127.0.0.1:8080/
curl -X POST http://127.0.0.1:8080/admin/login
```

### 3. Custom Batch Size
To evaluate groups with a different window size (e.g., 20 requests):
```bash
python3 cyberna.py --batch-size 20
```

### 4. Diagnostic Logging
The simulator uses Python's built-in `logging` module to record telemetry events for each request for offline investigation:
- **Logged Fields**:
  - `Request ID`: Identifier of the incoming request
  - `Expected Label`: Ground truth classification (`BENIGN` or `ATTACK`)
  - `Model Prediction`: Anomaly detector output (`BENIGN` or `ATTACK`)
  - `Anomaly Score`: Calibrated normalized anomaly score ($0.0$ to $1.0$)
  - `Threshold`: Decision boundary threshold ($0.50$)
  - `Active Policy`: Active defensive mode (`NORMAL`, `ELEVATED`, `HIGH_ALERT`, `EMERGENCY_LOCKDOWN`)
  - `Processing Time`: End-to-end request processing latency in milliseconds

```bash
# Default run automatically records to simulation_diagnostics.log
python3 cyberna.py

# Specify a custom log file or stream to console
python3 cyberna.py --log-file custom_diagnostics.log --log-console --log-level DEBUG
```

Example log line:
```text
2026-10-28 15:08:16 [INFO] [cyberna.simulator] Request ID: flood_9905 | Expected Label: ATTACK | Model Prediction: ATTACK | Anomaly Score: 0.8852 | Threshold: 0.50 | Active Policy: EMERGENCY_LOCKDOWN | Processing Time: 11.630 ms
```

You can programmatically parse and inspect logged events:
```python
from cyberna import parse_diagnostic_log

events = parse_diagnostic_log("simulation_diagnostics.log")
print(f"Total events analyzed: {len(events)}")
```

---

## Project Structure
- [cyberna.py](file:///Users/utkarshchaubey/cybersecurity_main/cyberna.py): Core prototype containing data models, feature extractor, IsolationForest detector, defensive controller, synthetic traffic generator, and HTTP server.
- [README.md](file:///Users/utkarshchaubey/cybersecurity_main/README.md): Project overview and operational guide.
