# User interface

The simple functional UI the guide requires is plain HTML, CSS and browser JavaScript, served by `src/application/server.py`. It includes the system title, a problem description, the input section, an execute control, a results section and an explanation section.

- `index.html`: page structure, problem description and explanation (FR-01, FR-05)
- `app.js`: template editor, request to `POST /api/generate`, and the result, error, empty, zero and unavailable states (FR-02 to FR-07)
- `styles.css`: layout and state styling

Run it with `python src/application/server.py`, then open http://127.0.0.1:3000/planner/. The root URL opens the landing page first. To verify it, see [docs/ui-verification.md](../../docs/ui-verification.md).
