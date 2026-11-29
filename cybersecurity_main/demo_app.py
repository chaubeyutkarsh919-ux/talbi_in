#!/usr/bin/env python3
"""
Sample Target Web Application (Demo Website on Port 8000)
=========================================================
A lightweight mock of your existing Python web application (FastAPI / Flask style).
Run this to test CyberRNA reverse proxy protection locally.
"""

import http.server
import json
import socketserver
import sys

PORT = 8000


class TargetAppHandler(http.server.BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        # Print access logs to show requests forwarded from CyberRNA
        sys.stderr.write(f"[TargetApp:8000] {self.command} {self.path} (from {self.client_address[0]})\n")

    def do_GET(self):
        if self.path == "/" or self.path == "/index.html":
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            html = """<!DOCTYPE html>
<html>
<head><title>My Protected Website</title></head>
<body style="font-family: sans-serif; padding: 2rem;">
  <h1>Welcome to the Protected Website</h1>
  <p>This application is running locally on port 8000, protected by CyberRNA on port 8080.</p>
  <ul>
    <li><a href="/api/items">GET /api/items</a></li>
    <li><a href="/health">GET /health</a></li>
  </ul>
</body>
</html>"""
            self.wfile.write(html.encode("utf-8"))

        elif self.path.startswith("/api/items"):
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            data = {"status": "ok", "items": [{"id": 1, "name": "Item Alpha"}, {"id": 2, "name": "Item Beta"}]}
            self.wfile.write(json.dumps(data).encode("utf-8"))

        elif self.path == "/health":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(b'{"status": "healthy", "service": "target-app"}\n')

        else:
            self.send_response(404)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(b'{"error": "Not Found"}\n')

    def do_POST(self):
        content_length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_length)

        if self.path == "/admin/login":
            self.send_response(401)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(b'{"error": "Invalid credentials"}\n')
        else:
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            resp = {"status": "received", "bytes": len(body)}
            self.wfile.write(json.dumps(resp).encode("utf-8"))


class ReusableHTTPServer(socketserver.TCPServer):
    allow_reuse_address = True


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else PORT
    print(f"[*] Starting Demo Web Application on http://127.0.0.1:{port}...")
    server = ReusableHTTPServer(("127.0.0.1", port), TargetAppHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[*] Stopping demo application.")
        server.server_close()


if __name__ == "__main__":
    main()

