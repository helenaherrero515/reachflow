"use strict";

const MAX_TEMPLATES = 4;
const templateDefaults = [
  { id: "E1", channel: "Email", text: "A short helpful note" },
  { id: "E2", channel: "Email", text: "A useful follow-up" },
  { id: "C1", channel: "Call", text: "A planned call" },
];

const $ = (selector) => document.querySelector(selector);
const form = $("#cadence-form");
const templates = $("#templates");
const addButton = $("#add-template");
let running = false;
const statusEl = $("#status");
const output = $("#result");

const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const fmt = (value) => Number(value).toLocaleString();
const plural = (n, word) => `${fmt(n)} ${word}${n === 1 ? "" : "s"}`;

// ---------- Template editor [F-M3-02] ----------

function syncTemplateRows() {
  const rows = [...templates.children];
  rows.forEach((row, index) => {
    const n = index + 1;
    row.querySelector(".template-id").setAttribute("aria-label", `Template ${n} ID`);
    row.querySelector("select").setAttribute("aria-label", `Template ${n} channel`);
    row.querySelector(".template-text").setAttribute("aria-label", `Template ${n} preview text`);
    row.querySelector(".remove").setAttribute("aria-label", `Remove template ${n}`);
  });
  $("#template-count").textContent = `${rows.length} of ${MAX_TEMPLATES}`;
  addButton.disabled = rows.length >= MAX_TEMPLATES;
  addButton.textContent = rows.length >= MAX_TEMPLATES ? "Template limit reached" : "+ Add template";
}

function addTemplate(template = { id: "", channel: "Email", text: "" }) {
  if (templates.children.length >= MAX_TEMPLATES) return null;
  const row = document.createElement("div");
  row.className = "template-row";
  row.innerHTML =
    `<input class="template-id" placeholder="ID" autocomplete="off" value="${esc(template.id)}">` +
    `<select><option${template.channel === "Email" ? " selected" : ""}>Email</option><option${template.channel === "Call" ? " selected" : ""}>Call</option></select>` +
    `<input class="template-text" placeholder="Preview text" autocomplete="off" value="${esc(template.text)}">` +
    `<button type="button" class="remove"><svg class="icon" aria-hidden="true"><use href="#j-dismiss"/></svg></button>`;
  row.querySelector(".remove").addEventListener("click", () => removeTemplate(row));
  templates.append(row);
  syncTemplateRows();
  return row;
}

function removeTemplate(row) {
  // Keep keyboard focus in a sensible place instead of dropping it to <body>.
  const next = row.nextElementSibling || row.previousElementSibling;
  row.remove();
  syncTemplateRows();
  (next ? next.querySelector(".remove") : addButton).focus();
}

templateDefaults.forEach(addTemplate);
addButton.addEventListener("click", () => addTemplate()?.querySelector(".template-id").focus());

// ---------- Request ----------

function readNumber(id) {
  const raw = $(`#${id}`).value.trim();
  // Send null for blank fields so the backend reports them instead of treating them as 0.
  return raw === "" ? null : Number(raw);
}

function readForm() {
  return {
    horizon: readNumber("horizon"),
    contacts: readNumber("contacts"),
    gap: readNumber("gap"),
    templates: [...templates.children].map((row) => ({
      id: row.querySelector(".template-id").value,
      channel: row.querySelector("select").value,
      text: row.querySelector(".template-text").value,
    })),
  };
}

// ---------- Rendering [F-M3-03, F-M3-04] ----------

function setStatus(state, text) {
  statusEl.dataset.state = state;
  statusEl.textContent = text;
  if (state !== "running") $("#stale").hidden = true;
}

// After a run, editing any input marks the shown result as out of date.
const markStale = () => { if (!["idle", "running"].includes(statusEl.dataset.state)) $("#stale").hidden = false; };
form.addEventListener("input", markStale);
form.addEventListener("change", markStale);
form.addEventListener("click", (event) => { if (event.target.closest(".remove, #add-template")) markStale(); });

