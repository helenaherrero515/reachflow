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
    `<button type="button" class="remove"><span aria-hidden="true">×</span></button>`;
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
}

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
    `<div class="notice notice-error"><p class="notice-title"><span aria-hidden="true">!</span> Fix these inputs, then execute again</p>` +
    `<ul>${described.map((d) => `<li>${esc(d.text)}</li>`).join("")}</ul></div>`;
  output.focus();
}

function renderUnavailable(detail) {
  setStatus("unavailable", "Backend unavailable");
  output.innerHTML =
    `<div class="notice notice-error"><p class="notice-title"><span aria-hidden="true">!</span> The local backend is unavailable</p>` +
    `<p>No result was computed. Start the server with <code>python src/application/server.py</code>, then execute again.</p>` +
    (detail ? `<p class="muted">Detail: ${esc(detail)}</p>` : "") + `</div>`;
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
    return `<li><small>Contact ${index + 1}</small><span>${channel}</span><strong>${fmt(choices)}</strong></li>`;
  }).join("");
  return `<ol class="factors" aria-label="Template choices per contact position">${items}</ol>`;
}

function scheduleMarkup(result) {
  if (result.preview.length === 0) return "";
  const rows = result.preview.map((item, index) => {
    const cells = item.days.length
      ? item.days.map((day, position) => `<span class="day${day === "W" ? " wait" : ""}"><small>Day ${position + 1}</small>${esc(day)}</span>`).join("")
      : `<span class="day wait"><small>No days</small>—</span>`;
    return `<li class="schedule" style="--days:${Math.max(item.days.length, 1)}"><span class="index">${String(index + 1).padStart(2, "0")}</span>${cells}</li>`;
  }).join("");
  const legend = result.templates.length
    ? `<dl class="legend">${result.templates.map((t) => `<div><dt>${esc(t.id)}</dt><dd>${esc(t.channel)}: ${esc(t.text)}</dd></div>`).join("")}<div><dt>W</dt><dd>Wait (no contact)</dd></div></dl>`
    : "";
  return `<h3>Schedule preview</h3><ol class="schedule-list" tabindex="0" aria-label="Schedule preview, ${plural(result.displayed_count, "schedule")}">${rows}</ol>${legend}`;
}

function renderResult(result) {
  markInvalidFields([]);
  const { horizon: t, contacts: r, gap: g } = result;
  const D = result.pattern_count;
  const P = result.assignments_per_pattern;
  const N = result.total;
  const factorProduct = result.factors.length ? result.factors.map(fmt).join(" × ") : "1";

  let notice;
  if (r === 0) {
    setStatus("empty", "Empty plan");
    notice = `<div class="notice notice-info"><p class="notice-title"><span aria-hidden="true">i</span> Empty plan</p><p>Zero contacts were requested. That is a valid plan, and exactly one schedule fits it: every day is a wait.</p></div>`;
  } else if (N === 0) {
    setStatus("zero", "Zero schedules");
    notice = `<div class="notice notice-warn"><p class="notice-title"><span aria-hidden="true">0</span> No valid schedule exists for these inputs</p><ul>${zeroReasons(result).map((reason) => `<li>${esc(reason)}</li>`).join("")}</ul><p>This is a correct, completed result, not an error.</p></div>`;
  } else if (result.all_displayed) {
    setStatus("ok", `Complete: ${plural(N, "schedule")}`);
    notice = `<p class="note">All ${plural(N, "schedule")} are shown below.</p>`;
  } else {
    setStatus("partial", `Showing ${fmt(result.displayed_count)} of ${fmt(N)}`);
    notice = `<p class="note">Showing the first ${fmt(result.displayed_count)} of ${plural(N, "schedule")}. The preview is capped at 100; the total is still exact.</p>`;
  }

  output.innerHTML =
    `<div class="metrics">` +
      `<div><small>Date patterns · D</small><strong>${fmt(D)}</strong></div>` +
      `<div><small>Assignments per pattern · P</small><strong>${fmt(P)}</strong></div>` +
      `<div><small>Exact total · N</small><strong>${fmt(N)}</strong></div>` +
    `</div>` +
    notice +
    `<h3>Assignment factors</h3>${factorsMarkup(result)}` +
    `<div class="math" aria-label="Computation">` +
      `<p>D(1, ${r}) with t = ${t}, g = ${g} → <strong>${fmt(D)}</strong></p>` +
      `<p>P = ${factorProduct} = <strong>${fmt(P)}</strong></p>` +
      `<p>N = D × P = ${fmt(D)} × ${fmt(P)} = <strong>${fmt(N)}</strong></p>` +
      `<p>Unrestricted comparison: (${result.templates.length} + 1)<sup>${t}</sup> = ${fmt(result.unrestricted)}</p>` +
    `</div>` +
    scheduleMarkup(result);
}

// ---------- Execute [F-M3-02] ----------

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (running) return; // ignore repeat submits; disabling the button would drop keyboard focus
  running = true;
  setStatus("running", "Running…");
  output.setAttribute("aria-busy", "true");
  try {
    let response;
    try {
      response = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(readForm()) });
    } catch {
      renderUnavailable("The request could not reach the server.");
      return;
    }
    let result;
    try {
      result = await response.json();
    } catch {
      renderUnavailable(`The server answered with HTTP ${response.status} but not with ReachFlow JSON.`);
      return;
    }
    if (result && result.ok === true) renderResult(result);
    else if (result && Array.isArray(result.errors)) renderValidation(result.errors);
    else renderUnavailable(`Unexpected response (HTTP ${response.status}).`);
  } finally {
    running = false;
    output.removeAttribute("aria-busy");
  }
});
