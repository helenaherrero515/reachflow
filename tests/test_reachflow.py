import json
import unittest
from urllib.request import Request, urlopen

from src.algorithms.reachflow import generate


TEMPLATES = [
    {"id": "E1", "channel": "Email", "text": "A short helpful note"},
    {"id": "E2", "channel": "Email", "text": "A useful follow-up"},
    {"id": "C1", "channel": "Call", "text": "A planned call"},
]


class ReachFlowTests(unittest.TestCase):
    def test_worked_example(self):
        result = generate({"horizon": 3, "contacts": 2, "gap": 1, "templates": TEMPLATES})
        self.assertEqual(result["total"], 6)
        self.assertEqual(result["pattern_count"], 3)
        self.assertEqual(result["factors"], [2, 1])
        self.assertEqual(result["unrestricted"], 64)

    def test_changed_gap(self):
        self.assertEqual(generate({"horizon": 3, "contacts": 2, "gap": 2, "templates": TEMPLATES})["total"], 2)

    def test_empty_plan(self):
        result = generate({"horizon": 0, "contacts": 0, "gap": 1, "templates": []})
        self.assertEqual(result["total"], 1)
        self.assertEqual(result["preview"][0]["days"], [])

    def test_preview_cap(self):
        templates = [
            {"id": "E1", "channel": "Email", "text": "one"}, {"id": "E2", "channel": "Email", "text": "two"},
            {"id": "C1", "channel": "Call", "text": "one"}, {"id": "C2", "channel": "Call", "text": "two"},
        ]
        result = generate({"horizon": 7, "contacts": 7, "gap": 1, "templates": templates})
        self.assertEqual(result["total"], 128)
        self.assertEqual(result["displayed_count"], 100)
        self.assertFalse(result["all_displayed"])

    def test_invalid_reserved_id(self):
        result = generate({"horizon": 2, "contacts": 1, "gap": 1, "templates": [{"id": "W", "channel": "Email", "text": "bad"}]})
        self.assertFalse(result["ok"])
        self.assertTrue(any("reserved" in error for error in result["errors"]))


if __name__ == "__main__":
    unittest.main()
