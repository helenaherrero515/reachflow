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

// ---------- Rendering ----------

function render(result) {
  const status = document.querySelector("#status");
  const output = document.querySelector("#result");
  if (!result.ok) {
    status.textContent = "Input error";
    output.innerHTML = `<div class="errors">${result.errors.map((error) => `<p>! ${esc(error)}</p>`).join("")}</div>`;
    return;
  }
  status.textContent = result.all_displayed ? "Complete" : `${result.displayed_count} shown`;
  const rows = result.preview.map((item, index) => `<div class="schedule"><span>${String(index + 1).padStart(2, "0")}</span>${item.days.map((day, position) => `<b><small>DAY ${position + 1}</small>${esc(day)}</b>`).join("")}</div>`).join("");
  output.innerHTML = `<div class="metrics"><div><small>DATE PATTERNS</small><strong>${fmt(result.pattern_count)}</strong></div><div><small>ASSIGNMENTS / PATTERN</small><strong>${fmt(result.assignments_per_pattern)}</strong></div><div><small>EXACT TOTAL</small><strong>${fmt(result.total)}</strong></div></div><p class="note">${result.all_displayed ? `All ${fmt(result.total)} schedules are displayed.` : `Showing ${fmt(result.displayed_count)} of ${fmt(result.total)}; the total remains exact.`}</p><div class="schedule-list">${rows || "<p class=\"muted\">No valid template assignment exists for the required channel sequence.</p>"}</div><p class="math">N = D × P = ${fmt(result.pattern_count)} × ${fmt(result.assignments_per_pattern)} = <strong>${fmt(result.total)}</strong><br>Unrestricted comparison: ${fmt(result.unrestricted)}</p>`;
}

document.querySelector("#cadence-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const status = document.querySelector("#status");
  status.textContent = "Running…";
  try {
    const response = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(readForm()) });
    render(await response.json());
  } catch {
    status.textContent = "Unavailable";
    document.querySelector("#result").innerHTML = "<div class=\"errors\"><p>! The local backend is unavailable. Start the ReachFlow server and try again.</p></div>";
  }
});
