import unittest
from itertools import combinations, pairwise, permutations, product

from src.algorithms.reachflow import (
    build_schedule_preview,
    compute_assignment_factors,
    count_feasible_date_patterns,
    generate,
    validate_input,
)


def example():
    return {
        "horizon": 3,
        "contacts": 2,
        "gap": 1,
        "templates": [
            {"id": "E1", "channel": "Email", "text": "Hello"},
            {"id": "E2", "channel": "Email", "text": "Follow up"},
            {"id": "C1", "channel": "Call", "text": "Call back"},
        ],
    }


class CountingTests(unittest.TestCase):
    def test_date_boundaries(self):
        for args, expected in [
            ((0, 0, 1), 1),
            ((0, 1, 1), 0),
            ((3, 0, 7), 1),
            ((3, 1, 7), 3),
            ((7, 7, 1), 1),
            ((7, 4, 2), 1),
            ((7, 5, 2), 0),
            ((7, 2, 7), 0),
        ]:
            with self.subTest(args=args):
                self.assertEqual(count_feasible_date_patterns(*args), expected)

    def test_date_counts_match_enumeration(self):
        for horizon in range(8):
            for contacts in range(horizon + 1):
                for gap in range(1, 8):
                    with self.subTest(horizon=horizon, contacts=contacts, gap=gap):
                        expected = sum(
                            all(b - a >= gap for a, b in pairwise(days))
                            for days in combinations(range(horizon), contacts)
                        )
                        self.assertEqual(
                            count_feasible_date_patterns(horizon, contacts, gap),
                            expected,
                        )

    def test_factors_alternate_starting_with_email(self):
        self.assertEqual(compute_assignment_factors(0, 2, 1), [])
        self.assertEqual(compute_assignment_factors(1, 2, 0), [2])
        self.assertEqual(compute_assignment_factors(2, 2, 1), [2, 1])
        self.assertEqual(compute_assignment_factors(5, 3, 1), [3, 1, 3, 1, 3])

    def test_worked_example(self):
        result = generate(example())
        self.assertTrue(result["ok"])
        self.assertEqual(result["pattern_count"], 3)
        self.assertEqual(result["factors"], [2, 1])
        self.assertEqual(result["assignments_per_pattern"], 2)
        self.assertEqual(result["total"], 6)
        self.assertEqual(result["unrestricted"], 64)
        self.assertEqual(result["displayed_count"], 6)
        self.assertTrue(result["all_displayed"])
        self.assertEqual(
            result["preview"],
            [
                {"days": ["E1", "C1", "W"], "dates": [1, 2]},
                {"days": ["E2", "C1", "W"], "dates": [1, 2]},
                {"days": ["E1", "W", "C1"], "dates": [1, 3]},
                {"days": ["E2", "W", "C1"], "dates": [1, 3]},
                {"days": ["W", "E1", "C1"], "dates": [2, 3]},
                {"days": ["W", "E2", "C1"], "dates": [2, 3]},
            ],
        )

    def test_changed_gap(self):
        result = generate(dict(example(), gap=2))
        self.assertEqual(result["pattern_count"], 1)
        self.assertEqual(result["total"], 2)
        self.assertEqual([row["dates"] for row in result["preview"]], [[1, 3]] * 2)
        result = generate(dict(example(), gap=3))
        self.assertTrue(result["ok"])
        self.assertEqual(result["pattern_count"], 0)
        self.assertEqual(result["total"], 0)
        self.assertEqual(result["preview"], [])

    def test_empty_plan(self):
        for horizon in (0, 3):
            with self.subTest(horizon=horizon):
                result = generate(
                    dict(example(), horizon=horizon, contacts=0, templates=[])
                )
                self.assertTrue(result["ok"])
                self.assertEqual(result["factors"], [])
                for key in (
                    "pattern_count",
                    "assignments_per_pattern",
                    "total",
                    "unrestricted",
                ):
                    self.assertEqual(result[key], 1)
                self.assertEqual(
                    result["preview"], [{"days": ["W"] * horizon, "dates": []}]
                )
                self.assertEqual(result["displayed_count"], 1)
                self.assertTrue(result["all_displayed"])

    def test_missing_required_channel(self):
        templates = example()["templates"]
        for subset in ([], templates[:2], templates[2:]):
            with self.subTest(templates=subset):
                result = generate(dict(example(), templates=subset))
                self.assertTrue(result["ok"])
                self.assertEqual(result["pattern_count"], 3)
                self.assertEqual(result["assignments_per_pattern"], 0)
                self.assertEqual(result["total"], 0)
                self.assertEqual(result["preview"], [])
                self.assertEqual(result["displayed_count"], 0)
                self.assertTrue(result["all_displayed"])

    def test_preview_cap(self):
        data = dict(example(), horizon=7, contacts=7)
        data["templates"].append({"id": "C2", "channel": "Call", "text": "Check in"})
        result = generate(data)
        self.assertEqual(result["total"], 128)
        self.assertEqual(result["displayed_count"], 100)
        self.assertFalse(result["all_displayed"])
        self.assertEqual(len(result["preview"]), 100)
        self.assertEqual(len({tuple(r["days"]) for r in result["preview"]}), 100)
        self.assertEqual(
            build_schedule_preview(7, 7, 1, ["E2", "E1"], ["C2", "C1"], limit=200),
            result["preview"],
        )

    def test_preview_rejects_fractional_limit(self):
        with self.assertRaises(TypeError):
            build_schedule_preview(7, 7, 1, ["E1", "E2"], ["C1", "C2"], limit=0.5)

    def test_preview_prefix(self):
        self.assertEqual(build_schedule_preview(3, 2, 1, ["E1"], ["C1"], limit=0), [])
        self.assertEqual(
            build_schedule_preview(3, 2, 1, ["E2", "E1"], ["C1"], limit=1),
            [{"days": ["E1", "C1", "W"], "dates": [1, 2]}],
        )

    def test_template_order_and_repeated_calls(self):
        data = example()
        expected = generate(example())
        for order in permutations(data["templates"]):
            request = dict(data, templates=list(order))
            self.assertEqual(generate(request), expected)
            self.assertEqual(generate(request), expected)
            self.assertEqual(request["templates"], list(order))

    def test_preview_matches_all_valid_day_sequences(self):
        for gap in (1, 2, 3):
            data = dict(example(), horizon=5, contacts=3, gap=gap)
            valid = set()
            for days in product(("W", "E1", "E2", "C1"), repeat=5):
                dates = [i for i, value in enumerate(days) if value != "W"]
                if len(dates) != 3 or any(b - a < gap for a, b in pairwise(dates)):
                    continue
                if [days[d][0] for d in dates] == ["E", "C", "E"]:
                    valid.add(days)
            result = generate(data)
            self.assertEqual({tuple(r["days"]) for r in result["preview"]}, valid)
            self.assertEqual(result["total"], len(valid))
            self.assertEqual(result["displayed_count"], len(valid))


