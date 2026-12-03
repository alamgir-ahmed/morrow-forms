// Data model and pure helpers. Nothing here touches the DOM, so it can be unit-tested in Node.
//
// Workspace shape (version 2):
// {
//   version: 2,
//   user: { name, email },
//   forms: [{
//     id, title, description, icon, colour, status: "draft" | "published",
//     createdAt, updatedAt,                        // ISO date strings
//     fields: [{ id, type: "short" | "email" | "long" | "choice", label, required, options? }],
//     responses: [{ id, submittedAt, answers: { [fieldId]: string } }]
//   }]
// }
// Answers are keyed by field id, so two questions with the same wording never overwrite each other.

export const DATA_VERSION = 2;
export const FIELD_TYPES = ["short", "email", "long", "choice"];
export const FIELD_TYPE_LABELS = { short: "Short answer", email: "Email address", long: "Long answer", choice: "Choose one" };
export const DEFAULT_OPTIONS = ["Option 1", "Option 2", "Option 3"];
export const LIMITS = { title: 120, description: 400, label: 200, option: 100, options: 12, fields: 30, answer: 5000 };

/** Short random id, e.g. "k3f9x2a". */
export function newId(prefix = "") {
  return prefix + Math.random().toString(36).slice(2, 9);
}

/** A new question of the given type. */
export function newField(type) {
  if (!FIELD_TYPES.includes(type)) throw new Error(`Unknown field type: ${type}`);
  const field = { id: newId("q"), type, label: FIELD_TYPE_LABELS[type], required: true };
  if (type === "choice") field.options = [...DEFAULT_OPTIONS];
  return field;
}

/** A new, empty draft form. */
export function newForm(now = new Date()) {
  const stamp = now.toISOString();
  return {
    id: newId("f"),
    title: "Untitled form",
    description: "Add a sentence to help people get started.",
    icon: "spark",
    colour: "peach",
    status: "draft",
    createdAt: stamp,
    updatedAt: stamp,
    fields: [{ ...newField("short"), label: "Your name" }],
    responses: [],
  };
}

const ago = (now, minutes) => new Date(now.getTime() - minutes * 60_000).toISOString();

/** Example workspace shown on first visit. Dates are relative to `now`, so they never look stale. */
export function createSeed(now = new Date()) {
  const field = (id, type, label, extra = {}) => ({ id, type, label, required: true, ...extra });
  return {
    version: DATA_VERSION,
    user: { name: "Alex Morgan", email: "alex@example.com" },
    forms: [
      {
        id: "f1", title: "New client project brief", description: "A few details to help us make something good together.",
        icon: "spark", colour: "peach", status: "published", createdAt: ago(now, 60 * 24 * 6), updatedAt: ago(now, 5),
        fields: [field("q1", "short", "Your name"), field("q2", "email", "Work email"), field("q3", "long", "Tell us a little about your project")],
        responses: [
          { id: "r1", submittedAt: ago(now, 95), answers: { q1: "Jamie Lee", q2: "jamie@studio.example", q3: "We are refreshing our brand and need a flexible site." } },
          { id: "r2", submittedAt: ago(now, 60 * 20), answers: { q1: "Sam Rivera", q2: "sam@fieldnotes.example", q3: "Looking for a thoughtful launch page for a new product." } },
        ],
      },
      {
        id: "f2", title: "Friday team pulse", description: "A quick check-in to end the week.",
        icon: "pulse", colour: "green", status: "published", createdAt: ago(now, 60 * 24 * 10), updatedAt: ago(now, 60 * 24),
        fields: [field("q1", "choice", "How did this week feel?", { options: ["Great", "A good week", "Could be better"] }), field("q2", "long", "One thing we can improve", { required: false })],
        responses: [{ id: "r1", submittedAt: ago(now, 180), answers: { q1: "A good week", q2: "More focus time, please." } }],
      },
      {
        id: "f3", title: "Workshop RSVP", description: "Join us for a hands-on afternoon.",
        icon: "calendar", colour: "lilac", status: "draft", createdAt: ago(now, 60 * 24 * 5), updatedAt: ago(now, 60 * 24 * 5),
        fields: [field("q1", "short", "Name"), field("q2", "email", "Email address")],
        responses: [],
      },
      {
        id: "f4", title: "Website feedback", description: "Help us make the next version clearer.",
        icon: "chat", colour: "yellow", status: "published", createdAt: ago(now, 60 * 24 * 9), updatedAt: ago(now, 60 * 24 * 8),
        fields: [field("q1", "long", "What brought you here today?"), field("q2", "choice", "Did you find what you needed?", { options: ["Yes", "Partly", "Not yet"] })],
        responses: [],
      },
    ],
  };
}

