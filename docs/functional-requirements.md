# ReachFlow functional requirements

Status: implementation baseline for team review. These requirements translate the supplied ReachFlow review draft and the Student Project Guide into a small local prototype. They do not establish instructor approval or a final technology decision.

## Scope boundary

ReachFlow plans one hypothetical recipient over numbered days. It generates and explains finite schedules; it does not send messages, make calls, store leads, connect accounts, generate AI copy, infer permission, detect replies, book appointments, or optimize commercial performance.

## Backend requirements

### BR-01 `[F-M2-03]`: Generate a cadence

The backend MUST accept a JSON request containing `horizon`, `contacts`, `gap`, and `templates`, then return a completed result containing the exact count and a bounded preview.

### BR-02 `[F-M2-02]`: Validate at the trust boundary

The backend MUST reject malformed JSON and invalid inputs with HTTP 400 and specific errors. It MUST enforce:

- `horizon` is an integer from 0 through 7;
- `contacts` is an integer from 0 through `horizon`;
- `gap` is an integer from 1 through 7;
- there are 0 through 4 templates;
- every template has a unique, nonempty ID other than reserved `W`;
- every template channel is `Email` or `Call`;
- every template has nonempty preview text.

Booleans MUST NOT count as integers.

### BR-03 `[F-M1-01]` / `[F-M1-02]`: Apply the DS2 model

The backend MUST use the documented recursive date recurrence and Fundamental Counting Principle factors. The first contact is Email; later contacts alternate channels; waits do not reset the previous channel; templates may be reused.

### BR-04 `[F-M2-03]`: Return inspectable mathematics

The result MUST expose `pattern_count`, `factors`, `assignments_per_pattern`, `total`, and `unrestricted`, along with the normalized input and preview metadata.

### BR-05 `[F-M1-03]`: Bound preview output

The backend MUST return at most 100 previews while keeping `total` exact. It MUST state `displayed_count` and `all_displayed`. A zero total is a valid completed result, not a server error.

### BR-06 `[F-M1-03]`: Preserve deterministic output

Repeated requests with the same valid input MUST return the same template ordering and preview ordering.

### BR-07 `[F-M2-01]` / `[F-M2-04]`: Operational endpoints

The backend MUST expose `GET /api/health` and serve the frontend from the same local process. No database or external service is required for this baseline.

## Frontend requirements

### FR-01 `[F-M3-01]`: Explain the problem

The UI MUST show the ReachFlow title, a concise problem description, and the classroom/local-only scope boundary.

### FR-02 `[F-M3-01]` / `[F-M3-02]`: Collect inputs

The UI MUST provide controls for planning days, exact contacts, minimum gap, and up to four template rows with ID, channel, and preview text.

### FR-03 `[F-M3-02]`: Execute actual input

An Execute action MUST send the current form values to the backend. It MUST not display a hardcoded answer.

### FR-04 `[F-M3-04]`: Show errors clearly

The UI MUST show backend validation errors without replacing them with a generic success state.

### FR-05 `[F-M3-03]`: Show results and explanation

The UI MUST display the exact total, date-pattern count, assignment factors, unrestricted comparison, preview status, schedule vectors, and a short explanation of the recurrence and multiplication.

### FR-06 `[F-M3-04]`: Handle empty and zero cases

The UI MUST distinguish a valid empty plan, zero feasible schedules, validation errors, and an unavailable backend.

### FR-07 `[F-M3-05]`: Basic accessibility

Inputs MUST have labels, status updates MUST be announced, keyboard submission MUST work, and color MUST not be the only carrier of meaning.

## Acceptance checks

The baseline is acceptable when the automated tests cover the six-schedule example, changed gap, empty plan, missing required channel, preview cap, and invalid IDs; the UI can execute a request against the local backend; and `GET /api/health` returns an OK response. Track this work using the milestone tasks in [milestones.md](milestones.md).

## Deliberately deferred

Authentication, persistence, real dates, weekdays, holidays, time zones, multiple recipients, response branches, deployment, analytics, and a framework choice are out of scope for this baseline.
