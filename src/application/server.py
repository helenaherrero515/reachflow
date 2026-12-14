"""Run the ReachFlow UI and API on a single local HTTP server."""

import argparse
import json
import os
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

if not __package__:
    sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from src.algorithms.reachflow import generate

UI_ROOT = Path(__file__).resolve().parents[1] / "ui"
MAX_BODY_BYTES = 64 * 1024


def _reject_constant(value):
    raise ValueError(f"{value} is not a JSON number")


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        path = getattr(self, "path", "").partition("?")[0]
        if path == "/api" or path.startswith("/api/"):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _json(self, status, data):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _error(self, status, message):
        self._json(status, {"ok": False, "errors": [message]})

    def do_GET(self):
        path = self.path.partition("?")[0]
        if path == "/api/health":
            self._json(200, {"ok": True, "service": "reachflow", "status": "ready"})
        elif path == "/api" or path.startswith("/api/"):
            self._error(404, "Unknown API route.")
        elif path == "/":
            self.path = "/landing/index.html"
            super().do_GET()
        elif path == "/landing/":
            self.send_response(302)
            self.send_header("Location", "/")
            self.end_headers()
        elif path == "/planner":
            self.send_response(302)
            self.send_header("Location", "/planner/")
            self.end_headers()
        elif path == "/planner/":
            self.path = "/index.html"
            super().do_GET()
        else:
            super().do_GET()

    def do_POST(self):
        if self.path.partition("?")[0] != "/api/generate":
            self._error(404, "Unknown API route.")
            return

        lengths = self.headers.get_all("Content-Length", [])
        if len(lengths) != 1 or not lengths[0].isascii() or not lengths[0].isdigit():
            self._error(400, "Expected one nonnegative Content-Length.")
            return
        digits = lengths[0].lstrip("0") or "0"
        if len(digits) > len(str(MAX_BODY_BYTES)) or int(digits) > MAX_BODY_BYTES:
            self._error(413, f"Request body cannot exceed {MAX_BODY_BYTES} bytes.")
            return
        length = int(digits)
        body = self.rfile.read(length)
        if len(body) != length:
            self._error(400, "Request body is shorter than Content-Length.")
            return
        try:
            data = json.loads(body.decode("utf-8"), parse_constant=_reject_constant)
        except (ValueError, RecursionError):
            self._error(400, "Expected valid UTF-8 JSON.")
            return

        result = generate(data)
        self._json(200 if result["ok"] else 400, result)


def create_server(host="127.0.0.1", port=3000):
    """Bind a server without starting its loop. Use port 0 for an available port."""
    return ThreadingHTTPServer((host, port), partial(Handler, directory=str(UI_ROOT)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default=os.environ.get("REACHFLOW_HOST", "127.0.0.1"))
    parser.add_argument(
        "--port", type=int, default=os.environ.get("REACHFLOW_PORT", "3000")
    )
    args = parser.parse_args()
    if not 0 <= args.port <= 65535:
        parser.error("--port must be between 0 and 65535")
    with create_server(args.host, args.port) as server:
        host, port = server.server_address
        print(f"ReachFlow: http://{host}:{port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
