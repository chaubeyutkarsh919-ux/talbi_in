"""
Main Application Entrypoint (FastAPI Target Website)
===================================================
Target web application running on port 8000, protected by the CyberRNA security layer.

Run with:
    uvicorn main:app --port 8000
or:
    python3 main.py
"""

from typing import List, Optional

from fastapi import FastAPI, HTTPException, status
from fastapi.responses import HTMLResponse, JSONResponse
from pydantic import BaseModel
import uvicorn

app = FastAPI(
    title="Protected Web Application",
    description="Existing web application running locally on port 8000, protected by CyberRNA reverse proxy.",
    version="1.0.0",
)


class LoginRequest(BaseModel):
    username: str
    password: str


class Item(BaseModel):
    id: int
    name: str
    description: Optional[str] = None


# Sample in-memory catalog
ITEMS = [
    {"id": 1, "name": "Item Alpha", "description": "High-value digital asset"},
    {"id": 2, "name": "Item Beta", "description": "Standard service catalog item"},
    {"id": 3, "name": "Item Gamma", "description": "Analytics telemetry point"},
]


@app.get("/", response_class=HTMLResponse)
def index():
    return """<!DOCTYPE html>
<html>
<head>
    <title>Protected Web Application</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 2rem; max-width: 800px; margin: auto; line-height: 1.5; }
        .card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 1.5rem; margin-top: 1rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .badge { background: #10b981; color: white; padding: 0.25rem 0.5rem; border-radius: 4px; font-size: 0.85rem; font-weight: bold; }
        code { background: #f1f5f9; padding: 0.2rem 0.4rem; border-radius: 4px; }
    </style>
</head>
<body>
    <h1>Protected Web Application <span class="badge">ONLINE</span></h1>
    <p>This is your local Python FastAPI application running on <code>http://127.0.0.1:8000</code>.</p>
    <div class="card">
        <h3>Available Endpoints</h3>
        <ul>
            <li><code>GET /health</code> - Health probe</li>
            <li><code>GET /api/items</code> - List items (JSON)</li>
            <li><code>POST /admin/login</code> - Sensitive authentication route</li>
            <li><code>GET /docs</code> - Interactive Swagger API documentation</li>
        </ul>
    </div>
</body>
</html>"""


@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "target-website", "port": 8000}


@app.get("/api/items")
def get_items():
    return {"status": "ok", "count": len(ITEMS), "items": ITEMS}


@app.post("/admin/login")
def login(creds: LoginRequest):
    # Simulated auth endpoint (sensitive path monitored by CyberRNA)
    if creds.username == "admin" and creds.password == "supersecret":
        return {"status": "authenticated", "token": "cyberna_jwt_session_token_xyz"}
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid username or password")


if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)

