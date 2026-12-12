# PRD - ReachFlow: Sales Outreach Cadence Generator

**Status:** Proposed team-review draft  
**Scope:** Initial DS2 project product definition  
**Primary references:** `docs/references/ReachFlow_DS2_Documentation_1-10_REVIEW.pdf` and `docs/references/Discrete_Structures_2_Student_Project_Guide.pdf`

This document defines the proposed product behavior. It is not evidence of instructor approval, implementation, user validation, commercial demand, or sales improvement. The team must understand and validate the eventual implementation.

## Overview & goals

ReachFlow is a small planning application that turns a bounded set of outreach choices into inspectable schedules. A user supplies numbered planning days, an exact contact count, a minimum gap, and fixed Email or Call templates. ReachFlow recursively counts feasible date patterns, applies the Fundamental Counting Principle to template assignments, and displays a bounded preview with the mathematical explanation. It generates draft plans only and does not contact anyone.

The product goals are to make the computation correct, deterministic, understandable, and demonstrable for a Discrete Structures 2 project. Practical sales effectiveness is not a goal that this project has established or measured.

## Personas & use cases

### P-001 - Student project team member

Needs to trace the recursive state, formulas, branch choices, source code, and test evidence so they can explain the project during review and presentation.

### P-002 - Classroom evaluator

Needs to enter actual inputs, execute the application, inspect the generated result, and see how the two selected mathematical concepts contribute to the output.

### P-003 - Hypothetical small-business planner

May use the local prototype to inspect small fictional outreach schedules. This is a proposed beneficiary, not a validated customer or market finding.

## User stories

### P-001 - Student project team member

- As a team member, I want the calculation steps exposed, so that I can explain why the result is correct.
- As a team member, I want deterministic output and test cases, so that repeated demonstrations are comparable.
- As a team member, I want the project boundaries documented, so that we do not claim unsupported sales or automation behavior.

### P-002 - Classroom evaluator

- As an evaluator, I want to enter bounded inputs and execute the algorithm, so that I can observe a real computation.
- As an evaluator, I want the formulas and schedule preview visible, so that I can connect the UI result to the DS2 concepts.
- As an evaluator, I want invalid inputs explained, so that I can see how the system handles edge cases.

### P-003 - Hypothetical planner

- As a planner, I want to compare valid draft schedules, so that I can inspect alternatives without listing every arrangement manually.

## User journeys

- **UJ-001 - Generate a bounded cadence:** The user opens the local application, enters days, contacts, gap, and templates, executes the search, and receives an exact count plus a preview of valid daily vectors.
- **UJ-002 - Inspect the computation:** The user reads date-pattern count, template factors, total formula, unrestricted comparison, and the recursive/Counting Principle explanation.
- **UJ-003 - Correct invalid input:** The user submits a malformed or out-of-bounds input, receives a specific error, corrects it, and executes again.
- **UJ-004 - Demonstrate correctness:** A team member selects a documented test case, enters the actual values, executes the application, and records the resulting output for the final documentation.

## Feature list (with priorities)

| F-ID | Feature | Priority | Solves (problem) | Notes |
| --- | --- | --- | --- | --- |
| F-001 | Bounded cadence input | MVP | Manual schedule enumeration can omit or repeat choices. | Horizon 0-7, contacts 0-H, gap 1-7, up to four templates. |
| F-002 | Constraint validation | MVP | Invalid or ambiguous inputs can produce misleading results. | Includes duplicate IDs and reserved `W`. |
| F-003 | Recursive date-pattern counting | MVP | Feasible date combinations are difficult to count manually. | Selected DS2 concept; recurrence must be explainable. |
| F-004 | Template-assignment counting | MVP | Channel/template combinations can be counted incorrectly. | Selected DS2 concept; uses multiplication factors. |
| F-005 | Deterministic schedule preview | MVP | A total without inspectable examples is hard to verify. | Show at most 100; never confuse displayed count with exact total. |
| F-006 | Mathematical explanation and evidence | MVP | A result without reasoning does not satisfy the project goal. | Includes formulas, test evidence, and later screenshots. |

No additional feature IDs should be added without updating the requirements, task plan, and QA mapping.

## Business rules

