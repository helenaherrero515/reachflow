# Schedule counts and local HTTP contract

ReachFlow counts schedules for one horizon of at most seven days. Each day
contains a template ID or `W` for a wait. The count covers every feasible
schedule even when the preview shows only the first 100.

## Counting dates

Issue #4 (F-M1-01). Let D(h, k, g) count ways to choose k contact dates in
h days. Adjacent contact dates must differ by at least g. A gap of one
allows consecutive contacts. A gap of two requires a wait between them.

```text
D(h, 0, g) = 1
D(h, k, g) = 0                              if k > 0 and h < 1 + (k - 1)g
D(h, k, g) = D(h - 1, k, g) + D(h - g, k - 1, g)    otherwise
```

There is exactly one empty choice. For positive k, the earliest possible
last date is day 1 + (k - 1)g. If that day fits, partition the patterns
by the first day. A wait leaves h - 1 days. A contact leaves k - 1 contacts
and the next allowable day is 1 + g. The cases are disjoint and exhaustive.
The empty case comes first because no gap is needed after the last contact.
Both recursive calls reduce h. The bound of seven days keeps the tree small.

## Worked example

Issue #5 (F-M1-02). Alternate Email and Call by contact number, starting
with Email. Waits do not advance the contact number. A template may recur.
If the two channels have E and C templates, the factors are the first k
entries of E, C, E, C, ... . By the Fundamental Counting Principle, the
product P counts the independent choices for each date pattern. The exact
total is N = D × P. An empty product is one. A required channel with no
templates makes P zero, not an input error.

For h = 3, k = 2, g = 1 and two emails plus one call:

```text
D(3, 2, 1) = D(2, 2, 1) + D(2, 1, 1) = 1 + 2 = 3
Dates      = (1, 2), (1, 3), (2, 3)
Factors    = [2, 1]
P          = 2 × 1 = 2
N          = 3 × 2 = 6
Unrestricted = (1 wait + 3 templates)^3 = 64
```

With g = 2, only (1, 3) remains. With g = 3, no pair fits. The unrestricted
comparison always counts every independent daily choice, without the date
or channel rules.

## Preview order and limit

Issue #6 (F-M1-03). `build_schedule_preview` accepts two lists of template
IDs, one per channel. It visits one-based date tuples in lexicographic
order, skips invalid gaps, then visits assignments in lexicographic ID
order within each date tuple. IDs compare as case-sensitive strings, not
numbers. The last choice varies fastest. Each row contains `days` of length
h and `dates` of length k. The day at index d - 1 corresponds to date d.

The helper stops at the integer limit or 100 rows, whichever comes first.
A nonpositive limit yields no rows. The API always uses 100. Seven contacts
in seven days at gap one, with two templates per channel, give one date
pattern and 2^7 = 128 schedules. The response shows 100 and reports
`all_displayed: false`. No schedules means an empty preview and
`all_displayed: true`. With zero contacts, the sole row contains h waits
and no dates. For h = 0 both arrays are empty.

## HTTP routes

Issue #8 (F-M2-01). `GET /api/health` returns HTTP 200 and the object below.
Readiness means the process can answer HTTP requests. It does not certify
that the browser has rendered the page.

```json
{"ok": true, "service": "reachflow", "status": "ready"}
```

Issue #9 (F-M2-02). Both API routes ignore query strings. API responses
use `Cache-Control: no-store`. GET and POST errors use JSON, for example
`{"ok": false, "errors": ["gap must be an integer from 1 to 7."]}`.

| Status | Condition |
| --- | --- |
| 400 | Missing, duplicate, negative, or nondecimal Content-Length, or a body shorter than declared. |
| 400 | Invalid UTF-8 or JSON, a non-object payload, or invalid field values. |
| 404 | Unknown API route or a GET or POST on the wrong API route. |
| 413 | Declared body size exceeds 65,536 bytes. The server checks before reading the body. |

Issue #10 (F-M2-03). Send a UTF-8 JSON object to `POST /api/generate`.
All four fields are required. Booleans, strings, and floats are not integers.

| Field | Contract |
| --- | --- |
| `horizon` | Integer from 0 to 7. |
| `contacts` | Integer from 0 to horizon. |
| `gap` | Integer from 1 to 7. |
| `templates` | List of zero to four objects. Each has a nonblank string `id`, a `channel` of `Email` or `Call`, and nonblank string `text`. IDs must be unique after trimming and cannot equal `W`. |

Example request:

```json
{
  "horizon": 3, "contacts": 2, "gap": 1,
  "templates": [
    {"id": "E2", "channel": "Email", "text": "Follow up"},
    {"id": "E1", "channel": "Email", "text": "Hello"},
    {"id": "C1", "channel": "Call", "text": "Call back"}
  ]
}
```

HTTP 200 response. The server returns the three template fields sorted by
trimmed ID. A valid request can have a total of zero.

```json
{
  "ok": true, "horizon": 3, "contacts": 2, "gap": 1,
  "templates": [
    {"id": "C1", "channel": "Call", "text": "Call back"},
    {"id": "E1", "channel": "Email", "text": "Hello"},
    {"id": "E2", "channel": "Email", "text": "Follow up"}
  ],
  "pattern_count": 3, "factors": [2, 1], "assignments_per_pattern": 2,
  "total": 6, "unrestricted": 64,
  "preview": [
    {"days": ["E1", "C1", "W"], "dates": [1, 2]},
    {"days": ["E2", "C1", "W"], "dates": [1, 2]},
    {"days": ["E1", "W", "C1"], "dates": [1, 3]},
    {"days": ["E2", "W", "C1"], "dates": [1, 3]},
    {"days": ["W", "E1", "C1"], "dates": [2, 3]},
    {"days": ["W", "E2", "C1"], "dates": [2, 3]}
  ],
  "displayed_count": 6, "all_displayed": true
}
```

## One local process

Issue #11 (F-M2-04). Run `python -m src.application.server` or
`python src/application/server.py` from the repository root. Both serve
`src/ui/index.html` at `/`, plus `/app.js` and `/styles.css`. The default
address is `http://127.0.0.1:3000/`. Flags `--host` and `--port` override
`REACHFLOW_HOST` and `REACHFLOW_PORT`. Port 0 asks the operating system for
a free port. The server prints its bound address. Tests call
`create_server(port=0)` so a running demo does not block the suite.

## Requirements crosswalk

The table below maps the eight M0–M2 backend-math deliverables to `docs/prd.md`
(`F-001`–`F-006`, `BR-001`–`BR-011`, `INV-001`–`INV-006`) and
`docs/functional-requirements.md` (`BR-01`–`BR-07`).

| Issue | Requirements | Evidence from `python -m unittest discover -s tests -v` |
| --- | --- | --- |
| #2 F-M0-02 | `docs/milestones.md`, `BR-07` | [Stack decision, repeatable check, and open questions](stack-baseline.md). |
| #4 F-M1-01 | `F-003`, `BR-001`, `BR-002`, `BR-005`, `BR-03` | `test_date_counts_match_enumeration` covers all 252 allowed triples. |
| #5 F-M1-02 | `F-004`, `BR-003`, `BR-004`, `BR-006`, `BR-009`, `BR-03` | `test_worked_example`, `test_missing_required_channel`, and `test_empty_plan`. |
| #6 F-M1-03 | `F-005`, `BR-008`, `BR-010`, `BR-05`, `BR-06`, `INV-004` | `test_preview_cap` and `test_template_order_and_repeated_calls`. |
| #8 F-M2-01 | `BR-07` | `test_health` with and without a query string. |
| #9 F-M2-02 | `F-002`, `BR-007`, `BR-011`, `BR-02`, `INV-005`, `INV-006` | `ValidationTests`, `test_invalid_content_length`, `test_malformed_json`, `test_non_object_json`, `test_unknown_route`, and `test_body_limit`. |
| #10 F-M2-03 | `F-001`, `F-006`, `BR-01`, `BR-04` | `test_generate` checks the worked example over HTTP. |
| #11 F-M2-04 | `BR-07`, `INV-001`, `INV-003` | `test_static_frontend` compares the three HTTP bodies to files in `src/ui/`. |

Scope and invariant boundaries:

- `INV-001` / `INV-003`: Local-only computation; no outbound messaging, external services, or persisted recipient records.
- `INV-002`: No claim of commercial or sales effectiveness.
- `INV-004`: Exact `total` is always computed independently of the 100-row preview limit (`displayed_count` and `all_displayed`).
- `INV-005`: Duplicate trimmed template IDs and reserved ID `W` are always rejected.
- `INV-006`: Invalid or malformed requests return HTTP 400/404/413 with `ok: false` and specific error messages, never a completed result.

This scope covers M0–M2 backend and mathematical deliverables only. It does not claim completion of M3, M4, M5, or instructor approval.
