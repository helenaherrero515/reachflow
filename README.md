<div align="center">

  <img src="src/ui/landing/assets/logo-mark.png" alt="ReachFlow logo" width="160" />

  # ReachFlow

  ### Sales outreach cadence generator

  _Recursive counting · deterministic schedules · inspectable mathematics_

  [![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
  [![Tests](https://img.shields.io/badge/tests-30%20passing-2ea44f)](tests/)
  [![UI checks](https://img.shields.io/badge/UI%20checks-14%20passing-2ea44f)](tests/ui/)
  [![No dependencies](https://img.shields.io/badge/dependencies-none-6f42c1)](#technology-stack)
  [![Status](https://img.shields.io/badge/status-team%20review-f97316)](#project-status)

</div>

ReachFlow models a small outreach-planning problem as a finite, inspectable search. Given a planning horizon, an exact number of contact steps, a minimum gap, and a small library of fixed Email and Call templates, it counts every valid schedule and previews up to 100 of them.

> ReachFlow generates draft plans only. It is not an email sender, calling tool, CRM, lead database, AI copywriter, permission detector, reply tracker, appointment scheduler, or claim of improved sales performance.

## Overview

ReachFlow is a proposed Discrete Structures 2 project that turns a practical scheduling question into a readable combinatorics exercise. The application separates date-pattern counting from template assignment so that each result can be traced to explicit rules and formulas.

The local implementation is intentionally small and dependency-light. It includes a Python HTTP backend, a browser interface, deterministic generation, validation, and automated tests. The code is an implementation baseline for team review; instructor approval and final project sign-off are tracked separately.

## Features

- Bounded inputs for planning horizon, exact contact count, minimum gap, and fixed templates.
- Recursive counting of feasible contact-date patterns.
- Fundamental Counting Principle calculation for template assignments.
- Deterministic previews of valid schedules, capped at 100 displayed results.
- Validation for bounds, duplicate IDs, the reserved wait ID `W`, channels, and preview text.
- Explanation area showing the formulas, recursive state, branch choices, and result.
- JSON endpoints for health checks and schedule generation.

## UI screenshots

The screenshots below show the real planner running against the local backend. They cover the initial state, a completed worked example, the preview cap, and validation feedback.

<div align="center">

  <img src="screenshots/ui/01-initial.png" alt="ReachFlow initial planner state" width="48%" />
  <img src="screenshots/ui/02-worked-example.png" alt="ReachFlow worked example with generated schedules" width="48%" />
  <img src="screenshots/ui/03-preview-cap.png" alt="ReachFlow preview capped at 100 schedules" width="48%" />
  <img src="screenshots/ui/07-validation-error.png" alt="ReachFlow validation error state" width="48%" />

</div>

See the [complete UI screenshot index](screenshots/ui/README.md) for the system design diagram, all captured states, inputs, requirements, and reproduction command.

## Mathematical foundation

ReachFlow focuses on two Discrete Structures concepts:

1. **Recursive definitions and structural induction / backtracking** — date selection follows the proposed recurrence `D(t,r) = D(t+1,r) + D(t+g,r-1)`, with explicit base cases for completed and impossible suffixes.
2. **Fundamental Counting Principle** — for a fixed date pattern, Email-first alternation multiplies the available Email and Call choices at each contact position. The proposed total is `N = D × P`.

The current scope intentionally commits to two meaningful concepts rather than claiming coverage of every concept in the official guide. Any scope change requires team and instructor review.

## Technology stack

- Python standard library for the local HTTP backend and algorithm module.
- HTML, CSS, and browser JavaScript for the frontend.
- Python `unittest` for algorithm and HTTP tests.
- Node 22+ and Chrome or Edge for the optional headless UI check.

No database or third-party runtime dependency is required.

## Quick start

From the repository root, start the local server:

```powershell
python src/application/server.py
```

Open <http://127.0.0.1:3000> for the planner, or <http://127.0.0.1:3000/landing/> for the landing page. Stop the server with `Ctrl+C`.

Run the algorithm and HTTP tests:

```powershell
python -m unittest discover -s tests -p "test_*.py"
```

Run the optional UI check. It starts its own server on port `3123`:

```powershell
node tests/ui/ui_check.mjs
```

## API

The backend exposes:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Confirm that the local service is available. |
| `POST` | `/api/generate` | Validate inputs and generate counts and schedule previews. |

Request and response details are documented in [docs/backend-math-spec.md](docs/backend-math-spec.md).

## Repository structure

```text
reachflow/
├── docs/                 # Requirements, mathematical specification, reviews, and references
├── src/
│   ├── algorithms/       # Recursive counting and assignment logic
│   ├── application/      # Local HTTP backend
│   └── ui/               # Browser interface and landing page
├── tests/                # Algorithm, HTTP, and headless UI checks
├── screenshots/          # UI and demonstration evidence
├── demo/                 # Presentation and run-through checklist
└── README.md
```

## Project status

**Implementation baseline for team review.** The backend (M1–M2) and UI (M3) are implemented with 30 automated tests and 14 UI checks. Scope and requirements reviews are recorded in `docs/` and await team sign-off.

Still to do for milestones M4 and M5:

- Complete the guide's documented five-case test table with actual outputs.
- Finish documentation Sections 1–15.
- Capture screenshots of the demonstration run and prepare demonstration materials. UI state screenshots and the system design diagram are in `screenshots/ui/`.
- Obtain team and instructor review and approval.

Instructor approval, deadline, measured runtime, usability evidence, and sales impact remain unestablished.

## References

- [Discrete Structures 2 Student Project Guide](docs/references/Discrete_Structures_2_Student_Project_Guide.pdf)
- [ReachFlow Documentation Review Draft](docs/references/ReachFlow_DS2_Documentation_1-10_REVIEW.pdf)
- [Requirements traceability](docs/requirements-traceability.md)
- [Documentation index](docs/README.md)

The team must read, understand, validate, and be able to explain any eventual implementation, especially because the guide discourages unexamined AI-generated work.
