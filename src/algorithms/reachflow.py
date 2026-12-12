"""Count schedules without enumerating them. Build only the requested preview."""

from itertools import combinations, pairwise, product
from math import prod
from operator import index

WAIT = "W"
PREVIEW_LIMIT = 100


def _is_int(value):
    return isinstance(value, int) and not isinstance(value, bool)


def validate_input(data):
    """Return field-specific errors. An infeasible schedule is still valid input."""
    if not isinstance(data, dict):
        return ["The request must be a JSON object."]

    errors = []
    horizon = data.get("horizon")
    contacts = data.get("contacts")
    gap = data.get("gap")
    if not _is_int(horizon) or not 0 <= horizon <= 7:
        errors.append("horizon must be an integer from 0 to 7.")
    if not _is_int(contacts) or contacts < 0 or (_is_int(horizon) and contacts > horizon):
        errors.append("contacts must be an integer from 0 to horizon.")
    if not _is_int(gap) or not 1 <= gap <= 7:
        errors.append("gap must be an integer from 1 to 7.")

    templates = data.get("templates")
    if not isinstance(templates, list) or len(templates) > 4:
        errors.append("templates must be a list of at most four objects.")
        return errors

    seen = set()
    for i, template in enumerate(templates):
        field = f"templates[{i}]"
        if not isinstance(template, dict):
            errors.append(f"{field} must be an object.")
            continue
        key = template.get("id")
        key = key.strip() if isinstance(key, str) else ""
        if not key:
            errors.append(f"{field}.id must be a nonempty string.")
        elif key == WAIT:
            errors.append(f"{field}.id cannot be W, which means wait.")
        elif key in seen:
            errors.append(f"{field}.id must be unique.")
        else:
            seen.add(key)
        if template.get("channel") not in ("Email", "Call"):
            errors.append(f"{field}.channel must be Email or Call.")
        text = template.get("text")
        if not isinstance(text, str) or not text.strip():
            errors.append(f"{field}.text must be a nonempty string.")
    return errors


def count_feasible_date_patterns(horizon, contacts, gap):
    """Count date choices by skipping day one or using it and advancing by gap."""
    if contacts == 0:
        return 1
    if horizon < 1 + (contacts - 1) * gap:
        return 0
    return count_feasible_date_patterns(
        horizon - 1, contacts, gap
    ) + count_feasible_date_patterns(horizon - gap, contacts - 1, gap)


def compute_assignment_factors(contacts, email_count, call_count):
    """Return the number of reusable template choices at each contact."""
    return [(email_count, call_count)[i % 2] for i in range(contacts)]


def build_schedule_preview(horizon, contacts, gap, emails, calls, limit=PREVIEW_LIMIT):
    """List schedules by one-based date tuple, then by template ID tuple."""
    limit = min(index(limit), PREVIEW_LIMIT)
    if limit <= 0:
        return []
    channels = (sorted(emails), sorted(calls))
    choices = [channels[i % 2] for i in range(contacts)]
    preview = []
    for dates in combinations(range(1, horizon + 1), contacts):
        if any(b - a < gap for a, b in pairwise(dates)):
            continue
        for assignment in product(*choices):
            days = [WAIT] * horizon
            for date, key in zip(dates, assignment, strict=True):
                days[date - 1] = key
            preview.append({"days": days, "dates": list(dates)})
            if len(preview) == limit:
                return preview
    return preview


def generate(data):
    """Validate the request and return exact counts and a bounded schedule preview."""
    errors = validate_input(data)
    if errors:
        return {"ok": False, "errors": errors}

    horizon, contacts, gap = data["horizon"], data["contacts"], data["gap"]
    templates = sorted(
        (
            {"id": t["id"].strip(), "channel": t["channel"], "text": t["text"]}
            for t in data["templates"]
        ),
        key=lambda t: t["id"],
    )
    emails = [t["id"] for t in templates if t["channel"] == "Email"]
    calls = [t["id"] for t in templates if t["channel"] == "Call"]
    count = count_feasible_date_patterns(horizon, contacts, gap)
    factors = compute_assignment_factors(contacts, len(emails), len(calls))
    assignments = prod(factors)
    total = count * assignments
    preview = build_schedule_preview(horizon, contacts, gap, emails, calls)
    return {
        "ok": True,
        "horizon": horizon,
        "contacts": contacts,
        "gap": gap,
        "templates": templates,
        "pattern_count": count,
        "factors": factors,
        "assignments_per_pattern": assignments,
        "total": total,
        "unrestricted": (len(templates) + 1) ** horizon,
        "preview": preview,
        "displayed_count": len(preview),
        "all_displayed": len(preview) == total,
    }
