# ReachFlow: Sales Outreach Cadence Generator

ReachFlow is a proposed Discrete Structures 2 project that models a small outreach-planning problem as a finite, inspectable search. Given a planning horizon, an exact number of contact steps, a minimum gap, and a small library of fixed Email and Call templates, the application counts every schedule that satisfies explicit rules and previews up to 100 of them.

ReachFlow generates draft plans only. It is not an email sender, calling tool, CRM, lead database, AI copywriter, permission detector, reply tracker, appointment scheduler, or claim of improved sales performance.

This repository now contains a small local implementation baseline. It is intentionally dependency-light and remains subject to team review, validation, and instructor policy.

## Project objectives

The proposed project will:

1. Accept bounded inputs: 0-7 numbered days, an exact contact count from 0 through the horizon, a minimum gap from 1-7, and 0-4 distinct templates.
2. Recursively count feasible contact-date patterns.
3. Use the Fundamental Counting Principle to count template assignments for each feasible date pattern.
4. Generate deterministic valid schedule previews, displaying at most 100 while preserving the exact total.
5. Explain the recursive state, base cases, branch choices, factors, and result.
6. Validate normal, changed, minimum, maximum, boundary, and invalid inputs with at least five test cases.

These are proposed project objectives from the review draft, not evidence of completed implementation or instructor approval.

## Mathematical concepts

The recommended scope meaningfully implements two DS2 concepts:

- **Recursive definitions and structural induction / backtracking:** date selection uses the proposed recurrence `D(t,r) = D(t+1,r) + D(t+g,r-1)`, with explicit base cases for no remaining contacts and impossible suffixes.
- **Fundamental Counting Principle:** for a fixed date pattern, Email-first alternation gives a product of available Email choices at odd contact positions and Call choices at even positions. The proposed total is `N = D × P`.

The official guide allows Mathematical Induction, Recursive Definitions and Structural Induction, Fundamental Counting Principle, and Permutation and Combination. The current draft intentionally commits to two meaningful concepts rather than claiming four. Any change requires team and instructor review.

## Features

Implemented in the local baseline (backend PR #38, UI PR #39), with automated evidence:

- Input form for horizon, exact contact count, minimum gap, and fixed templates.
- Validation for bounds, duplicate IDs, the reserved wait ID `W`, channels, and preview text.
- Execute control using actual user inputs.
- Exact count of feasible date patterns, template factors, valid schedules, and unrestricted comparison count.
- Deterministic schedule preview with waits represented by `W` and a 100-schedule display cap.
- Explanation area showing the formulas and computation path.

Still to do (milestones M4 and M5):

- The guide's documented five-case test table with actual outputs.
- Final documentation, UI screenshots, and demonstration materials.

"Implemented" means the code and tests exist. Team review, the ability of every member to explain the work, and instructor approval are tracked separately in [requirements-traceability.md](docs/requirements-traceability.md).

## Technology stack

The implementation baseline uses:

- Python standard library for the local HTTP backend and algorithm module;
- HTML, CSS, and browser JavaScript for the frontend;
- Python `unittest` for algorithm and HTTP tests;
- Node 22+ and Chrome or Edge for the optional headless UI check (development only; not needed to run the app).

This is a practical baseline choice, not an instructor-approved final stack. No database or third-party dependency is required.

## Repository structure

```text
reachflow/
├── README.md
├── .gitignore
├── docs/
│   ├── README.md                     # Index of all documents
│   ├── prd.md, functional-requirements.md
│   ├── backend-math-spec.md, stack-baseline.md
│   ├── requirements-traceability.md, scope-review.md, requirements-review.md
│   ├── ui-verification.md
│   ├── milestones.md, role-task-plan.md, documentation-outline.md
│   └── references/
│       ├── Discrete_Structures_2_Student_Project_Guide.pdf
│       └── ReachFlow_DS2_Documentation_1-10_REVIEW.pdf
├── src/
│   ├── README.md
│   ├── algorithms/       # Recursive counting and assignment logic
│   ├── application/      # Local HTTP backend
│   └── ui/               # Browser UI
├── tests/
│   ├── README.md
│   ├── test_reachflow.py # Algorithm tests
│   ├── test_server.py    # HTTP tests
│   ├── ui/               # Headless UI check
│   └── cases/            # At least five documented cases and later results
├── screenshots/
│   ├── README.md
│   ├── ui/               # UI and system-design screenshots
│   └── demonstration/    # Actual-input execution screenshots
└── demo/
    └── README.md         # Presentation and run-through checklist
```

The source modules are intentionally small and readable so the team can trace and explain the mathematical reasoning.

## Run locally

From the repository root:

```powershell
python src/application/server.py
```

Open <http://127.0.0.1:3000>. Stop the server with `Ctrl+C`.

Run the algorithm tests with:

```powershell
python -m unittest discover -s tests -p "test_*.py"
```

Run the UI check (starts its own server on port 3123):

```powershell
node tests/ui/ui_check.mjs
```

The backend exposes `GET /api/health` and `POST /api/generate`. The request and response behavior is documented in [backend-math-spec.md](docs/backend-math-spec.md).

## Project status

**Implementation baseline for team review.** The backend (M1–M2) and UI (M3) are implemented with 30 automated tests and 14 UI checks. Scope and requirements reviews are recorded in `docs/` and await team sign-off. The documentation draft covers Sections 1-10 only and is marked for team review. The official guide still requires final documentation Sections 1-15, screenshots of actual execution, complete validation, test results, and a group presentation. Instructor approval, deadline, measured runtime, usability evidence, and sales impact remain unestablished.

## Source references

- `docs/references/ReachFlow_DS2_Documentation_1-10_REVIEW.pdf` - project-specific review draft.
- `docs/references/Discrete_Structures_2_Student_Project_Guide.pdf` - official project instructions and rubric.

The team must read, understand, validate, and be able to explain any eventual implementation, especially because the guide discourages unexamined AI-generated work.
