"""Local ReachFlow backend and static-file server."""

import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
UI_ROOT = ROOT / "src" / "ui"
sys.path.insert(0, str(ROOT))
from src.algorithms.reachflow import generate  # noqa: E402


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(UI_ROOT), **kwargs)

    def _json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/api/health":
            self._json(200, {"ok": True, "service": "reachflow", "status": "ready"})
            return
        super().do_GET()

    def do_POST(self):
        if self.path != "/api/generate":
            self._json(404, {"ok": False, "errors": ["Endpoint not found."]})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            payload = json.loads(self.rfile.read(length))
            if not isinstance(payload, dict):
                raise ValueError("Request body must be a JSON object.")
        except (ValueError, json.JSONDecodeError):
            self._json(400, {"ok": False, "errors": ["Request body must be valid JSON."]})
            return
        result = generate(payload)
        self._json(200 if result["ok"] else 400, result)


if __name__ == "__main__":
    port = 3000
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"ReachFlow running at http://127.0.0.1:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping ReachFlow.")
    finally:
        server.server_close()
