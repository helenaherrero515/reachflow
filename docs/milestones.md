# ReachFlow milestone plan

Use the issue-title convention below so GitHub work is easy to group, filter, and review. The prefix `F` means a functional project task; the milestone number identifies the delivery phase; the final number is the task sequence.

Example: `[F-M2-03] Implement POST /api/generate`.

## Milestones

### M0 - Project foundation

Goal: agree on the working baseline and keep the project aligned with the supplied guide.

- `[F-M0-01] Confirm ReachFlow scope, DS2 concepts, and non-features`
- `[F-M0-02] Confirm local Python and browser baseline with the team`
- `[F-M0-03] Review backend/frontend functional requirements`

### M1 - Mathematical core

Goal: implement and explain the two selected DS2 mechanisms without UI or network concerns.

- `[F-M1-01] Implement recursive feasible-date pattern counting`
- `[F-M1-02] Implement Fundamental Counting Principle assignment factors`
- `[F-M1-03] Implement deterministic bounded schedule preview`
- `[F-M1-04] Validate zero, boundary, spacing, and missing-channel cases`

### M2 - Backend service

Goal: expose the mathematical core through a local, validated HTTP boundary.

- `[F-M2-01] Add GET /api/health readiness endpoint`
- `[F-M2-02] Add backend request validation and error responses`
- `[F-M2-03] Implement POST /api/generate contract`
- `[F-M2-04] Serve the frontend from the local backend process`

### M3 - Frontend UI

Goal: provide the simple functional UI required by the guide.

- `[F-M3-01] Build title, problem description, and input section`
- `[F-M3-02] Add template editor and execute action`
- `[F-M3-03] Display exact results, preview, and mathematical explanation`
- `[F-M3-04] Handle validation, empty plans, zero totals, and unavailable backend`
- `[F-M3-05] Check keyboard flow and labeled controls`

### M4 - Verification

Goal: prove that output comes from the algorithms and not predetermined answers.

- `[F-M4-01] Add five required test cases`
- `[F-M4-02] Add ReachFlow worked-example assertions`
- `[F-M4-03] Add 100-preview-cap and large-result assertions`
- `[F-M4-04] Run local backend/UI smoke test with actual inputs`
- `[F-M4-05] Record actual outputs and Pass/Fail status`

### M5 - Documentation and demonstration

Goal: assemble the 15-section submission evidence required by the professor.

- `[F-M5-01] Complete documentation Sections 1-10 against implementation`
- `[F-M5-02] Add system design and UI screenshots`
- `[F-M5-03] Add source excerpts, test results, impact analysis, and conclusion`
- `[F-M5-04] Prepare actual-input demonstration checklist`
- `[F-M5-05] Review every group member's understanding and presentation role`

## Current baseline mapping

The current local change covers the first implementation pass of M1, M2, and M3, plus initial tests for M4. It does not mean those milestones are accepted or complete: actual execution evidence, team review, screenshots, final documentation, and presentation remain outstanding.
