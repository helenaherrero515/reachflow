const templateDefaults = [
  { id: "E1", channel: "Email", text: "A short helpful note" },
  { id: "E2", channel: "Email", text: "A useful follow-up" },
  { id: "C1", channel: "Call", text: "A planned call" },
];
const templates = document.querySelector("#templates");
const esc = (value) => String(value).replace(/[&<>\"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char]));

function addTemplate(template = { id: "", channel: "Email", text: "" }) {
  if (templates.children.length >= 4) return;
  const row = document.createElement("div");
  row.className = "template-row";
  row.innerHTML = `<input aria-label="Template ID" class="template-id" placeholder="ID" value="${esc(template.id)}"><select aria-label="Template channel"><option ${template.channel === "Email" ? "selected" : ""}>Email</option><option ${template.channel === "Call" ? "selected" : ""}>Call</option></select><input aria-label="Template preview text" class="template-text" placeholder="Preview text" value="${esc(template.text)}"><button type="button" aria-label="Remove template">×</button>`;
  row.querySelector("button").addEventListener("click", () => row.remove());
  templates.append(row);
}
templateDefaults.forEach(addTemplate);
document.querySelector("#add-template").addEventListener("click", () => addTemplate());

function readForm() {
  return {
    horizon: Number(document.querySelector("#horizon").value),
    contacts: Number(document.querySelector("#contacts").value),
    gap: Number(document.querySelector("#gap").value),
    templates: [...templates.children].map((row) => ({ id: row.querySelector(".template-id").value, channel: row.querySelector("select").value, text: row.querySelector(".template-text").value })),
  };
}
const fmt = (value) => Number(value).toLocaleString();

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
