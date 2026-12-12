# Role-based milestone task plan

This is a proposed division of work for the four-person team. The supplied ReachFlow draft lists the team roster but does not assign technical responsibilities, so no assignment below is final until the team agrees.

## Role definitions

| Role ID | Proposed role | Owns |
| --- | --- | --- |
| ROLE-01 | Product and documentation lead | PRD, scope, traceability, final 15-section documentation, decision log |
| ROLE-02 | Mathematics and backend lead | Recurrence, counting factors, validation, API, algorithm explanation |
| ROLE-03 | Frontend and UI lead | Input flow, results, explanation UI, accessibility, screenshots |
| ROLE-04 | QA and demonstration lead | Test cases, actual outputs, smoke checks, demo script, evidence inventory |

Role ownership is not a statement about the current team’s skills or availability.

## Milestone task ownership

### M0 - Project foundation

| Task | Primary | Supporting | Deliverable |
| --- | --- | --- | --- |
| `[F-M0-01]` Confirm scope, concepts, and non-features | ROLE-01 | All | Approved scope note and invariant review |
| `[F-M0-02]` Confirm local stack baseline | ROLE-02 | ROLE-03 | Stack decision recorded; undecided items resolved |
| `[F-M0-03]` Review requirements | ROLE-01 | ROLE-04 | PRD and functional requirements reviewed |

### M1 - Mathematical core

| Task | Primary | Supporting | Deliverable |
| --- | --- | --- | --- |
| `[F-M1-01]` Recursive feasible-date count | ROLE-02 | ROLE-04 | Algorithm, recurrence explanation, unit tests |
| `[F-M1-02]` Counting Principle factors | ROLE-02 | ROLE-01 | Factor calculation and worked example |
| `[F-M1-03]` Deterministic bounded preview | ROLE-02 | ROLE-03 | Preview contract and 100-row cap test |
| `[F-M1-04]` Edge-case validation | ROLE-04 | ROLE-02 | Boundary and invalid case matrix |

### M2 - Backend service

| Task | Primary | Supporting | Deliverable |
| --- | --- | --- | --- |
| `[F-M2-01]` Health endpoint | ROLE-02 | ROLE-04 | Repeatable readiness check |
| `[F-M2-02]` Request validation | ROLE-02 | ROLE-04 | Specific HTTP errors and tests |
| `[F-M2-03]` Generate endpoint | ROLE-02 | ROLE-03 | Documented JSON request/response contract |
| `[F-M2-04]` Serve local frontend | ROLE-02 | ROLE-03 | One-command local run path |

### M3 - Frontend UI

| Task | Primary | Supporting | Deliverable |
| --- | --- | --- | --- |
| `[F-M3-01]` Title, problem, and input section | ROLE-03 | ROLE-01 | UI matching guide minimums |
| `[F-M3-02]` Template editor and execute action | ROLE-03 | ROLE-02 | Actual form-to-backend flow |
| `[F-M3-03]` Result and explanation display | ROLE-03 | ROLE-02 | Factors, totals, vectors, formulas visible |
| `[F-M3-04]` Error and zero-state behavior | ROLE-03 | ROLE-04 | Validation, empty, zero, and unavailable states |
| `[F-M3-05]` Accessibility pass | ROLE-03 | ROLE-04 | Labeled controls and keyboard check |

### M4 - Verification

| Task | Primary | Supporting | Deliverable |
| --- | --- | --- | --- |
| `[F-M4-01]` Five required test cases | ROLE-04 | ROLE-02 | Input/expected/actual/status table |
| `[F-M4-02]` Worked-example assertions | ROLE-04 | ROLE-02 | Six-schedule evidence |
| `[F-M4-03]` Preview-cap assertions | ROLE-04 | ROLE-02 | 128 total, 100 displayed evidence |
| `[F-M4-04]` Actual-input smoke test | ROLE-04 | ROLE-03 | Reproducible local run transcript |
| `[F-M4-05]` Record outputs and status | ROLE-04 | ROLE-01 | Evidence inventory with dates and versions |

### M5 - Documentation and demonstration

| Task | Primary | Supporting | Deliverable |
| --- | --- | --- | --- |
| `[F-M5-01]` Complete Sections 1-10 | ROLE-01 | ROLE-02 | Source-aligned documentation |
| `[F-M5-02]` UI and system screenshots | ROLE-03 | ROLE-04 | Curated screenshots under `screenshots/` |
| `[F-M5-03]` Sections 11-15 evidence | ROLE-01 | All | Screenshots, source excerpts, tests, impact, conclusion |
| `[F-M5-04]` Demonstration checklist | ROLE-04 | ROLE-01 | Actual-input presentation flow |
| `[F-M5-05]` Member readiness review | All | ROLE-01 | Each member can explain code and mathematics |

## Handoff rule

A task is not complete because code exists. The primary owner must attach a reproducible check or artifact, identify the relevant PRD/FRD IDs, and call out any unresolved assumption. A task marked complete without evidence should be treated as in review.