// Backend errors name the request field, e.g. "gap must be ..." or "templates[2].id must be unique."
// Translate them to the labels people see, and find the control to mark as invalid.
const NUMBER_LABELS = { horizon: "Planning days", contacts: "Exact contacts", gap: "Minimum gap" };
const TEMPLATE_PARTS = { id: ["ID", ".template-id"], channel: ["channel", "select"], text: ["preview text", ".template-text"] };

function describeError(error) {
  const plain = (rest) => rest.replace(/\bhorizon\b/g, "planning days");
  let match = /^(horizon|contacts|gap) (.*)$/.exec(error);
  if (match) return { text: `${NUMBER_LABELS[match[1]]}: ${plain(match[2])}`, control: $(`#${match[1]}`) };
  match = /^templates\[(\d+)\](?:\.(id|channel|text))? (.*)$/.exec(error);
  if (match) {
    const row = templates.children[Number(match[1])];
    const [partLabel, selector] = TEMPLATE_PARTS[match[2]] ?? ["", null];
    return { text: `Template ${Number(match[1]) + 1}${partLabel ? ` ${partLabel}` : ""}: ${plain(match[3])}`, control: row && selector ? row.querySelector(selector) : null };
  }
  return { text: error, control: null };
}

function markInvalidFields(controls) {
  form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
  controls.forEach((el) => el?.setAttribute("aria-invalid", "true"));
}

function renderValidation(errors) {
  const described = errors.map(describeError);
  markInvalidFields(described.map((d) => d.control));
  setStatus("error", `Input error: ${plural(errors.length, "problem")}`);
  output.innerHTML =
    `<div class="rs"><div class="notice notice-error"><p class="notice-title"><span aria-hidden="true">!</span> Fix these inputs, then generate again</p>` +
    `<ul>${described.map((d) => `<li>${esc(d.text)}</li>`).join("")}</ul></div></div>`;
  output.focus();
}

function renderUnavailable(detail) {
  setStatus("unavailable", "Backend unavailable");
  output.innerHTML =
    `<div class="rs"><div class="notice notice-error"><p class="notice-title"><span aria-hidden="true">!</span> The local backend is unavailable</p>` +
    `<p>No result was computed. Start the server with <code>python src/application/server.py</code>, then generate again.</p>` +
    (detail ? `<p class="muted">Detail: ${esc(detail)}</p>` : "") + `</div></div>`;
  output.focus();
}

function zeroReasons(result) {
  const reasons = [];
  const { horizon: t, contacts: r, gap: g } = result;
  if (result.pattern_count === 0) {
    const needed = (r - 1) * g + 1;
    reasons.push(`No date pattern fits: ${plural(r, "contact")} with a minimum gap of ${g} need at least ${plural(needed, "day")}, but only ${plural(t, "day")} ${t === 1 ? "is" : "are"} available.`);
  }
  const missing = result.factors.findIndex((choices) => choices === 0);
  if (missing !== -1) {
    const channel = missing % 2 === 0 ? "Email" : "Call";
    reasons.push(`No template assignment fits: contact ${missing + 1} needs a ${channel} template, but none was added.`);
  }
  return reasons;
}

function factorsMarkup(result) {
  if (result.contacts === 0) {
    return `<p class="muted">No contact positions, so P is the empty product: P = 1.</p>`;
  }
  const items = result.factors.map((choices, index) => {
    const channel = index % 2 === 0 ? "Email" : "Call";
    return `<li class="${channel.toLowerCase()}"><small>Contact ${index + 1}</small><span>${channel}</span><strong>${fmt(choices)}</strong></li>`;
  }).join("");
  // The chips multiply out to P: Email 2 × Call 1 = P 2 (the × signs are drawn in CSS).
  return `<div class="factor-row"><ol class="factors" aria-label="Template choices per contact position">${items}</ol>` +
    `<p class="factor-total"><span aria-hidden="true">=</span><small>P</small><strong>${fmt(result.assignments_per_pattern)}</strong></p></div>`;
}

