import test from "node:test";
import assert from "node:assert/strict";
import { generate } from "../src/reachflow.js";

const templates = [
  { id: "E1", channel: "Email", text: "A short helpful note" },
  { id: "E2", channel: "Email", text: "A useful follow-up" },
  { id: "C1", channel: "Call", text: "A planned call" },
];

test("counts the six worked-example schedules", () => {
  const result = generate({ horizon: 3, contacts: 2, gap: 1, templates });
  assert.equal(result.total, 6);
  assert.equal(result.patternCount, 3);
  assert.deepEqual(result.factors, [2, 1]);
  assert.equal(result.unrestricted, 64);
  assert.equal(result.displayedCount, 6);
});

test("changing the gap leaves two schedules", () => {
  assert.equal(generate({ horizon: 3, contacts: 2, gap: 2, templates }).total, 2);
});

test("handles the empty plan and no-template result", () => {
  const empty = generate({ horizon: 0, contacts: 0, gap: 1, templates: [] });
  assert.equal(empty.total, 1);
  assert.deepEqual(empty.preview[0].days, []);
  assert.equal(generate({ horizon: 3, contacts: 2, gap: 1, templates: [{ id: "E", channel: "Email", text: "Only email" }] }).total, 0);
});

test("caps display without changing the exact total", () => {
  const result = generate({ horizon: 7, contacts: 7, gap: 1, templates: [
    { id: "E1", channel: "Email", text: "one" }, { id: "E2", channel: "Email", text: "two" },
    { id: "C1", channel: "Call", text: "one" }, { id: "C2", channel: "Call", text: "two" },
  ] });
  assert.equal(result.total, 128);
  assert.equal(result.displayedCount, 100);
  assert.equal(result.allDisplayed, false);
});

test("rejects invalid and reserved IDs", () => {
  const result = generate({ horizon: 2, contacts: 1, gap: 1, templates: [
    { id: "W", channel: "Email", text: "bad" }, { id: "W", channel: "Email", text: "bad" },
  ] });
  assert.equal(result.ok, false);
  assert.match(result.errors.join(" "), /reserved/);
  assert.match(result.errors.join(" "), /repeated/);
});
