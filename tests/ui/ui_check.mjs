// ReachFlow UI check for M3 [F-M3-01..05] / FR-01..FR-07.
//
// Drives the real UI in headless Chrome or Edge against the real local backend,
// using only Node's built-in fetch and WebSocket (Node 22+) and the Chrome DevTools Protocol.
//
//   node tests/ui/ui_check.mjs                       # run the checks
//   node tests/ui/ui_check.mjs --screenshots <dir>   # also save one PNG per UI state
//
// Set CHROME_PATH if Chrome or Edge is not in a standard location.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const PORT = 3123;
const URL = `http://127.0.0.1:${PORT}/`;
const APP_URL = `${URL}planner/`;
const shotArg = process.argv.indexOf("--screenshots");
const SHOT_DIR = shotArg !== -1 ? resolve(process.argv[shotArg + 1]) : null;
// Checks run at 1000px. Screenshots are taken at 1280px, so they show the planner's desktop
// layout (at 1000px and below the sidebar stacks above the form).
const WIDTH = SHOT_DIR ? 1280 : 1000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  ].filter(Boolean);
  const found = candidates.find((p) => existsSync(p));
  if (!found) throw new Error("Chrome/Edge not found; set CHROME_PATH.");
  return found;
}

// ---------- server ----------

let server;
async function startServer() {
  const python = process.platform === "win32" ? "python" : "python3";
  server = spawn(python, ["src/application/server.py"], { cwd: ROOT, env: { ...process.env, REACHFLOW_PORT: String(PORT) }, stdio: "ignore" });
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`${URL}api/health`)).ok) return; } catch {}
    await sleep(100);
  }
  throw new Error("Backend did not become ready.");
}
async function stopServer() {
  server?.kill();
  for (let i = 0; i < 50; i++) {
    try { await fetch(`${URL}api/health`); } catch { return; }
    await sleep(100);
  }
}

// ---------- browser / CDP ----------

let browser, profile, ws, nextId = 1;
const pending = new Map();

async function startBrowser() {
  profile = mkdtempSync(join(tmpdir(), "reachflow-ui-"));
  browser = spawn(findBrowser(), ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", `--window-size=${WIDTH},900`, "about:blank"], { stdio: "ignore" });
  let port;
  for (let i = 0; i < 100 && !port; i++) {
    try { port = readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0]; } catch { await sleep(100); }
  }
  if (!port) throw new Error("Browser did not expose a DevTools port.");
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = targets.find((t) => t.type === "page");
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    }
  };
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: WIDTH, height: 900, deviceScaleFactor: 1, mobile: false });
}

function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

async function js(expression) {
  const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
  return result.value;
}

async function waitFor(expression, label, timeout = 5000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await js(expression)) return;
    await sleep(50);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

async function load() {
  await send("Page.navigate", { url: APP_URL });
  await waitFor(`document.readyState === "complete" && !!document.querySelector("#templates .template-row")`, "page load");
}

async function key(keyName, { shift = false } = {}) {
  const map = { Tab: { code: "Tab", keyCode: 9 }, Enter: { code: "Enter", keyCode: 13, text: "\r" } };
  const k = map[keyName];
  const base = { key: keyName, code: k.code, windowsVirtualKeyCode: k.keyCode, modifiers: shift ? 8 : 0 };
  await send("Input.dispatchKeyEvent", { type: "keyDown", ...base, ...(k.text ? { text: k.text } : {}) });
  await send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
}

const setField = (id, value) => js(`(() => { const el = document.querySelector("#${id}"); el.value = ${JSON.stringify(String(value))}; el.dispatchEvent(new Event("input", { bubbles: true })); })()`);

async function setTemplates(list) {
  await js(`document.querySelectorAll("#templates .remove").forEach((b) => b.click())`);
  for (const t of list) {
    await js(`(() => { document.querySelector("#add-template").click(); const row = document.querySelector("#templates").lastElementChild;
      row.querySelector(".template-id").value = ${JSON.stringify(t.id)};
      row.querySelector("select").value = ${JSON.stringify(t.channel)};
      row.querySelector(".template-text").value = ${JSON.stringify(t.text)}; })()`);
  }
}