function scheduleMarkup(result) {
  if (result.preview.length === 0) {
    return `<p class="muted empty-preview">No schedule to preview: no valid schedule exists for these inputs.</p>`;
  }
  const channelOf = Object.fromEntries(result.templates.map((t) => [t.id, t.channel.toLowerCase()]));
  const days = Math.max(result.horizon, 1);
  const rows = result.preview.map((item, index) => {
    const cells = item.days.length
      ? item.days.map((day, position) => `<span class="day ${day === "W" ? "wait" : channelOf[day] ?? ""}"><small>Day ${position + 1}</small>${esc(day)}</span>`).join("")
      : `<span class="day wait"><small>No days</small>—</span>`;
    return `<li class="schedule" style="--i:${index}"><span class="index">${String(index + 1).padStart(2, "0")}</span>${cells}</li>`;
  }).join("");
  const head = result.horizon
    ? `<div class="schedule-head" aria-hidden="true"><span>#</span>${Array.from({ length: result.horizon }, (_, i) => `<span>Day ${i + 1}</span>`).join("")}</div>`
    : "";
  const legend = result.templates.length
    ? `<dl class="legend">${result.templates.map((t) => `<div class="${esc(t.channel.toLowerCase())}"><dt>${esc(t.id)}</dt><dd>${esc(t.channel)}: ${esc(t.text)}</dd></div>`).join("")}<div><dt>W</dt><dd>Wait (no contact)</dd></div></dl>`
    : "";
  return `<div class="schedule-scroll" style="--days:${days}" tabindex="0" role="region" aria-label="Schedule preview, ${plural(result.displayed_count, "schedule")}">` +
    `${head}<ol class="schedule-list">${rows}</ol></div>${legend}`;
}

// ---------- Result tabs: preview and details ----------

let activeTab = "preview";
const TABS = [["preview", "Schedule preview"], ["details", "Details"]];

function tabsMarkup(panels) {
  const tabs = TABS.map(([key, label]) =>
    `<button type="button" role="tab" id="tab-${key}" aria-controls="panel-${key}" aria-selected="${key === activeTab}" tabindex="${key === activeTab ? 0 : -1}">${label}</button>`).join("");
  const bodies = TABS.map(([key]) =>
    `<div role="tabpanel" id="panel-${key}" aria-labelledby="tab-${key}"${key === activeTab ? "" : " hidden"}>${panels[key]}</div>`).join("");
  return `<div class="tabs" role="tablist" aria-label="Result views">${tabs}</div>${bodies}`;
}

function selectTab(key, focus) {
  activeTab = key;
  for (const [k] of TABS) {
    const tab = $(`#tab-${k}`);
    if (!tab) return;
    tab.setAttribute("aria-selected", String(k === key));
    tab.tabIndex = k === key ? 0 : -1;
    $(`#panel-${k}`).hidden = k !== key;
  }
  if (focus) $(`#tab-${key}`).focus();
}

output.addEventListener("click", (event) => {
  const tab = event.target.closest("[role=tab]");
  if (tab) selectTab(tab.id.slice(4));
});
output.addEventListener("keydown", (event) => {
  const tab = event.target.closest("[role=tab]");
  if (!tab || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
  event.preventDefault();
  const keys = TABS.map(([k]) => k);
  const i = keys.indexOf(tab.id.slice(4));
  const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: keys.length - 1 }[event.key];
  selectTab(keys[(next + keys.length) % keys.length], true);
});

// ---------- Export the preview as CSV (a local download; nothing leaves the browser) ----------

let lastResult = null;

