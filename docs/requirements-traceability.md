# Requirements traceability

Maps each requirement in the official Student Project Guide to where it lives in this repository and to its current evidence.

Last reviewed: 2026-12-14, at `main` commit `e029c0a` (after backend PR #38 and UI PR #39).

Status terms:
- **Implemented**: the code or artifact exists and has automated evidence. The team still has to review it and be able to explain it.
- **Partial**: some evidence exists; the remaining work is listed.
- **Not started**: no artifact yet.

None of these statuses means the instructor has approved anything.

| Official guide requirement | Repository location | Status | Evidence | Open work |
| --- | --- | --- | --- | --- |
| Project documentation, 15 sections | `docs/documentation-outline.md`; final PDF under `docs/` | Partial | A review draft of Sections 1–10 is in `docs/references/`. Technical material for Sections 7–10 is in `docs/backend-math-spec.md`. | Sections 1–10 against the implementation (#28); Sections 11–15 (#32) |
| Complete source code | `src/algorithms/reachflow.py`, `src/application/server.py`, `src/ui/` | Implemented | PRs #38 and #39 | Each member can explain the code (#36) |
| Working application and run instructions | `README.md` ("Run locally"), `docs/stack-baseline.md` | Implemented | `GET /api/health` (`test_health`); the UI is served from the same process (`test_static_frontend`) | Confirm the classroom Python, browser and port 3000 (`docs/stack-baseline.md`) |
| At least two meaningful DS2 concepts | Recursion: `count_feasible_date_patterns`. Fundamental Counting Principle: `compute_assignment_factors` | Implemented | `test_date_counts_match_enumeration` (all 252 allowed inputs), `test_worked_example`, `test_factors_alternate_starting_with_email` | Instructor confirmation of the two-concept scope (PRD open question) |
| Simple functional UI | `src/ui/` | Implemented | `node tests/ui/ui_check.mjs`: 14/14 (`docs/ui-verification.md`) | Manual screen reader, cross-browser and phone checks |
| Actual user inputs and computed outputs | `demo/`, `screenshots/demonstration/`, `tests/cases/` | Partial | Automated runs drive real inputs through the real backend and UI | Smoke test with actual inputs (#24); record actual outputs and Pass/Fail (#26) |
| At least five test cases | `tests/cases/`, `tests/` | Partial | 30 automated algorithm and HTTP tests, plus 14 UI checks | The guide's five-case table of input, expected, actual and status (#18) |
| UI and execution screenshots | `screenshots/ui/`, `screenshots/demonstration/` | Partial | System design diagram and nine UI state screenshots in `screenshots/ui/` (#30), captured by `node tests/ui/ui_check.mjs --screenshots screenshots/ui` | Screenshots of the actual demonstration run (#24, #26) |
| Presentation and demonstration | `demo/README.md` | Not started | Checklist outline only | Demonstration checklist (#34); member readiness review (#36) |

## Product requirements coverage

| Source | IDs | Where verified |
| --- | --- | --- |
| `docs/prd.md` features | F-001 to F-006 | [backend-math-spec.md § Requirements crosswalk](backend-math-spec.md#requirements-crosswalk) (backend); [ui-verification.md](ui-verification.md) (UI) |
| `docs/prd.md` invariants | INV-001 to INV-006 | [scope-review.md](scope-review.md) |
| `docs/functional-requirements.md` backend | BR-01 to BR-07 | [backend-math-spec.md § Requirements crosswalk](backend-math-spec.md#requirements-crosswalk) |
| `docs/functional-requirements.md` frontend | FR-01 to FR-07 | [ui-verification.md](ui-verification.md) |
| Whole requirement set | — | [requirements-review.md](requirements-review.md) |

The project guide permits any language and tools. The current baseline is the Python standard library plus browser HTML, CSS and JavaScript (`docs/stack-baseline.md`). The team and instructor have not yet confirmed it.
