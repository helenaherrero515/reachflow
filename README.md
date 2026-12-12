# ReachFlow: Sales Outreach Cadence Generator

ReachFlow is a proposed Discrete Structures 2 project that models a small outreach-planning problem as a finite, inspectable search. Given a planning horizon, an exact number of contact steps, a minimum gap, and a small library of fixed Email and Call templates, the eventual application will count and preview schedules that satisfy explicit rules.

ReachFlow generates draft plans only. It is not an email sender, calling tool, CRM, lead database, AI copywriter, permission detector, reply tracker, appointment scheduler, or claim of improved sales performance.

This repository is an initial project scaffold. The application, algorithms, UI, test execution evidence, screenshots, and final documentation have not been implemented yet.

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

## Planned features

- Input form for horizon, exact contact count, minimum gap, and fixed templates.
- Validation for bounds, duplicate IDs, the reserved wait ID `W`, channels, and preview text.
- Execute control using actual user inputs.
- Exact count of feasible date patterns, template factors, valid schedules, and unrestricted comparison count.
- Deterministic schedule preview with waits represented by `W` and a 100-schedule display cap.
- Explanation area showing the formulas and computation path.
- Test cases and execution evidence.
- Final documentation, UI screenshots, and demonstration materials required by the project guide.

These are planned capabilities only. No feature is currently implemented in this scaffold.

## Technology stack

**Undecided.** The project guide permits the team to select its programming language and development tools. The project draft does not specify a language, framework, database, or deployment platform. Do not infer a stack from this repository structure; record the team decision here when it is made.

## Repository structure

```text
reachflow/
├── README.md
├── .gitignore
├── docs/
│   ├── README.md
│   ├── documentation-outline.md
│   ├── requirements-traceability.md
│   └── references/
│       ├── Discrete_Structures_2_Student_Project_Guide.pdf
│       └── ReachFlow_DS2_Documentation_1-10_REVIEW.pdf
├── src/
│   ├── README.md
│   ├── algorithms/       # Mathematical algorithm implementations later
│   ├── application/      # Application entry point and orchestration later
│   └── ui/               # Simple functional UI later
├── tests/
│   ├── README.md
│   └── cases/            # At least five documented cases and later results
├── screenshots/
│   ├── README.md
│   ├── ui/               # UI and system-design screenshots
│   └── demonstration/    # Actual-input execution screenshots
└── demo/
    └── README.md         # Presentation and run-through checklist
```

Placeholder README files explain the purpose of currently empty directories. No source code or algorithm implementation is included yet.

## Project status

**Planning and repository setup.** The documentation draft covers Sections 1-10 only and is marked for team review. The official guide requires 15 documentation sections, source code, a working application, run instructions, screenshots of actual execution, test results, and a group presentation. Instructor approval, deadline, technology stack, measured runtime, usability evidence, and sales impact are not established by the supplied materials.

## Source references

- `docs/references/ReachFlow_DS2_Documentation_1-10_REVIEW.pdf` - project-specific review draft.
- `docs/references/Discrete_Structures_2_Student_Project_Guide.pdf` - official project instructions and rubric.

The team must read, understand, validate, and be able to explain any eventual implementation, especially because the guide discourages unexamined AI-generated work.
