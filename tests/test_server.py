import json
import threading
import unittest
from http.client import HTTPConnection
from pathlib import Path
from unittest.mock import patch

from src.application.server import Handler, create_server


def valid_input():
    return {
        "horizon": 3,
        "contacts": 2,
        "gap": 1,
        "templates": [
            {"id": "E2", "channel": "Email", "text": "Follow up"},
            {"id": "E1", "channel": "Email", "text": "Hello"},
            {"id": "C1", "channel": "Call", "text": "Call back"},
        ],
    }


class ServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        access_log = patch.object(Handler, "log_message")
        access_log.start()
        cls.addClassCleanup(access_log.stop)
        server = create_server(port=0)
        cls.addClassCleanup(server.server_close)
        cls.address = server.server_address
        worker = threading.Thread(target=server.serve_forever, args=(0.02,))
        worker.start()
        cls.addClassCleanup(worker.join)
        cls.addClassCleanup(server.shutdown)

    def request(self, method, path, body=b"", lengths=None):
        conn = HTTPConnection(*self.address, timeout=5)
        try:
            conn.putrequest(method, path)
            if method == "POST":
                conn.putheader("Content-Type", "application/json")
                if lengths is None:
                    lengths = [str(len(body))]
                for value in lengths:
                    conn.putheader("Content-Length", value)
            conn.endheaders(body)
            response = conn.getresponse()
            return response.status, response.headers, response.read()
        finally:
            conn.close()

    def api(self, status, method, path, body=b"", lengths=None):
        code, headers, raw = self.request(method, path, body, lengths)
        self.assertEqual(code, status, raw[:160])
        self.assertEqual(headers.get_content_type(), "application/json")
        self.assertEqual(headers["Cache-Control"], "no-store")
        self.assertEqual(int(headers["Content-Length"]), len(raw))
        result = json.loads(raw)
        if status >= 400:
            self.assertFalse(result["ok"])
            self.assertGreater(len(result["errors"]), 0)
            for error in result["errors"]:
                self.assertIsInstance(error, str)
        return result

    def test_health(self):
        for path in ("/api/health", "/api/health?probe=1"):
            self.assertEqual(
                self.api(200, "GET", path),
                {"ok": True, "service": "reachflow", "status": "ready"},
            )

    def test_generate(self):
        for path in ("/api/generate", "/api/generate?demo=1"):
            data = self.api(200, "POST", path, json.dumps(valid_input()).encode())
            self.assertTrue(data["ok"])
            self.assertEqual((data["horizon"], data["contacts"], data["gap"]), (3, 2, 1))
            self.assertEqual([t["id"] for t in data["templates"]], ["C1", "E1", "E2"])
            self.assertEqual(data["pattern_count"], 3)
            self.assertEqual(data["factors"], [2, 1])
            self.assertEqual(data["assignments_per_pattern"], 2)
            self.assertEqual(data["total"], 6)
            self.assertEqual(data["unrestricted"], 64)
            self.assertEqual(data["displayed_count"], 6)
            self.assertTrue(data["all_displayed"])
            self.assertEqual(len(data["preview"]), 6)
            self.assertEqual(
                data["preview"][0], {"days": ["E1", "C1", "W"], "dates": [1, 2]}
            )

    def test_api_head_does_not_cache(self):
        code, headers, body = self.request("HEAD", "/api/missing")
        self.assertEqual(code, 404)
        self.assertEqual(headers["Cache-Control"], "no-store")
        self.assertEqual(body, b"")

    def test_invalid_input(self):
        result = self.api(400, "POST", "/api/generate", b'{"horizon":true}')
        for key in ("horizon", "contacts", "gap", "templates"):
            self.assertIn(key, " ".join(result["errors"]))

    def test_malformed_json(self):
        for body in (b"", b"{", b"\xff", b'{"gap":NaN}'):
            with self.subTest(body=body):
                result = self.api(400, "POST", "/api/generate", body)
                self.assertIn("JSON", result["errors"][0])

    def test_non_object_json(self):
        for body in (b"null", b"false", b"[]", b"42", b'"hello"'):
            with self.subTest(body=body):
                result = self.api(400, "POST", "/api/generate", body)
                self.assertIn("object", result["errors"][0])

    def test_invalid_content_length(self):
        for lengths in ([], ["-1"], ["+1"], ["oops"], ["2", "2"]):
            with self.subTest(lengths=lengths):
                result = self.api(400, "POST", "/api/generate", lengths=lengths)
                self.assertIn("Content-Length", result["errors"][0])

    def test_body_limit(self):
        body = json.dumps(valid_input()).encode().ljust(65536)
        self.assertEqual(self.api(200, "POST", "/api/generate", body)["total"], 6)
        for size in ("65537", "9" * 5000):
            result = self.api(413, "POST", "/api/generate", lengths=[size])
            self.assertIn("65536", result["errors"][0])

    def test_unknown_route(self):
        for method in ("GET", "POST"):
            for path in ("/api/", "/api/missing?test=1"):
                self.api(404, method, path)
        self.api(404, "GET", "/api/generate")
        self.api(404, "POST", "/api/health")

    def test_static_frontend(self):
        root = Path(__file__).resolve().parents[1] / "src" / "ui"
        for path, file in (
            ("/planner/", "index.html"),
            ("/app.js", "app.js"),
            ("/styles.css", "styles.css"),
        ):
            with self.subTest(path=path):
                code, headers, body = self.request("GET", path)
                self.assertEqual(code, 200)
                self.assertGreater(len(body), 0)
                self.assertEqual(body, (root / file).read_bytes())

        code, headers, body = self.request("GET", "/")
        self.assertEqual(code, 302)
        self.assertEqual(headers["Location"], "/landing/")
        self.assertEqual(body, b"")

        code, headers, body = self.request("GET", "/landing/")
        self.assertEqual(code, 200)
        self.assertIn(b"Open the planner", body)
