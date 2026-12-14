# Scope, concepts and non-features review

Issue #1 (`[F-M0-01]`). Deliverable: an approved scope note and an invariant review.

Reviewed 2026-12-14 against `main` at `e029c0a`. This review checks that the implemented system stays within the scope in [prd.md](prd.md). **Approval is not recorded until the team signs off in the table at the end.**

## Scope note

ReachFlow is a local, single-process planning tool for a Discrete Structures 2 project. For **one hypothetical recipient** over **0–7 numbered days**, it counts and previews every schedule that places **exactly k contacts** with a **minimum gap g** between them. Contacts alternate Email and Call, starting with Email, and use **up to four fixed templates**. It reports the exact total and shows at most 100 example schedules, with the working behind the numbers.

It produces draft schedules only. Nothing is sent, stored or connected to any outside service.

## DS2 concepts in scope

The project commits to two concepts from the guide's list and does not claim the other two (mathematical induction as a separate topic, and permutations and combinations).

| Concept | Where it is used | Implementation | Evidence |
| --- | --- | --- | --- |
| Recursive definitions (skip-or-use recurrence with base cases) | Counting feasible contact-date patterns D | `count_feasible_date_patterns` in `src/algorithms/reachflow.py`; derivation in [backend-math-spec.md](backend-math-spec.md#counting-dates) | `test_date_counts_match_enumeration` compares the recurrence with brute-force enumeration for all 252 allowed (h, k, g) inputs |
| Fundamental Counting Principle | Counting template assignments P for each date pattern, and N = D × P | `compute_assignment_factors` and `generate` | `test_worked_example` (N = 3 × 2 = 6), `test_missing_required_channel` (P = 0), `test_empty_plan` (empty product = 1) |

The recurrence's correctness is explained in the spec, where the cases are shown to be disjoint and exhaustive. Whether the instructor expects a formal proof is still an open question (see below).

## Non-features

Each non-goal in [prd.md](prd.md#non-goals) was checked against the code.

| Non-goal | Finding | How it was checked |
| --- | --- | --- |
| Sending email or placing calls | Holds | No mail, telephony or outbound HTTP code anywhere in `src/`. The only network call is the UI's same-origin `fetch("/api/generate")`. |
| Storing leads, recipients, accounts or contact data | Holds | No file writes, database, `localStorage`, `sessionStorage`, IndexedDB or cookies in `src/`. Requests are computed and discarded. |
| Real dates, weekdays, holidays, time zones or multiple recipients | Holds | Inputs are numbered days 1–h for one plan. No date or time library is used. |
| Reply detection, response branching, booking or "optimal" cadences | Holds | The output is a count and a list of every valid schedule. Nothing is ranked or recommended. |
| AI-generated message text | Holds | Template text is typed in by the user and shown back unchanged. No model is called. |
| Claims of demand, legality, consent, productivity or sales improvement | Holds | The UI, READMEs and tests make no claims about effectiveness. The UI says it only produces drafts. |
| Claiming instructor approval or completion before it is verified | Holds, with one exception | The docs keep proposals and evidence separate. The stale "Not implemented" wording in the traceability doc is fixed in the same change as this review. |

## Invariant review

| Invariant | Status | Enforcement and evidence |
| --- | --- | --- |
| INV-001: never send email, place calls or connect to a communication service | Holds | Code review above; the server binds to loopback by default (`docs/stack-baseline.md`) |
| INV-002: never claim increased replies or sales | Holds | Copy review of the UI, READMEs and docs; footer: "ReachFlow creates draft schedules only." |
| INV-003: never require or persist real recipient data | Holds | Nothing in the input asks for a recipient, and nothing is persisted (code review above) |
| INV-004: never replace the exact count with the number of preview rows | Holds | `test_preview_cap` (128 total, 100 shown); UI check UI-04 ("Showing 100 of 128") |
| INV-005: never accept duplicate IDs or the reserved `W` | Holds | `test_invalid_reserved_id`, `test_invalid_template_fields`; UI check UI-09 |
| INV-006: never present an invalid or failed run as a completed result | Holds | The server returns HTTP 400/404/413 with `ok: false`. The UI replaces any earlier result with an error or unavailable state (UI checks UI-08, UI-09, UI-14) |

No invariant changed during implementation, so no decision record is needed under the PRD's change rule.

## Decisions still open

These are recorded rather than resolved, as the issue's acceptance criteria allow.

1. **Instructor approval** of ReachFlow and the two-concept scope (PRD open question).
2. **Formal proof or explanation:** does the instructor expect a formal proof of the recurrence, or is the spec's disjoint-and-exhaustive argument enough?
3. **Notation:** the recurrence is written three ways. The PRD uses `H, k, g`. The spec uses `D(h, k, g) = D(h−1, k, g) + D(h−g, k−1, g)` (remaining days). The README and UI use `D(t, r) = D(t+1, r) + D(t+g, r−1)` (current day). The UI's result line also reuses `t` for the horizon. Pick one notation before writing documentation Sections 7–10 (#28). The recommendation is the spec's `h, k, g`, because it matches the code.

## Team sign-off

Each member confirms they have read this note, agree with the scope and can explain both concepts. Role ownership follows [role-task-plan.md](role-task-plan.md), and names are still to be assigned.

| Role | Member | Agrees with scope (Y/N) | Date | Notes |
| --- | --- | --- | --- | --- |
| ROLE-01 Product and documentation lead | | | | |
| ROLE-02 Mathematics and backend lead | | | | |
| ROLE-03 Frontend and UI lead | | | | |
| ROLE-04 QA and demonstration lead | | | | |
