# M3 frontend UI verification

Evidence for milestone M3 (`[F-M3-01]` to `[F-M3-05]`, issues #12–#16) against frontend requirements FR-01 to FR-07 in [functional-requirements.md](functional-requirements.md).

## How to reproduce

Requires Python 3.10+, Node 22+ (for its built-in `WebSocket`) and Chrome or Edge. Set `CHROME_PATH` if the browser is not installed in a standard location.

```sh
node tests/ui/ui_check.mjs                        # 14 checks, exit code 1 on any failure
node tests/ui/ui_check.mjs --screenshots <dir>    # also writes one PNG per UI state
```

The checks run at 1000 px wide. With `--screenshots` the window is 1280 px wide, so the images show the desktop layout. The curated set is in [`screenshots/ui/`](../screenshots/ui/README.md).

The script starts the real backend (`src/application/server.py` on port 3123), runs the real UI in headless Chrome and drives it through the Chrome DevTools Protocol. Every number it checks comes from `POST /api/generate`; the UI contains no hard-coded answers. For check UI-14 it stops the backend partway through the run. The checks follow the API contract in [backend-math-spec.md](backend-math-spec.md).

## Issue → requirement → check

| Issue | Task | Requirements | Checks |
| --- | --- | --- | --- |
| #12 | `[F-M3-01]` Title, problem description and input section | FR-01, FR-02 | UI-01, UI-11 |
| #13 | `[F-M3-02]` Template editor and execute action | FR-02, FR-03 | UI-02, UI-12, UI-13 |
| #14 | `[F-M3-03]` Exact results, preview and mathematical explanation | FR-05 | UI-02, UI-03, UI-04 |
| #15 | `[F-M3-04]` Validation, empty plans, zero totals and unavailable backend | FR-04, FR-06 | UI-05 to UI-09, UI-14 |
| #16 | `[F-M3-05]` Keyboard flow and labeled controls | FR-07 | UI-08, UI-10 to UI-13 |

## Recorded run

- Date: 2026-12-14
- Base: `main` at `e19eeae` (includes backend PR #38), plus branch `feat/m3-frontend-ui`
- Environment: Windows 11, Python 3.11.9, Node 24.13.0, Google Chrome 158.0.8127.108 (headless), viewport 1000×900

| Check | Requirement | Behaviour verified | Result |
| --- | --- | --- | --- |
| UI-01 | FR-01 | Title, problem description and local/draft-only scope are shown | Pass |
| UI-02 | FR-02 FR-03 FR-05 | Inputs t=3, r=2, g=1 with E1, E2, C1 give D=3, factors 2 and 1, P=2, N=6, six vectors, `N = D × P = 3 × 2 = 6` and an unrestricted count of (3+1)³ = 64 | Pass |
| UI-03 | FR-05 | Changing the gap to g=2 gives N=2 with vectors `E1 W C1` and `E2 W C1` | Pass |
| UI-04 | FR-05 | t=7, r=7, g=1 with four templates shows "Showing 100 of 128": exactly 100 rows, with the exact total of 128 | Pass |
| UI-05 | FR-06 | r=0 shows the **Empty plan** state: N=1 with one all-wait vector | Pass |
| UI-06 | FR-06 | g=3 shows the **Zero schedules** state, explaining that 4 days are needed but only 3 are available | Pass |
| UI-07 | FR-06 | With no Call template, **Zero schedules** names contact 2 as the position missing a Call template | Pass |
| UI-08 | FR-04 FR-07 | A blank day count and a gap of 9 list the backend errors under the field labels people see, set `aria-invalid` on exactly those two fields and move focus to the error summary | Pass |
| UI-09 | FR-04 FR-07 | A reserved `W`, a duplicate ID and blank preview text are each listed as "Template n …" and the matching template fields are marked `aria-invalid` | Pass |
| UI-10 | FR-07 | Every control has an accessible name, and the status is a `role="status"` polite live region | Pass |
| UI-11 | FR-07 | Tab order matches the visual order: New cadence and About ReachFlow in the sidebar, then days, contacts, gap, each template's ID, channel, text and remove button, then Add template and Generate schedules (the Execute action) | Pass |
| UI-12 | FR-03 FR-07 | Pressing Enter in a number field submits the form | Pass |
| UI-13 | FR-02 FR-07 | Template limit of 4 is enforced (the Add button is disabled). After adding a row, focus goes to the new row; after removing one, focus goes to a neighbour or back to Add | Pass |
| UI-14 | FR-06 | When the backend is stopped, the UI shows **Backend unavailable** with the command to start it | Pass |

Result: 14/14 passed.

## States the UI distinguishes (FR-06)

Each state has its own status text and badge. The state never depends on colour alone: each also has a written heading and an icon character (`!`, `0`, `i`).

| State | Trigger | Status text |
| --- | --- | --- |
| Complete | N ≥ 1 and every schedule is shown | `Complete: N schedules` |
| Partial preview | N > 100 | `Showing 100 of N` |
| Empty plan | r = 0 (a valid result with N = 1) | `Empty plan` |
| Zero schedules | N = 0 (a valid result, not an error) | `Zero schedules` |
| Input error | HTTP 400 with an `errors` array | `Input error: k problems` |
| Backend unavailable | Request failed, the response was not ReachFlow JSON, or the response was unexpected | `Backend unavailable` |

## Scope assumptions and known limits

- Blank number fields are sent as `null`, so the backend reports them instead of treating them as `0`.
- Backend errors name the request field (`gap must be …`, `templates[2].id must be unique.`). The UI rewrites them with the visible labels (`Minimum gap: must be …`, `Template 3 ID: must be unique.`) and marks that control. Any message in a format it doesn't recognise is still shown unchanged.
- Contrast was checked by calculation: every text and background pair used is at least 5.1:1, which meets WCAG AA.
- **Not yet verified:** a screen reader walkthrough (NVDA, Narrator or VoiceOver), browsers other than Chrome, and a check at phone width on a real device. These still need a manual pass by ROLE-04 before M3 is treated as accepted, as the handoff rule in [role-task-plan.md](role-task-plan.md) requires.
- The UI contains no features beyond FR-01 to FR-07. It does not send messages, store data or call external services.
