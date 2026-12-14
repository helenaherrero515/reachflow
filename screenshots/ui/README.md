# System design and UI screenshots

Evidence for documentation Section 11 ("System Design and UI Screenshots"), task `[F-M5-02]` (#30). Every UI screenshot is the real planner running against the real backend, captured by the headless UI check. Nothing is mocked or edited.

## Reproduce

```sh
node tests/ui/ui_check.mjs --screenshots screenshots/ui
```

The check starts its own backend on port 3123, drives the UI in headless Chrome or Edge and writes one full-page PNG per state at 1280 px wide, the planner's desktop layout. The run that produced these files passed 14/14 checks. The PNGs were then reduced to a 256-colour palette to keep the repository small.

The system design diagram is hand-drawn SVG. `00-system-design.png` is the same diagram rendered at 1.5×, for documents that cannot embed SVG. Every file, route and function it names exists in the repository. Update the diagram if one of them changes.

## Index

The default templates (`T3` in the check) are E1 and E2 (Email) and C1 (Call). `T4` adds C2 (Call).

| File | State | Inputs (days / contacts / gap, templates) | What it shows | Check | Requirements |
| --- | --- | --- | --- | --- | --- |
| `00-system-design.svg`, `.png` | System design | — | Browser pages, the local server's routes and the four steps of `generate()` | — | [backend-math-spec.md](../../docs/backend-math-spec.md), [stack-baseline.md](../../docs/stack-baseline.md) |
| `01-initial.png` | Not run | 3 / 2 / 1, T3 | Title, problem statement, scope boundary, inputs and the three-step quick start | UI-01 | FR-01, FR-02 |
| `02-worked-example.png` | Complete | 3 / 2 / 1, T3 | N = D × P = 3 × 2 = 6 and all six schedules, day by day | UI-02 | FR-02, FR-03, FR-05 |
| `03-preview-cap.png` | Partial | 7 / 7 / 1, T4 | Showing 100 of 128: the preview is capped and the total stays exact | UI-04 | FR-05 |
| `04-empty-plan.png` | Empty plan | 3 / 0 / 1, T3 | Zero contacts is a valid plan: one schedule, all waits | UI-05 | FR-06 |
| `05-zero-spacing.png` | Zero schedules | 3 / 2 / 3, T3 | No date pattern fits: 2 contacts with a gap of 3 need at least 4 days | UI-06 | FR-06 |
| `06-zero-missing-channel.png` | Zero schedules | 3 / 2 / 1, E1 and E2 only | No Call template, so contact 2 has no choice: P = 2 × 0 | UI-07 | FR-06 |
| `07-validation-error.png` | Input error | blank / 2 / 9, T3 | Both number errors listed under the labels people see; the two fields outlined | UI-08 | FR-04, FR-07 |
| `07b-template-errors.png` | Input error | 3 / 2 / 1, W, E1, E1 (blank text) | Reserved W, duplicate ID and blank text, each named per template and outlined | UI-09 | FR-04, FR-07 |
| `08-backend-unavailable.png` | Backend unavailable | 3 / 2 / 1, T3 | The server was stopped: a distinct state with the command to start it | UI-14 | FR-06 |

The Generate button in each result screenshot is in its short "done" phase (for example "6 schedules" or "Check inputs"). It returns to "Generate schedules" after about two seconds.

## Not covered here

Screenshots of the team's own demonstration run (actual inputs chosen during the demo) belong in [`../demonstration/`](../demonstration/) and are tracked in #24 and #26.
