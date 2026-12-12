export const WAIT = "W";
export const PREVIEW_LIMIT = 100;

function isInteger(value) {
  return Number.isInteger(value) && typeof value !== "boolean";
}

export function validateInput(input) {
  const errors = [];
  const { horizon, contacts, gap, templates } = input;
  if (!isInteger(horizon) || horizon < 0 || horizon > 7) errors.push("Days must be an integer from 0 to 7.");
  if (!isInteger(contacts) || contacts < 0 || contacts > horizon) errors.push("Contacts must be an integer from 0 to the number of days.");
  if (!isInteger(gap) || gap < 1 || gap > 7) errors.push("Minimum gap must be an integer from 1 to 7.");
  if (!Array.isArray(templates) || templates.length > 4) errors.push("Add between 0 and 4 templates.");
  const ids = new Set();
  for (const template of templates || []) {
    const id = typeof template.id === "string" ? template.id.trim() : "";
    if (!id) errors.push("Every template needs a nonempty ID.");
    if (id === WAIT) errors.push("W is reserved for a wait and cannot be a template ID.");
    if (ids.has(id)) errors.push(`Template ID “${id}” is repeated.`);
    ids.add(id);
    if (!["Email", "Call"].includes(template.channel)) errors.push(`Template “${id || "(unnamed)"}” needs an Email or Call channel.`);
    if (typeof template.text !== "string" || !template.text.trim()) errors.push(`Template “${id || "(unnamed)"}” needs preview text.`);
  }
  return errors;
}

export function generate(input) {
  const errors = validateInput(input);
  if (errors.length) return { ok: false, errors };
  const { horizon: H, contacts: k, gap: g } = input;
  const templates = input.templates.map((template) => ({ ...template, id: template.id.trim(), text: template.text.trim() })).sort((a, b) => a.id.localeCompare(b.id));
  const emails = templates.filter((template) => template.channel === "Email");
  const calls = templates.filter((template) => template.channel === "Call");
  const countDates = (day, remaining) => {
    if (remaining === 0) return 1;
    if (day > H || remaining > H - day + 1) return 0;
    return countDates(day + 1, remaining) + countDates(day + g, remaining - 1);
  };
  const patternCount = countDates(1, k);
  const factors = [];
  let assignments = 1;
  for (let position = 1; position <= k; position += 1) {
    const choices = position % 2 === 1 ? emails.length : calls.length;
    factors.push(choices);
    assignments *= choices;
  }
  let unrestricted = 1;
  for (let day = 0; day < H; day += 1) unrestricted *= templates.length + 1;
  const total = patternCount * assignments;
  const preview = [];
  const plan = Array(H).fill(WAIT);
  const previewDates = (day, remaining, dates) => {
    if (preview.length >= PREVIEW_LIMIT || remaining === 0) {
      if (remaining === 0 && preview.length < PREVIEW_LIMIT) assign(0, dates);
      return;
    }
    if (day > H || remaining > H - day + 1) return;
    previewDates(day + 1, remaining, dates);
    dates.push(day);
    previewDates(day + g, remaining - 1, dates);
    dates.pop();
  };
  const assign = (position, dates) => {
    if (position === k) {
      preview.push({ days: [...plan], dates: [...dates] });
      return;
    }
    const choices = position % 2 === 0 ? emails : calls;
    for (const template of choices) {
      if (preview.length >= PREVIEW_LIMIT) return;
      plan[dates[position] - 1] = template.id;
      assign(position + 1, dates);
      plan[dates[position] - 1] = WAIT;
    }
  };
  if (total > 0) previewDates(1, k, []);
  return {
    ok: true, horizon: H, contacts: k, gap: g, templates, patternCount, factors,
    assignments, total, unrestricted, preview, displayedCount: preview.length, allDisplayed: preview.length === total,
  };
}