/** Checks that stored data has the expected shape; anything else falls back to the seed. */
export function isValidWorkspace(data) {
  return Boolean(
    data && data.version === DATA_VERSION && data.user && typeof data.user.name === "string" && Array.isArray(data.forms) &&
      data.forms.every((f) => f && typeof f.id === "string" && Array.isArray(f.fields) && Array.isArray(f.responses)),
  );
}

/** Parses saved JSON. Invalid or old data returns a fresh seed. */
export function parseWorkspace(json, now = new Date()) {
  try {
    const data = JSON.parse(json);
    return isValidWorkspace(data) ? data : createSeed(now);
  } catch {
    return createSeed(now);
  }
}

/** Counts across the workspace. */
export function workspaceStats(forms) {
  return {
    responses: forms.reduce((n, f) => n + f.responses.length, 0),
    published: forms.filter((f) => f.status === "published").length,
    drafts: forms.filter((f) => f.status === "draft").length,
  };
}

/** Forms matching a status filter ("all" | "published" | "draft") and a search term. */
export function filterForms(forms, status, term) {
  const q = term.trim().toLowerCase();
  return forms.filter((f) => (status === "all" || f.status === status) && (!q || f.title.toLowerCase().includes(q)));
}

/** Keeps only the fields that belong to the form and trims answers to a safe length. */
export function cleanAnswers(form, raw) {
  const answers = {};
  for (const field of form.fields) {
    const value = String(raw[field.id] ?? "").trim().slice(0, LIMITS.answer);
    if (field.type === "choice" && value && !(field.options || []).includes(value)) continue;
    answers[field.id] = value;
  }
  return answers;
}

/** Validates answers against the form. Returns { fieldId: message } for each problem. */
export function validateAnswers(form, answers) {
  const errors = {};
  for (const field of form.fields) {
    const value = answers[field.id] ?? "";
    if (field.required && !value) errors[field.id] = field.type === "choice" ? "Choose an answer." : "This question needs an answer.";
    else if (field.type === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors[field.id] = "Enter an email address like name@example.com.";
  }
  return errors;
}

/** Spreadsheet-safe CSV cell: quoted, quotes doubled, and formula characters neutralised. */
export function csvCell(value) {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

/**
 * Builds a CSV of a form's responses. Columns follow the current questions; labels that repeat
 * get a number so every column header is unique. Answers to deleted questions are left out.
 */
export function responsesToCsv(form) {
  const seen = new Map();
  const headers = form.fields.map((f) => {
    const base = f.label.trim() || FIELD_TYPE_LABELS[f.type];
    const n = (seen.get(base) || 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : `${base} (${n})`;
  });
  const rows = [["Submitted (UTC)", ...headers]];
  for (const r of form.responses) {
    const when = r.submittedAt ? r.submittedAt.slice(0, 16).replace("T", " ") : "";
    rows.push([when, ...form.fields.map((f) => r.answers[f.id] ?? "")]);
  }
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}

/** File-name friendly version of a title. */
export function slugify(text) {
  return String(text).toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_-]+/g, "-").slice(0, 50) || "form";
}

/** "Just now", "5 minutes ago", "Yesterday", "Nov 28"… for display. */
export function relativeTime(iso, now = new Date()) {
  if (!iso) return "";
  const then = new Date(iso);
  const minutes = Math.round((now - then) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  const sameDay = then.toDateString() === now.toDateString();
  if (sameDay) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (then.toDateString() === yesterday.toDateString()) return "Yesterday";
  return then.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(then.getFullYear() !== now.getFullYear() && { year: "numeric" }) });
}

/** Full date and time for a response, e.g. "Dec 3, 2026, 10:42 AM". */
export function fullDateTime(iso) {
  return iso ? new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) : "";
}

/** "Good morning" / "Good afternoon" / "Good evening". */
export function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

/** Initials for the account button, e.g. "AM". */
export function initials(name) {
  return name.trim().split(/\s+/).map((w) => w[0] || "").join("").slice(0, 2).toUpperCase() || "M";
}

/** Escapes text for use inside HTML (element content and quoted attributes). */
export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