function exportCsv() {
  if (!lastResult) return;
  const byId = Object.fromEntries(lastResult.templates.map((t) => [t.id, t]));
  const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const head = ["Schedule", ...Array.from({ length: lastResult.horizon }, (_, i) => `Day ${i + 1}`)];
  const rows = lastResult.preview.map((item, i) => [i + 1, ...item.days.map((d) => d === "W" ? "Wait" : `${d} (${byId[d]?.channel}: ${byId[d]?.text})`)]);
  const csv = [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  link.download = `reachflow-${lastResult.horizon}d-${lastResult.contacts}c-gap${lastResult.gap}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

output.addEventListener("click", (event) => { if (event.target.closest("#export-csv")) exportCsv(); });

function renderResult(result) {
  markInvalidFields([]);
  lastResult = result;
  const { horizon: t, contacts: r, gap: g } = result;
  const D = result.pattern_count;
  const P = result.assignments_per_pattern;
  const N = result.total;
  const factorProduct = result.factors.length ? result.factors.map(fmt).join(" × ") : "1";

  let notice = "";
  let note = "";
  if (r === 0) {
    setStatus("empty", "Empty plan");
    notice = `<div class="notice notice-info"><p class="notice-title"><span aria-hidden="true">i</span> Empty plan</p><p>Zero contacts were requested. That is a valid plan, and exactly one schedule fits it: every day is a wait.</p></div>`;
  } else if (N === 0) {
    setStatus("zero", "Zero schedules");
    notice = `<div class="notice notice-warn"><p class="notice-title"><span aria-hidden="true">0</span> No valid schedule exists for these inputs</p><ul>${zeroReasons(result).map((reason) => `<li>${esc(reason)}</li>`).join("")}</ul><p>This is a correct, completed result, not an error.</p></div>`;
  } else if (result.all_displayed) {
    setStatus("ok", `Complete: ${plural(N, "schedule")}`);
  } else {
    setStatus("partial", `Showing ${fmt(result.displayed_count)} of ${fmt(N)}`);
    note = `Showing the first ${fmt(result.displayed_count)} of ${plural(N, "schedule")}. The preview is capped at 100; the total is still exact.`;
  }
  const rule = r > 1
    ? `Alternates Email and Call, starting with Email, with a minimum gap of ${plural(g, "day")}.`
    : r === 1 ? "One contact, so it is an Email." : "";
  const info = [rule, note].filter(Boolean).join(" ");

  const toolbar = result.preview.length
    ? `<div class="preview-bar"><span>${fmt(result.displayed_count)} of ${plural(N, "schedule")}</span><button type="button" class="ghost" id="export-csv"><svg class="icon" aria-hidden="true"><use href="#j-document-csv"/></svg>Export CSV</button></div>`
    : "";
  const preview = toolbar + scheduleMarkup(result) + (info ? `<p class="info-line"><svg class="icon" aria-hidden="true"><use href="#j-info"/></svg>${esc(info)}</p>` : "");
  // Share of all day-by-day plans (each day a wait or any template) that the rules keep.
  const share = result.unrestricted ? N / result.unrestricted : 0;
  const sharePct = share === 0 ? "0%" : share < 0.001 ? "under 0.1%" : `${(share * 100).toFixed(share < 0.1 ? 1 : 0)}%`;
  const calcRow = (key, label, body, extra = "") =>
    `<li class="calc-row${extra}"><span class="calc-key" aria-hidden="true">${key}</span><div><small>${label}</small><p>${body}</p></div></li>`;
  const details =
    `<h3>Assignment factors</h3>${factorsMarkup(result)}` +
    `<h3>Computation</h3><div class="math" aria-label="Computation"><ol class="calc">` +
      calcRow("D", "Day patterns", `D(1, ${r}) with t = ${t}, g = ${g} → <strong>${fmt(D)}</strong>`) +
      calcRow("P", "Choices per pattern", `P = ${factorProduct} = <strong>${fmt(P)}</strong>`) +
      calcRow("N", "Valid schedules", `N = D × P = ${fmt(D)} × ${fmt(P)} = <strong>${fmt(N)}</strong>`, " is-total") +
    `</ol><div class="compare">` +
      `<p>Without the rules: (${result.templates.length} + 1)<sup>${t}</sup> = ${fmt(result.unrestricted)} possible plans. The rules keep <strong>${fmt(N)}</strong> (${sharePct}).</p>` +
      `<div class="compare-bar" aria-hidden="true"><span style="width: ${N ? Math.max(share * 100, 1.5).toFixed(2) : 0}%"></span></div>` +
    `</div></div>`;

  output.innerHTML =
    `<div class="rs summary">` +
      `<p class="summary-meta"><span>${plural(t, "day")}</span><span>${plural(r, "contact")}</span><span>gap ${g}</span><span>${plural(result.templates.length, "template")}</span></p>` +
      `<div class="metrics">` +
        `<div class="metric"><small>Day patterns <i>D</i></small><strong>${fmt(D)}</strong></div>` +
        `<span class="op" aria-hidden="true">×</span>` +
        `<div class="metric"><small>Choices per pattern <i>P</i></small><strong>${fmt(P)}</strong></div>` +
        `<span class="op" aria-hidden="true">=</span>` +
        `<div class="metric total"><small>Valid schedules <i>N</i></small><strong>${fmt(N)}</strong></div>` +
      `</div>` +
      notice +
    `</div>` +
    `<div class="rs">${tabsMarkup({ preview, details })}</div>`;
}

// ---------- Number steppers (mouse; the keyboard uses the arrow keys) ----------

form.addEventListener("click", (event) => {
  const button = event.target.closest("[data-step]");
  if (!button) return;
  const input = button.closest(".stepper").querySelector("input");
  if (input.value.trim() === "") input.value = input.min;
  else if (button.dataset.step === "up") input.stepUp();
  else input.stepDown();
  input.dispatchEvent(new Event("input", { bubbles: true }));
});

// ---------- Execute [F-M3-02] ----------


// Restart a CSS animation class, so it plays again on every click.
function replay(el, className) {
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

// ---------- Generated this session (memory only: nothing is stored) ----------

const MAX_RUNS = 8;
const runs = [];
let runSeq = 0;
let activeRun = null;
let newRunId = null;
const runList = $("#run-list");
const placeholderHTML = output.innerHTML;

function renderRuns() {
  runList.innerHTML = runs.length
    ? runs.map((run) => {
        const { horizon: t, contacts: r, gap: g, templates: list } = run.input;
        const current = run.id === activeRun;
        return `<li><button type="button" class="run${current ? " is-active" : ""}${run.id === newRunId ? " is-new" : ""}" data-run="${run.id}"${current ? ' aria-current="true"' : ""}>` +
          `<span class="run-dot" data-state="${run.state}" aria-hidden="true"></span>` +
          `<span class="run-text"><strong>${t}d · ${r}c · gap ${g}</strong><small>${plural(list.length, "template")}</small></span>` +
          `<span class="run-count" aria-label="${plural(run.result.total, "schedule")}">${fmt(run.result.total)}</span></button></li>`;
      }).join("")
    : `<li class="runs-empty">Schedules you generate show up here.</li>`;
  newRunId = null;
}

function recordRun(input, result) {
  const key = JSON.stringify(input);
  const existing = runs.findIndex((run) => run.key === key);
  if (existing !== -1) runs.splice(existing, 1);
  const run = { id: ++runSeq, key, input, result, state: statusEl.dataset.state };
  runs.unshift(run);
  runs.length = Math.min(runs.length, MAX_RUNS);
  activeRun = run.id;
  newRunId = run.id;
  renderRuns();
}

function fillForm(input) {
  $("#horizon").value = input.horizon;
  $("#contacts").value = input.contacts;
  $("#gap").value = input.gap;
  templates.innerHTML = "";
  input.templates.forEach(addTemplate);
  syncTemplateRows();
}

runList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-run]");
  const run = button && runs.find((r) => r.id === Number(button.dataset.run));
  if (!run) return;
  fillForm(run.input);
  renderResult(run.result);
  activeRun = run.id;
  renderRuns();
  replay(output.closest(".results"), "reveal");
});

$("#new-run").addEventListener("click", () => {
  fillForm({ horizon: 3, contacts: 2, gap: 1, templates: templateDefaults });
  markInvalidFields([]);
  setStatus("idle", "Not run");
  output.innerHTML = placeholderHTML;
  lastResult = null;
  activeRun = null;
  renderRuns();
  replay(output.closest(".results"), "reveal");
  $("#horizon").focus();
});

renderRuns();

// ---------- Sounds: short, quiet tones made in the browser (no audio files) ----------

const sound = (() => {
  let ctx = null;
  function tone(freq, { dur = 0.08, type = "sine", gain = 0.05, to = null, at = 0 } = {}) {
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
  const SOUNDS = {
    tick: () => tone(1400, { dur: 0.035, gain: 0.03 }),
    pop: () => tone(420, { to: 760, dur: 0.09, gain: 0.05 }),
    drop: () => tone(520, { to: 300, dur: 0.1, gain: 0.04 }),
    press: () => tone(300, { to: 480, dur: 0.12, type: "triangle", gain: 0.05 }),
    success: () => { tone(880, { dur: 0.12, type: "triangle", gain: 0.05 }); tone(1320, { dur: 0.2, type: "triangle", gain: 0.05, at: 0.09 }); },
    soft: () => tone(660, { dur: 0.16, type: "triangle", gain: 0.045 }),
    error: () => { tone(330, { dur: 0.1, type: "square", gain: 0.025 }); tone(247, { dur: 0.16, type: "square", gain: 0.025, at: 0.1 }); },
  };
  return {
    play(name) {
      try {
        ctx ??= new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === "suspended") ctx.resume();
        SOUNDS[name]?.();
      } catch { /* no audio available: stay silent */ }
    },
  };
})();

form.addEventListener("click", (event) => {
  if (event.target.closest("[data-step]")) sound.play("tick");
  else if (event.target.closest(".remove")) sound.play("drop");
  else if (event.target.closest("#add-template:not(:disabled)")) sound.play("pop");
});
output.addEventListener("click", (event) => { if (event.target.closest("[role=tab], #export-csv")) sound.play("tick"); });
$("#new-run").addEventListener("click", () => sound.play("pop"));
runList.addEventListener("click", (event) => { if (event.target.closest("[data-run]")) sound.play("tick"); });

// Each parameter's icon does its own little move when its value changes.
form.addEventListener("input", (event) => {
  const icon = event.target.closest(".param")?.querySelector(".param-icon");
  if (icon) replay(icon, "jiggle");
});

// ---------- Generate button: idle → three dots → done, then back ----------

const submitButton = form.querySelector("button[type=submit]");
const doneText = submitButton.querySelector(".btn-done-text");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const MIN_LOADING_MS = 650; // long enough to read the dots; the backend answers almost instantly
let phaseTimer = null;

function setPhase(phase, text) {
  clearTimeout(phaseTimer);
  submitButton.dataset.phase = phase;
  if (text) doneText.textContent = text;
  if (phase === "done" || phase === "error") {
    phaseTimer = setTimeout(() => { submitButton.dataset.phase = "idle"; }, 1800);
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (running) return; // ignore repeat submits; disabling the button would drop keyboard focus
  running = true;
  sound.play("press");
  setPhase("loading");
  const input = readForm();
  const minDelay = wait(reduceMotion.matches ? 0 : MIN_LOADING_MS);
  form.setAttribute("aria-busy", "true");
  setStatus("running", "Running…");
  output.setAttribute("aria-busy", "true");
  let outcome = "error";
  try {
    let response;
    try {
      response = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
    } catch {
      await minDelay;
      renderUnavailable("The request could not reach the server.");
      setPhase("error", "Server offline");
      return;
    }
    let result;
    try {
      result = await response.json();
    } catch {
      await minDelay;
      renderUnavailable(`The server answered with HTTP ${response.status} but not with ReachFlow JSON.`);
      setPhase("error", "Server offline");
      return;
    }
    await minDelay;
    if (result && result.ok === true) {
      renderResult(result);
      recordRun(input, result);
      outcome = result.total > 0 && result.contacts > 0 ? "success" : "soft";
      setPhase("done", result.contacts === 0 ? "Empty plan" : result.total === 0 ? "No fit" : `${plural(result.total, "schedule")}`);
    } else if (result && Array.isArray(result.errors)) {
      renderValidation(result.errors);
      setPhase("error", "Check inputs");
    } else {
      renderUnavailable(`Unexpected response (HTTP ${response.status}).`);
      setPhase("error", "Server offline");
    }
  } finally {
    running = false;
    form.removeAttribute("aria-busy");
    output.removeAttribute("aria-busy");
    sound.play(outcome);
    replay(output.closest(".results"), "reveal");
  }
});
