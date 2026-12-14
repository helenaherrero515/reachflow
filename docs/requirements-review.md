# Requirements review against the implementation

Issue #3 (`[F-M0-03]`). Deliverable: a review of the PRD and the functional requirements with the team.

Reviewed 2026-12-14 against `main` at `e029c0a`. The review checks each requirement in [prd.md](prd.md) and [functional-requirements.md](functional-requirements.md) against the code and its automated evidence. It also lists where the documents disagree with each other or with the code. **The team review itself is recorded in the table at the end.**

Evidence commands:

```sh
python -m unittest discover -s tests -v     # 30 algorithm and HTTP tests
node tests/ui/ui_check.mjs                  # 14 UI checks (docs/ui-verification.md)
```

## Summary

- Every PRD feature (F-001–F-006), business rule (BR-001–BR-011) and functional requirement (BR-01–BR-07, FR-01–FR-07) has code and automated evidence. The exceptions are the documentation and demonstration parts of F-006, which belong to M4 and M5.
- The acceptance checks in [functional-requirements.md](functional-requirements.md#acceptance-checks) are all met by named tests (see below).
- Five findings need a decision or a follow-up. None of them breaks a requirement.

## PRD features and acceptance criteria

| ID | Requirement (short) | Status | Evidence |
| --- | --- | --- | --- |
| F-001 | Accept H, k, g and up to 4 templates within bounds | Met | `test_generate`, `test_bounds_and_integer_types`; UI checks UI-02, UI-13 |
| F-002 | Reject invalid input and name the problem | Met | `test_invalid_input`, `test_invalid_template_fields`, `test_fields_required`; UI checks UI-08, UI-09 |
| F-003 | Count date patterns with the skip/select recurrence | Met | `test_date_counts_match_enumeration`, `test_date_boundaries` |
| F-004 | Multiply channel template choices and return the factor list | Met | `test_factors_alternate_starting_with_email`, `test_worked_example` |
| F-005 | At most 100 deterministic previews; k = 0 gives one all-wait plan | Met | `test_preview_cap`, `test_template_order_and_repeated_calls`, `test_empty_plan`; UI checks UI-04, UI-05 |
| F-006 | Show D, the factors, N, the unrestricted comparison and an explanation | Met in the UI | UI check UI-02. The submission evidence part (outputs, screenshots, source excerpts, impact) is open in #24, #26, #30 and #32 |

## PRD business rules

| ID | Rule (short) | Status | Evidence |
| --- | --- | --- | --- |
| BR-001 | One recipient, 0 ≤ H ≤ 7 | Met | `test_bounds_and_integer_types` |
| BR-002 | Exactly k contacts, at most one per day | Met | `test_preview_matches_all_valid_day_sequences` |
| BR-003 | The first contact is Email | Met | `test_factors_alternate_starting_with_email` |
| BR-004 | Channels alternate; waits do not reset the channel | Met | Factors depend on the contact number, not the day (`compute_assignment_factors`) |
| BR-005 | Contact dates differ by at least g | Met | `test_date_counts_match_enumeration`, `test_changed_gap` |
| BR-006 | Templates can be reused | Met | `test_worked_example` (E1 and E2 each appear in several schedules) |
| BR-007 | IDs are unique, nonempty and not `W` | Met | `test_invalid_reserved_id`, `test_invalid_template_fields`, `test_id_trimmed_without_mutation` |
| BR-008 | Schedules are distinct by their daily ID vectors | Met | `test_preview_matches_all_valid_day_sequences` |
| BR-009 | k = 0 gives exactly one all-wait plan, including H = 0 | Met | `test_empty_plan`, `test_date_boundaries` |
| BR-010 | The exact total is independent of the preview limit | Met | `test_preview_cap` |
| BR-011 | A failed run is never shown as a completed total | Met | `ValidationTests`, `test_malformed_json`; UI checks UI-08, UI-14. Cancelling a run is not a feature, so that part of the rule never comes up |

## Functional requirements

| ID | Status | Evidence |
| --- | --- | --- |
| BR-01 to BR-07 (backend) | Met | [backend-math-spec.md § Requirements crosswalk](backend-math-spec.md#requirements-crosswalk) |
| FR-01 to FR-07 (frontend) | Met (automated) | [ui-verification.md](ui-verification.md). The manual screen reader, cross-browser and phone checks for FR-07 are still to do |

Acceptance checks in `functional-requirements.md`:

| Check | Test |
| --- | --- |
| Six-schedule example | `test_worked_example`, `test_generate` |
| Changed gap | `test_changed_gap` |
| Empty plan | `test_empty_plan` |
| Missing required channel | `test_missing_required_channel` |
| Preview cap | `test_preview_cap` |
| Invalid IDs | `test_invalid_reserved_id`, `test_invalid_template_fields` |
| UI runs against the local backend | UI checks UI-02 to UI-14 |
| `GET /api/health` returns OK | `test_health` |

## Findings

| # | Finding | Effect | Proposed action | Owner |
| --- | --- | --- | --- | --- |
| R-1 | The recurrence has three notations: PRD `H, k, g`; spec `D(h, k, g)` (remaining days); README and UI `D(t, r)` (current day). The UI's result line also reuses `t` for the horizon. | Confusing for readers and in the presentation; the documentation sections need one form | Choose one notation (recommendation: the spec's `h, k, g`, which matches the code), then align the README, UI and Sections 7–10 | ROLE-02 decides, ROLE-01 and ROLE-03 apply |
| R-2 | `README.md` still says "No feature is currently implemented in this scaffold", and its file tree is missing the newer docs and tests | Understates the project and conflicts with the traceability doc | Updated in the same change as this review | ROLE-01 |
| R-3 | `docs/README.md` does not list the spec, stack baseline, UI verification or these reviews | Readers cannot find the evidence | Updated in the same change as this review | ROLE-01 |
| R-4 | `tests/cases/` is empty. The guide asks for at least five documented cases with input, expected, actual and status, and automated tests do not replace that table | Guide requirement not yet met | Build the table from the existing tests (#18) and record actual outputs (#26) | ROLE-04 |
| R-5 | The PRD's open questions are unanswered: instructor approval, the stack, role owners, the deadline and PDF format, the final evidence set, and proof versus explanation | Blocks final sign-off of M0 and the M5 documentation | Ask the instructor and the team; record the answers in the PRD | ROLE-01 |

## Team review

Each member confirms they have read the PRD and the functional requirements and agree with the findings above.

| Role | Member | Reviewed (Y/N) | Date | Comments |
| --- | --- | --- | --- | --- |
| ROLE-01 Product and documentation lead | | | | |
| ROLE-02 Mathematics and backend lead | | | | |
| ROLE-03 Frontend and UI lead | | | | |
| ROLE-04 QA and demonstration lead | | | | |
