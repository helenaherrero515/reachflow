import { generate } from "./src/reachflow.js";

const templateDefaults = [
  { id: "E1", channel: "Email", text: "A short helpful note" },
  { id: "E2", channel: "Email", text: "A useful follow-up" },
  { id: "C1", channel: "Call", text: "A planned call" },
];
const templatesEl = document.querySelector("#templates");
const form = document.querySelector("#cadence-form");

function addTemplate(template = { id: "", channel: "Email", text: "" }) {
  if (templatesEl.children.length >= 4) return;
  const row = document.createElement("div");
  row.className = "template-row";
  row.innerHTML = `<input aria-label="Template ID" class="template-id" placeholder="ID" maxlength="12" value="${template.id}"><select aria-label="Template channel"><option ${template.channel === "Email" ? "selected" : ""}>Email</option><option ${template.channel === "Call" ? "selected" : ""}>Call</option></select><input aria-label="Template preview text" class="template-text" placeholder="Preview text" value="${template.text}"><button type="button" class="remove" aria-label="Remove template">×</button>`;
  row.querySelector(".remove").addEventListener("click", () => row.remove());
  templatesEl.append(row);
}
templateDefaults.forEach(addTemplate);
document.querySelector("#add-template").addEventListener("click", () => addTemplate());

function readInput() {
  return {
    horizon: Number(document.querySelector("#horizon").value), contacts: Number(document.querySelector("#contacts").value), gap: Number(document.querySelector("#gap").value),
    templates: [...templatesEl.children].map((row) => ({ id: row.querySelector(".template-id").value, channel: row.querySelector("select").value, text: row.querySelector(".template-text").value })),
  };
}
function fmt(n) { return n.toLocaleString("en-US"); }
function render(result) {
  const content = document.querySelector("#result-content");
  const title = document.querySelector("#result-title");
  const badge = document.querySelector("#result-badge");
  if (!result.ok) { title.textContent = "Check the inputs"; badge.textContent = "Needs attention"; content.innerHTML = `<div class="errors">${result.errors.map((e) => `<p>! ${e}</p>`).join("")}</div>`; return; }
  title.textContent = result.total ? `${fmt(result.total)} valid ${result.total === 1 ? "schedule" : "schedules"}` : "No valid schedules";
  badge.textContent = result.allDisplayed ? "Complete preview" : `${fmt(result.displayedCount)} shown`;
  const rows = result.preview.map((item, index) => `<div class="schedule-row" style="--days:${result.horizon}"><span class="row-number">${String(index + 1).padStart(2, "0")}</span>${item.days.map((value, day) => `<div class="day-cell"><small>DAY ${day + 1}</small><strong>${value}</strong></div>`).join("")}</div>`).join("");
  const previewNote = result.allDisplayed ? `All ${fmt(result.total)} schedules are displayed.` : `Showing the first ${fmt(result.displayedCount)} of ${fmt(result.total)}. The count is not truncated.`;
  content.innerHTML = `<div class="metrics"><div><small>DATE PATTERNS</small><strong>${fmt(result.patternCount)}</strong></div><div><small>CHOICES / PATTERN</small><strong>${result.factors.join(" × ") || "1"}</strong></div><div><small>UNRESTRICTED</small><strong>${fmt(result.unrestricted)}</strong></div></div><div class="proof-line"><span>N = D × P</span><strong>${fmt(result.patternCount)} × ${fmt(result.assignments)} = ${fmt(result.total)}</strong></div><p class="preview-note">${previewNote}</p><div class="schedule-head"><span>PREVIEW</span><span>${result.horizon} numbered days · W = wait</span></div><div class="schedule-list">${rows || `<div class="zero-state">No template assignment satisfies the required channel sequence.</div>`}</div>`;
}
form.addEventListener("submit", (event) => { event.preventDefault(); render(generate(readInput())); });
