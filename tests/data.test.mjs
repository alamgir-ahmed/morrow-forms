// Unit tests for the pure data helpers. Run: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cleanAnswers, createSeed, csvCell, esc, filterForms, greeting, initials, isValidWorkspace, LIMITS, newField, newForm,
  parseWorkspace, relativeTime, responsesToCsv, slugify, validateAnswers, workspaceStats,
} from "../js/data.js";
import { parseRoute } from "../js/router.js";

const NOW = new Date("2026-12-03T15:00:00");

test("seed is a valid workspace with dates relative to now", () => {
  const seed = createSeed(NOW);
  assert.ok(isValidWorkspace(seed));
  assert.equal(seed.forms.length, 4);
  assert.equal(relativeTime(seed.forms[0].updatedAt, NOW), "5 minutes ago");
});

test("invalid, empty or old-version data falls back to the seed", () => {
  assert.equal(parseWorkspace("not json", NOW).forms.length, 4);
  assert.equal(parseWorkspace(null, NOW).forms.length, 4);
  assert.equal(parseWorkspace(JSON.stringify({ user: {}, forms: [] }), NOW).forms.length, 4);
  const custom = { ...createSeed(NOW), forms: [] };
  assert.equal(parseWorkspace(JSON.stringify(custom), NOW).forms.length, 0);
});

test("new questions and forms", () => {
  const choice = newField("choice");
  assert.deepEqual(choice.options, ["Option 1", "Option 2", "Option 3"]);
  assert.equal(choice.required, true);
  assert.throws(() => newField("file"));
  const form = newForm(NOW);
  assert.equal(form.status, "draft");
  assert.equal(form.fields.length, 1);
  assert.notEqual(newForm().id, newForm().id);
});

test("answers are validated: required, email format and optional questions", () => {
  const form = { fields: [
    { id: "a", type: "short", label: "Name", required: true },
    { id: "b", type: "email", label: "Email", required: true },
    { id: "c", type: "long", label: "Notes", required: false },
    { id: "d", type: "choice", label: "Pick", required: true, options: ["Yes", "No"] },
  ] };
  assert.deepEqual(Object.keys(validateAnswers(form, {})), ["a", "b", "d"]);
  assert.match(validateAnswers(form, { a: "x", b: "not-an-email", d: "Yes" }).b, /email address/);
  assert.deepEqual(validateAnswers(form, { a: "x", b: "me@example.com", d: "Yes" }), {});
});

test("answers are cleaned: unknown keys dropped, invalid choices removed, text trimmed and capped", () => {
  const form = { fields: [{ id: "a", type: "short", label: "Name" }, { id: "d", type: "choice", label: "Pick", options: ["Yes", "No"] }] };
  const clean = cleanAnswers(form, { a: "  Ada  ", d: "Maybe", evil: "x" });
  assert.deepEqual(clean, { a: "Ada" });
  assert.equal(cleanAnswers(form, { a: "x".repeat(9000), d: "No" }).a.length, LIMITS.answer);
});

test("CSV cells are quoted and spreadsheet formulas are neutralised", () => {
  assert.equal(csvCell('He said "hi"'), '"He said ""hi"""');
  for (const f of ["=SUM(A1)", "+1", "-1", "@cmd", "\tx"]) assert.ok(csvCell(f).startsWith(`"'`), f);
  assert.equal(csvCell("plain"), '"plain"');
});

test("CSV export: unique headers, current questions only, newest first order kept", () => {
  const form = {
    fields: [{ id: "a", type: "short", label: "Short answer" }, { id: "b", type: "short", label: "Short answer" }, { id: "c", type: "email", label: "" }],
    responses: [
      { submittedAt: "2026-12-03T10:42:00.000Z", answers: { a: "one", b: "two", c: "x@example.com", gone: "deleted question" } },
      { submittedAt: "2026-12-02T08:00:00.000Z", answers: { a: "=1+1" } },
    ],
  };
  const lines = responsesToCsv(form).split("\r\n");
  assert.equal(lines[0], '"Submitted (UTC)","Short answer","Short answer (2)","Email address"');
  assert.equal(lines[1], '"2026-12-03 10:42","one","two","x@example.com"');
  assert.equal(lines[2], `"2026-12-02 08:00","'=1+1","",""`);
  assert.ok(!lines.join().includes("deleted question"));
});

test("display helpers", () => {
  assert.equal(relativeTime(new Date(NOW - 20_000).toISOString(), NOW), "Just now");
  assert.equal(relativeTime(new Date(NOW - 60_000).toISOString(), NOW), "1 minute ago");
  assert.equal(relativeTime(new Date(NOW - 3 * 3600_000).toISOString(), NOW), "3 hours ago");
  assert.equal(relativeTime("2026-12-02T09:00:00", NOW), "Yesterday");
  assert.equal(relativeTime("2026-11-25T09:00:00", NOW), "Nov 25");
  assert.equal(relativeTime("2025-11-25T09:00:00", NOW), "Nov 25, 2025");
  assert.equal(greeting(new Date("2026-12-03T08:00:00")), "Good morning");
  assert.equal(greeting(new Date("2026-12-03T15:00:00")), "Good afternoon");
  assert.equal(greeting(new Date("2026-12-03T21:00:00")), "Good evening");
  assert.equal(initials("Alex Morgan"), "AM");
  assert.equal(initials("  "), "M");
  assert.equal(slugify("Workshop RSVP — Friday!"), "workshop-rsvp-friday");
  assert.equal(slugify("***"), "form");
  assert.equal(esc(`<img src=x onerror="a()">&'`), "&lt;img src=x onerror=&quot;a()&quot;&gt;&amp;&#39;");
});

test("filters and stats", () => {
  const forms = createSeed(NOW).forms;
  assert.deepEqual(workspaceStats(forms), { responses: 3, published: 3, drafts: 1 });
  assert.equal(filterForms(forms, "draft", "").length, 1);
  assert.equal(filterForms(forms, "all", "PULSE").length, 1);
  assert.equal(filterForms(forms, "published", "rsvp").length, 0);
});

test("routes", () => {
  assert.deepEqual(parseRoute(""), { name: "root" });
  assert.deepEqual(parseRoute("#how"), { name: "landing", section: "how" });
  assert.deepEqual(parseRoute("#/forms/f1"), { name: "builder", id: "f1" });
  assert.deepEqual(parseRoute("#/forms/f1/responses"), { name: "form-responses", id: "f1" });
  assert.deepEqual(parseRoute("#form/f2"), { name: "public", id: "f2" });
  assert.deepEqual(parseRoute("#preview/f3"), { name: "preview", id: "f3" });
  assert.deepEqual(parseRoute("#/forms/<script>"), { name: "not-found" });
  assert.deepEqual(parseRoute("#main"), { name: "not-found" });
});
