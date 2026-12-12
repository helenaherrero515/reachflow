# Local stack baseline

Issue #2 (F-M0-02). Use one Python process for the API and the static files
in `src/ui/`. Use ordinary HTML, CSS, and JavaScript in a browser. No package
install, frontend build, database, or external service is required to run
the backend. Serving both parts from the same origin lets the browser use
relative URLs such as `/api/generate`.

Use Python 3.10 or newer for this implementation. The schedule preview uses
`itertools.pairwise` and strict `zip`. The reference run used CPython 3.12.15.
Use a current browser with the Fetch API. Keep the server on loopback for a
local demo. This is a development server, not a public deployment.

## Repeat the check

Run these commands at the repository root:

```sh
python --version
python -m unittest discover -s tests -v
python -m src.application.server
```

Leave the server running. In a second terminal, run:

```sh
curl -i http://127.0.0.1:3000/api/health
```

Expect HTTP 200 with `{"ok": true, "service": "reachflow", "status": "ready"}`.
Open <http://127.0.0.1:3000/>. Check that the browser loads `app.js` and
`styles.css`. Run the [worked example](backend-math-spec.md#worked-example)
and compare the six rows with the response. Stop the server with Ctrl+C.

## Decisions still open

- Confirm the classroom Python version, the browser and version used for the
  demonstration, and whether loopback HTTP and port 3000 are available.
- Confirm the permitted stack with the team and instructor. Record any
  required changes before treating this as an approved baseline.
- Check the [requirements crosswalk](backend-math-spec.md#requirements-crosswalk)
  against the team's requirement definitions. Verify the browser's rendering
  of dates, template IDs, and input errors with the actual frontend.

This decision covers local development only. It does not establish instructor
approval or completion of M3, M4, or M5.