class ValidationTests(unittest.TestCase):
    def assert_invalid(self, data, field):
        errors = validate_input(data)
        self.assertTrue(errors)
        self.assertIn(field, " ".join(errors).lower())
        self.assertEqual(generate(data), {"ok": False, "errors": errors})

    def test_non_object(self):
        for data in (None, [], "text", True, 0):
            with self.subTest(data=data):
                self.assert_invalid(data, "object")

    def test_fields_required(self):
        for field in example():
            data = example()
            del data[field]
            self.assert_invalid(data, field)

    def test_bounds_and_integer_types(self):
        for key, invalid in (
            ("horizon", [-1, 8]),
            ("contacts", [-1, 4]),
            ("gap", [0, 8]),
        ):
            for value in invalid + [False, True, 1.0, "1", None, []]:
                with self.subTest(key=key, value=value):
                    self.assert_invalid({**example(), key: value}, key)

    def test_template_container(self):
        for value in (None, {}, "text", [None], ["text"], example()["templates"] * 2):
            with self.subTest(value=value):
                self.assert_invalid(dict(example(), templates=value), "template")

    def test_invalid_reserved_id(self):
        for value in ("W", " W ", " ", "", None, 42, [], " E2 "):
            data = example()
            data["templates"][0]["id"] = value
            self.assert_invalid(data, "id")

    def test_invalid_template_fields(self):
        for field, invalid in (
            ("channel", ("SMS", "email", [], None)),
            ("text", ("", " ", 1, None)),
        ):
            for value in invalid:
                data = example()
                data["templates"][0][field] = value
                self.assert_invalid(data, field)
        for field in ("id", "channel", "text"):
            data = example()
            del data["templates"][0][field]
            self.assert_invalid(data, field)

    def test_only_declared_template_fields_are_echoed(self):
        data = example()
        data["templates"][0]["notes"] = "not part of the schedule"
        self.assertEqual(generate(data), generate(example()))

    def test_id_trimmed_without_mutation(self):
        data = example()
        data["templates"][0]["id"] = " E1 "
        self.assertEqual(generate(data), generate(example()))
        self.assertEqual(data["templates"][0]["id"], " E1 ")
