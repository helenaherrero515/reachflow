"""Pure ReachFlow counting and preview logic."""

WAIT = "W"
PREVIEW_LIMIT = 100


def _is_int(value):
    return isinstance(value, int) and not isinstance(value, bool)


def validate_input(data):
    errors = []
    horizon = data.get("horizon")
    contacts = data.get("contacts")
    gap = data.get("gap")
    templates = data.get("templates")

    if not _is_int(horizon) or not 0 <= horizon <= 7:
        errors.append("Days must be an integer from 0 to 7.")
    if not _is_int(contacts) or not _is_int(horizon) or not 0 <= contacts <= horizon:
        errors.append("Contacts must be an integer from 0 to the number of days.")
    if not _is_int(gap) or not 1 <= gap <= 7:
        errors.append("Minimum gap must be an integer from 1 to 7.")
    if not isinstance(templates, list) or len(templates) > 4:
        errors.append("Add between 0 and 4 templates.")
        templates = templates if isinstance(templates, list) else []

    ids = set()
    for template in templates:
        if not isinstance(template, dict):
            errors.append("Each template must be an object.")
            continue
        identifier = template.get("id", "")
        identifier = identifier.strip() if isinstance(identifier, str) else ""
        if not identifier:
            errors.append("Every template needs a nonempty ID.")
        if identifier == WAIT:
            errors.append("W is reserved for a wait and cannot be a template ID.")
        if identifier in ids:
            errors.append(f'Template ID "{identifier}" is repeated.')
        ids.add(identifier)
        if template.get("channel") not in ("Email", "Call"):
            errors.append(f'Template "{identifier or "(unnamed)"}" needs an Email or Call channel.')
        if not isinstance(template.get("text"), str) or not template["text"].strip():
            errors.append(f'Template "{identifier or "(unnamed)"}" needs preview text.')
    return errors


def generate(data):
    errors = validate_input(data)
    if errors:
        return {"ok": False, "errors": errors}

    horizon = data["horizon"]
    contacts = data["contacts"]
    gap = data["gap"]
    templates = sorted(
        [{**template, "id": template["id"].strip(), "text": template["text"].strip()} for template in data["templates"]],
        key=lambda template: template["id"],
    )
    emails = [template for template in templates if template["channel"] == "Email"]
    calls = [template for template in templates if template["channel"] == "Call"]

    def count_dates(day, remaining):
        if remaining == 0:
            return 1
        if day > horizon or remaining > horizon - day + 1:
            return 0
        return count_dates(day + 1, remaining) + count_dates(day + gap, remaining - 1)

    pattern_count = count_dates(1, contacts)
    factors = []
    assignments = 1
    for position in range(1, contacts + 1):
        choices = len(emails) if position % 2 else len(calls)
        factors.append(choices)
        assignments *= choices

    unrestricted = 1
    for _ in range(horizon):
        unrestricted *= len(templates) + 1
    total = pattern_count * assignments

    preview = []
    plan = [WAIT] * horizon

    def assign(position, dates):
        if position == contacts:
            preview.append({"days": plan.copy(), "dates": dates.copy()})
            return
        choices = emails if position % 2 == 0 else calls
        for template in choices:
            if len(preview) >= PREVIEW_LIMIT:
                return
            plan[dates[position] - 1] = template["id"]
            assign(position + 1, dates)
            plan[dates[position] - 1] = WAIT

    def preview_dates(day, remaining, dates):
        if len(preview) >= PREVIEW_LIMIT:
            return
        if remaining == 0:
            assign(0, dates)
            return
        if day > horizon or remaining > horizon - day + 1:
            return
        preview_dates(day + 1, remaining, dates)
        dates.append(day)
        preview_dates(day + gap, remaining - 1, dates)
        dates.pop()

    if total > 0:
        preview_dates(1, contacts, [])
    return {
        "ok": True,
        "horizon": horizon,
        "contacts": contacts,
        "gap": gap,
        "templates": templates,
        "pattern_count": pattern_count,
        "factors": factors,
        "assignments_per_pattern": assignments,
        "total": total,
        "unrestricted": unrestricted,
        "preview": preview,
        "displayed_count": len(preview),
        "all_displayed": len(preview) == total,
    }