async function execute() {
  await js(`document.querySelector("#status").textContent = "__waiting__"`);
  await js(`document.querySelector("button[type=submit]").click()`);
  await waitFor(`!["__waiting__", "Running…"].includes(document.querySelector("#status").textContent)`, "result");
}

const snapshot = () => js(`(() => ({
  status: document.querySelector("#status").textContent,
  state: document.querySelector("#status").dataset.state,
  metrics: [...document.querySelectorAll(".metrics strong")].map((e) => e.textContent),
  factors: [...document.querySelectorAll(".factors li")].map((e) => [...e.children].map((c) => c.textContent).join(" ")),
  rows: [...document.querySelectorAll(".schedule")].map((e) => [...e.querySelectorAll(".day")].map((d) => d.childNodes[1]?.textContent ?? "").join(" ")),
  math: document.querySelector(".math")?.innerText ?? "",
  notice: document.querySelector(".notice")?.innerText ?? "",
  invalid: [...document.querySelectorAll("[aria-invalid=true]")].map((e) => e.id),
  focus: document.activeElement?.id || document.activeElement?.className || document.activeElement?.tagName,
}))()`);

async function shot(name) {
  if (!SHOT_DIR) return;
  mkdirSync(SHOT_DIR, { recursive: true });
  await sleep(900); // let the result reveal animation finish
  const { cssContentSize } = await send("Page.getLayoutMetrics");
  const { data } = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: WIDTH, height: Math.ceil(cssContentSize.height), scale: 1 } });
  writeFileSync(join(SHOT_DIR, `${name}.png`), Buffer.from(data, "base64"));
}

// ---------- checks ----------

