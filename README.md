# ReachFlow

ReachFlow is a small, local-first Discrete Structures 2 prototype for generating transparent outreach cadence schedules. It implements the review draft's proposed Sections 1–10 model:

- recursive counting of feasible contact-date patterns;
- Email-first, alternating channel rules;
- Fundamental Counting Principle template factors;
- deterministic schedule previews capped at 100;
- explicit validation and a separate unrestricted comparison count.

It is a planning model only. It does not send email, make calls, store leads, connect accounts, generate copy with AI, or claim sales impact.

## Run locally

No dependency install is required. From this directory, run one of these static servers:

```powershell
python -m http.server 3000
```

Then open <http://localhost:3000>.

The browser loads `app.js` as an ES module, so opening `index.html` directly may be blocked by browser module security. Stop the server with `Ctrl+C`.

## Verify

```powershell
npm test
```

The tests cover the six-schedule worked example, gap changes, empty plans, missing channels, the 100-item preview cap, and invalid/reserved IDs.

## Project shape

- `index.html`, `styles.css`, `app.js`: no-build browser interface.
- `src/reachflow.js`: pure validation and generation logic.
- `test/reachflow.test.js`: executable correctness checks.

The source PDF is a review draft, not evidence that the application was previously built, submitted, approved, or tested. The implementation therefore keeps the limits and policies explicit in the interface and README.