- **BR-001** - A plan covers one hypothetical recipient over H numbered days, where 0 ≤ H ≤ 7.
- **BR-002** - A valid plan contains exactly k contacts, where 0 ≤ k ≤ H, and at most one contact per day.
- **BR-003** - If a contact exists, the first contact uses Email.
- **BR-004** - Each later contact alternates channel from the previous contact; waits do not reset the previous channel.
- **BR-005** - Consecutive contact dates differ by at least g, where 1 ≤ g ≤ 7.
- **BR-006** - Templates may be reused when timing and channel rules permit it.
- **BR-007** - Template IDs are unique, nonempty, and cannot equal the reserved wait ID `W`.
- **BR-008** - Two schedules are distinct when their ordered daily template-ID vectors differ.
- **BR-009** - A valid zero-contact input produces exactly one all-wait plan, including the empty vector when H = 0.
- **BR-010** - A completed result reports the exact total independently of the preview limit.
- **BR-011** - A failed or canceled computation must not be presented as a completed final total.

## Hard rules / must-never (invariants - `INV-###`)

- **INV-001** - The system SHALL NEVER send an email, place a call, or connect to an external communication service. (Enforced by: backend scope boundary, UI copy review, QA negative test.)
- **INV-002** - The system SHALL NEVER claim that a schedule increases replies, sales, or commercial effectiveness without separate evidence. (Enforced by: documentation review, banned-copy review, QA negative test.)
- **INV-003** - The system SHALL NEVER require or persist real recipient identity or contact data for the proposed classroom demonstration. (Enforced by: data-boundary review, UI review, QA negative test.)
- **INV-004** - The system SHALL NEVER replace an exact count with the number of preview rows displayed. (Enforced by: result contract, preview-cap test.)
- **INV-005** - The system SHALL NEVER silently accept duplicate IDs or the reserved wait ID `W`. (Enforced by: validation tests.)
- **INV-006** - The system SHALL NEVER present an invalid, canceled, or failed run as a completed result. (Enforced by: backend state handling, QA negative test.)

Changing an invariant requires a documented project decision and review; it must not be a silent scope change.

## User flows

### UJ-001 - Generate a bounded cadence

1. User reads the problem and scope description.
2. User enters H, k, g, and 0-4 fixed templates.
3. User activates Execute.
4. The system validates the request.
5. The system recursively counts feasible date patterns.
6. The system multiplies channel-appropriate template choices.
7. The system generates at most 100 deterministic previews.
8. The UI displays the exact count, preview status, schedules, and explanation.

### UJ-003 - Correct invalid input

1. User submits incomplete, out-of-range, duplicate, reserved, or channel-incompatible input.
2. The system rejects the run with specific errors.
3. The UI keeps the user’s editable inputs available.
4. User corrects the input and executes again.

## Acceptance criteria

Acceptance criteria use EARS-style wording and map to the feature IDs above.

- **F-001:** WHEN the user submits values within the proposed bounds, the system SHALL accept H, k, g, and up to four templates for processing.
- **F-002:** WHEN any input violates a documented bound or template rule, the system SHALL reject the run and identify the invalid condition.
- **F-003:** WHEN a valid request is executed, the system SHALL count date patterns using the documented skip/select recurrence and return a traceable pattern count.
- **F-004:** WHEN a valid date pattern is evaluated, the system SHALL multiply the number of available templates for each required alternating channel position and return the factor list.
- **F-005:** WHEN the exact total is positive, the system SHALL return no more than 100 valid daily vectors in deterministic order and SHALL report whether all schedules are displayed.
- **F-005:** WHEN k = 0, the system SHALL return one all-wait plan and total = 1.
- **F-006:** WHEN a result is displayed, the system SHALL show the date-pattern count, assignment factor(s), exact total, unrestricted comparison, and a plain-language explanation.
- **F-006:** WHEN the project is documented for submission, the team SHALL include actual execution outputs, test results, source excerpts, screenshots, impact analysis, and limitations.

## Non-goals

- Sending email or making calls.
- Storing leads, recipients, accounts, or personal contact data.
- Real dates, weekdays, holidays, time zones, or multiple recipients.
- Detecting replies, branching on responses, booking appointments, or recommending an optimal sales cadence.
- Generating message text with an AI model.
- Proving demand, legality, consent, productivity gains, or sales improvement.
- Claiming instructor approval, final deadline, or completed implementation before verified.

## Dependencies

- The team’s selected programming language and development tools; the current local baseline uses Python standard library plus browser HTML/CSS/JavaScript.
- The official DS2 project guide and the project-specific review draft.
- Team review, instructor policy, actual test execution, and presentation preparation.
- No external API, account, database, or network service is required for the local baseline.

## Open questions

- Has the instructor approved ReachFlow and the proposed two-concept scope?
- Is the Python/browser baseline acceptable to the team and instructor, or will the stack change?
- Who owns each role and milestone task? The assignments in the role plan are proposals only.
- What is the current submission deadline and required final PDF format?
- Which screenshots and execution transcript will the team use as final evidence?
- Does the instructor expect a formal proof or only an explanation of correctness for the recurrence?