const results = [];
async function check(id, fr, title, fn) {
  try {
    const detail = await fn();
    results.push({ id, fr, title, pass: true, detail });
  } catch (error) {
    results.push({ id, fr, title, pass: false, detail: error.message });
  }
}
function expect(cond, message) { if (!cond) throw new Error(message); }
const eq = (actual, expected, what) => expect(JSON.stringify(actual) === JSON.stringify(expected), `${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);

const T3 = [
  { id: "E1", channel: "Email", text: "A short helpful note" },
  { id: "E2", channel: "Email", text: "A useful follow-up" },
  { id: "C1", channel: "Call", text: "A planned call" },
];
const T4 = [...T3, { id: "C2", channel: "Call", text: "A second call" }];

async function run() {
  await startServer();
  await startBrowser();

  await check("UI-01", "FR-01", "Title, problem description and scope are shown", async () => {
    await load();
    const page = await js(`({ h1: document.querySelector("h1").textContent, problem: document.querySelector(".problem")?.textContent.length ?? 0, scope: document.querySelector(".scope")?.textContent ?? "" })`);
    eq(page.h1, "ReachFlow", "title");
    expect(page.problem > 100, "problem description missing");
    expect(/does not send messages/.test(page.scope), "scope boundary missing");
    await shot("01-initial");
    return "h1, .problem, .scope present";
  });

  await check("UI-02", "FR-02 FR-03 FR-05", "Worked example 3/2/1 executes against backend: D=3, P=2, N=6", async () => {
    await load();
    await execute();
    const s = await snapshot();
    eq(s.status, "Complete: 6 schedules", "status");
    eq(s.metrics, ["3", "2", "6"], "D, P, N");
    eq(s.factors, ["Contact 1 Email 2", "Contact 2 Call 1"], "factors");
    // Backend preview order: by date tuple, then by template ID tuple (docs/backend-math-spec.md).
    eq(s.rows, ["E1 C1 W", "E2 C1 W", "E1 W C1", "E2 W C1", "W E1 C1", "W E2 C1"], "schedule vectors");
    expect(/N = D × P = 3 × 2 = 6/.test(s.math), "formula missing");
    expect(/\(3 \+ 1\)\s*3 = 64/.test(s.math), `unrestricted comparison missing: ${s.math}`);
    await shot("02-worked-example");
    return `${s.status}; ${s.rows.length} vectors`;
  });

  await check("UI-03", "FR-05", "Changed gap 3/2/2 gives N=2", async () => {
    await load();
    await setField("gap", 2);
    await execute();
    const s = await snapshot();
    eq(s.metrics, ["1", "2", "2"], "D, P, N");
    eq(s.rows, ["E1 W C1", "E2 W C1"], "schedule vectors");
    return s.status;
  });

  await check("UI-04", "FR-05", "Preview cap 7/7/1 with 4 templates: 100 of 128 shown, total exact", async () => {
    await load();
    await setField("horizon", 7); await setField("contacts", 7); await setTemplates(T4);
    await execute();
    const s = await snapshot();
    eq(s.status, "Showing 100 of 128", "status");
    eq(s.state, "partial", "state");
    eq(s.metrics[2], "128", "N");
    eq(s.rows.length, 100, "rows rendered");
    await shot("03-preview-cap");
    return `${s.status}; ${s.rows.length} rows`;
  });

  await check("UI-05", "FR-06", "Empty plan (0 contacts) is a distinct, valid state", async () => {
    await load();
    await setField("contacts", 0);
    await execute();
    const s = await snapshot();
    eq(s.status, "Empty plan", "status");
    eq(s.state, "empty", "state");
    eq(s.metrics, ["1", "1", "1"], "D, P, N");
    eq(s.rows, ["W W W"], "schedule vectors");
    await shot("04-empty-plan");
    return s.status;
  });

  await check("UI-06", "FR-06", "Zero total from spacing is explained, not an error", async () => {
    await load();
    await setField("gap", 3);
    await execute();
    const s = await snapshot();
    eq(s.status, "Zero schedules", "status");
    eq(s.state, "zero", "state");
    eq(s.metrics[2], "0", "N");
    expect(/need at least 4 days, but only 3 days are available/.test(s.notice), `reason missing: ${s.notice}`);
    eq(s.rows.length, 0, "rows");
    await shot("05-zero-spacing");
    return s.notice.split("\n")[1];
  });

  await check("UI-07", "FR-06", "Zero total from missing Call template names the position", async () => {
    await load();
    await setTemplates(T3.filter((t) => t.channel === "Email"));
    await execute();
    const s = await snapshot();
    eq(s.status, "Zero schedules", "status");
    eq(s.factors, ["Contact 1 Email 2", "Contact 2 Call 0"], "factors");
    expect(/contact 2 needs a Call template/.test(s.notice), `reason missing: ${s.notice}`);
    await shot("06-zero-missing-channel");
    return s.notice.split("\n")[1];
  });

  await check("UI-08", "FR-04 FR-07", "Blank and out-of-range numbers show backend errors and mark fields", async () => {
    await load();
    await setField("horizon", ""); await setField("gap", 9);
    await execute();
    const s = await snapshot();
    expect(s.status.startsWith("Input error"), `status: ${s.status}`);
    eq(s.state, "error", "state");
    expect(/Planning days: must be an integer from 0 to 7/.test(s.notice) && /Minimum gap: must be an integer from 1 to 7/.test(s.notice), `errors: ${s.notice}`);
    eq(s.invalid.sort(), ["gap", "horizon"], "aria-invalid fields");
    eq(s.focus, "result", "focus moves to error summary");
    await shot("07-validation-error");
    return s.status;
  });

  await check("UI-09", "FR-04", "Template errors (reserved W, duplicate ID, blank text) are listed and the fields marked", async () => {
    await load();
    await setTemplates([{ id: "W", channel: "Email", text: "x" }, { id: "E1", channel: "Email", text: "a" }, { id: "E1", channel: "Call", text: " " }]);
    await execute();
    const s = await snapshot();
    eq(s.state, "error", "state");
    for (const pattern of [/Template 1 ID: cannot be W/, /Template 3 ID: must be unique/, /Template 3 preview text: must be a nonempty string/]) expect(pattern.test(s.notice), `missing ${pattern}: ${s.notice}`);
    const marked = await js(`[...document.querySelectorAll("#templates [aria-invalid=true]")].map((e) => e.getAttribute("aria-label"))`);
    eq(marked, ["Template 1 ID", "Template 3 ID", "Template 3 preview text"], "aria-invalid template fields");
    await shot("07b-template-errors");
    return s.status;
  });

  await check("UI-10", "FR-07", "Every control has an accessible name; status is a live region", async () => {
    await load();
    const audit = await js(`(() => {
      const nameOf = (el) => (el.getAttribute("aria-label") || (el.labels && [...el.labels].map((l) => l.textContent).join(" ")) || el.textContent || "").trim();
      const controls = [...document.querySelectorAll("input, select, button, [tabindex='0']")];
      const status = document.querySelector("#status");
      return { unnamed: controls.filter((el) => !nameOf(el)).map((el) => el.outerHTML.slice(0, 80)), count: controls.length,
               live: status.getAttribute("role") === "status" && status.getAttribute("aria-live") === "polite" };
    })()`);
    eq(audit.unnamed, [], "unnamed controls");
    expect(audit.live, "#status is not a polite status region");
    return `${audit.count} controls named`;
  });

  await check("UI-11", "FR-07", "Tab order follows the visual order through every control", async () => {
    await load();
    await js(`document.activeElement.blur()`);
    const order = [];
    for (let i = 0; i < 19; i++) {
      await key("Tab");
      order.push(await js(`(() => { const el = document.activeElement; return el.getAttribute("aria-label") || el.id || el.textContent.trim(); })()`));
    }
    eq(order, ["new-run", "About ReachFlow", "horizon", "contacts", "gap",
      "Template 1 ID", "Template 1 channel", "Template 1 preview text", "Remove template 1",
      "Template 2 ID", "Template 2 channel", "Template 2 preview text", "Remove template 2",
      "Template 3 ID", "Template 3 channel", "Template 3 preview text", "Remove template 3",
      "add-template", "Generate schedules"], "tab order");
    return `${order.length} stops in order`;
  });

  await check("UI-12", "FR-03 FR-07", "Enter in a number field submits with the keyboard", async () => {
    await load();
    await js(`document.querySelector("#contacts").focus()`);
    await js(`document.querySelector("#status").textContent = "__waiting__"`);
    await key("Enter");
    await waitFor(`!["__waiting__", "Running…"].includes(document.querySelector("#status").textContent)`, "keyboard submit");
    eq((await snapshot()).status, "Complete: 6 schedules", "status");
    return "submitted via Enter";
  });

  await check("UI-13", "FR-02 FR-07", "Template limit of 4 is enforced; focus is kept on add and remove", async () => {
    await load();
    await js(`document.querySelector("#add-template").click()`);
    const afterAdd = await js(`({ focus: document.activeElement.getAttribute("aria-label"), disabled: document.querySelector("#add-template").disabled, count: document.querySelector("#template-count").textContent, rows: document.querySelectorAll(".template-row").length })`);
    eq(afterAdd, { focus: "Template 4 ID", disabled: true, count: "4 of 4", rows: 4 }, "after adding the 4th");
    await js(`document.querySelector("#templates .template-row:nth-child(2) .remove").click()`);
    const afterRemove = await js(`({ focus: document.activeElement.getAttribute("aria-label"), disabled: document.querySelector("#add-template").disabled, rows: document.querySelectorAll(".template-row").length })`);
    eq(afterRemove, { focus: "Remove template 2", disabled: false, rows: 3 }, "after removing row 2");
    await js(`document.querySelectorAll("#templates .remove").forEach((b) => b.click())`);
    eq(await js(`document.activeElement.id`), "add-template", "focus after removing all");
    return "limit + focus OK";
  });

  await check("UI-14", "FR-06", "Unavailable backend is a distinct state with recovery advice", async () => {
    await load();
    await stopServer();
    await execute();
    const s = await snapshot();
    eq(s.status, "Backend unavailable", "status");
    eq(s.state, "unavailable", "state");
    expect(/python src\/application\/server.py/.test(s.notice), "recovery advice missing");
    await shot("08-backend-unavailable");
    return s.status;
  });
}

try {
  await run();
} catch (error) {
  results.push({ id: "SETUP", fr: "-", title: "Harness", pass: false, detail: error.message });
} finally {
  try { ws?.close(); } catch {}
  browser?.kill();
  server?.kill();
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}

for (const r of results) console.log(`${r.pass ? "PASS" : "FAIL"}  ${r.id}  [${r.fr}]  ${r.title}${r.detail ? `  —  ${r.detail}` : ""}`);
const failed = results.filter((r) => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} passed${SHOT_DIR ? `; screenshots in ${SHOT_DIR}` : ""}`);
process.exit(failed ? 1 : 0);
