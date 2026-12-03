// Entry point: routing, rendering and user actions.

import { cleanAnswers, esc, filterForms, FIELD_TYPE_LABELS, LIMITS, newField, newForm, relativeTime, responsesToCsv, slugify, validateAnswers } from "./data.js";
import { FIELD_ICONS, FORM_COLOURS, FORM_ICONS, icon } from "./icons.js";
import { absolute, href, parseRoute } from "./router.js";
import { store } from "./store.js";
import { closeDialog, downloadText, focusSoon, isDialogOpen, openDialog, toast } from "./ui.js";
import { builderView } from "./views/builder.js";
import { landingView } from "./views/landing.js";
import { formCanvas, publicView, thankYouView } from "./views/public.js";
import { formResponsesView, formRows, formsView, notFoundView, overviewView, responsesView, settingsView, shell } from "./views/workspace.js";

const app = document.querySelector("#app");
const TITLE = "Morrow — Thoughtful forms, clearer answers";

/** View state that is not saved: search text and the status filter. */
const ui = { search: "", status: "all" };
let route = parseRoute(location.hash);
/** Element to focus after the next route change, instead of the page heading. */
let pendingFocus = null;

function save() {
  if (!store.save()) toast("Your browser couldn't save this change. Storage may be full or blocked.");
}

function go(hashRoute) {
  if (location.hash === hashRoute) render();
  else location.hash = hashRoute;
}

function shownForms() {
  return filterForms(store.state.forms, route.name === "overview" ? "all" : ui.status, ui.search);
}

/** Renders the current route. `focus` is a selector to focus afterwards (defaults to the page heading on navigation). */
function render({ focus } = {}) {
  const state = store.state;
  let title = TITLE;
  const r = route;

  if (r.name === "public" || r.name === "preview") {
    const form = store.findForm(r.id);
    app.innerHTML = publicView(form, r.name);
    title = form ? `${form.title} · Morrow` : "Form not available · Morrow";
  } else if (!store.isSignedIn()) {
    app.innerHTML = landingView();
    if (r.name !== "root" && r.name !== "landing") {
      // Workspace links need the demo account; show the landing page instead.
      history.replaceState(null, "", location.pathname + location.search);
      route = { name: "root" };
    }
  } else {
    let content;
    const name = r.name === "root" || r.name === "landing" ? "overview" : r.name;
    if (name === "overview") { content = overviewView(state, ui, shownForms()); title = "Overview · Morrow"; }
    else if (name === "forms") { content = formsView(state, ui, shownForms()); title = "My forms · Morrow"; }
    else if (name === "responses") { content = responsesView(state); title = "Responses · Morrow"; }
    else if (name === "settings") { content = settingsView(state); title = "Settings · Morrow"; }
    else if (name === "builder" || name === "form-responses") {
      const form = store.findForm(r.id);
      if (!form) { content = notFoundView(); title = "Not found · Morrow"; }
      else if (name === "builder") { content = builderView(form); title = `Edit “${form.title}” · Morrow`; }
      else { content = formResponsesView(form); title = `Responses: ${form.title} · Morrow`; }
    } else { content = notFoundView(); title = "Not found · Morrow"; }
    app.innerHTML = shell(state, name, content);
  }

  document.title = title;
  if (focus) focusSoon(focus);
}

/** Route change (link, Back/Forward): render, scroll to the top and move focus to the new heading. */
function onRouteChange() {
  const prev = route;
  route = parseRoute(location.hash);
  closeDialog();
  if (route.name === "landing" && prev.name !== "public" && document.querySelector(".landing") && !store.isSignedIn()) {
    document.getElementById(route.section)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    return;
  }
  ui.search = "";
  render();
  if (route.name === "landing") document.getElementById(route.section)?.scrollIntoView();
  else window.scrollTo(0, 0);
  focusSoon(pendingFocus || "main h1, main", Boolean(pendingFocus));
  pendingFocus = null;
}

/* ---------- Dialogs ---------- */

function authDialog(mode) {
  const signup = mode === "signup";
  openDialog(signup ? "Create your free workspace" : "Welcome back", `
    <p class="dialog-copy">${signup ? "Start with a calm little space for your questions." : "Your forms are right where you left them."} This demo keeps everything in your browser; no real account is created.</p>
    <form id="auth-form" novalidate>
      <label class="dialog-label" for="auth-name">Your name</label>
      <input id="auth-name" class="dialog-input" autocomplete="name" maxlength="80" placeholder="Alex Morgan" value="${signup ? "" : esc(store.state.user.name)}">
      <label class="dialog-label" for="auth-email">Email address</label>
      <input id="auth-email" type="email" class="dialog-input" autocomplete="email" maxlength="120" placeholder="you@example.com" value="${signup ? "" : esc(store.state.user.email)}" aria-describedby="auth-error" required>
      <p class="field-error" id="auth-error" hidden></p>
    </form>`,
  `<button type="button" class="btn btn-soft" data-action="close-dialog">Cancel</button><button type="submit" form="auth-form" class="btn btn-dark">${signup ? "Create workspace" : "Log in"}</button>`);
}

function addFieldDialog() {
  openDialog("Add a question", `
    <p class="dialog-copy">Choose the kind of answer you need.</p>
    <div class="field-options">
      ${Object.entries(FIELD_TYPE_LABELS).map(([type, label]) => `<button type="button" class="field-option" data-add-type="${type}">${icon(FIELD_ICONS[type], "icon icon-sm")} ${label}</button>`).join("")}
    </div>`,
  `<button type="button" class="btn btn-soft" data-action="close-dialog">Cancel</button>`);
}

function shareDialog(form) {
  const url = absolute(href.publicForm(form.id));
  openDialog("Your form is ready to share", `
    <p class="dialog-copy">Anyone with this link can send a response. In this demo, answers are saved in this browser only.</p>
    <label class="dialog-label" for="share-link">Share link</label>
    <input id="share-link" class="dialog-input" readonly value="${esc(url)}">`,
  `<a class="btn btn-soft" href="${esc(href.publicForm(form.id))}" target="_blank" rel="noopener">Open form<span class="sr-only"> (opens in a new tab)</span></a><button type="button" class="btn btn-dark" data-action="copy-link">${icon("link", "icon icon-sm")} Copy link</button>`);
}

function confirmDialog(title, text, confirmLabel, action, danger = false) {
  openDialog(esc(title), `<p class="dialog-copy">${esc(text)}</p>`,
    `<button type="button" class="btn btn-soft" data-action="close-dialog">Cancel</button><button type="button" class="btn ${danger ? "btn-danger-solid" : "btn-dark"}" data-action="${action}">${esc(confirmLabel)}</button>`);
}

/* ---------- Actions ---------- */

const currentForm = () => (route.name === "builder" || route.name === "form-responses" ? store.findForm(route.id) : null);

/** Re-renders only the builder's live preview and header text, so typing never loses focus. */
function refreshPreview(form) {
  const preview = document.querySelector("#live-preview");
  if (preview) preview.innerHTML = formCanvas(form, "static");
  const h1 = document.querySelector("#builder-title");
  if (h1) h1.textContent = form.title || "Untitled form";
  const sub = document.querySelector("#builder-sub");
  if (sub) sub.textContent = `${form.status === "published" ? "Published" : "Draft"} · Edited ${relativeTime(form.updatedAt).toLowerCase()}`;
  document.title = `Edit “${form.title}” · Morrow`;
}

const actions = {
  skip() { document.querySelector("#main")?.focus(); },
  start() { authDialog("signup"); },
  signin() { authDialog("signin"); },
  "close-dialog"() { closeDialog(); },
  help() {
    openDialog("A hand, when you need it", `<p class="dialog-copy">This portfolio demo keeps your work in this browser. Create a form, add questions, publish it, then open the share link to send a response. Nothing leaves this device.</p>`,
      `<button type="button" class="btn btn-dark" data-action="close-dialog">Got it</button>`);
  },
  "new-form"() {
    const form = newForm();
    const n = store.state.forms.length;
    form.icon = FORM_ICONS[n % FORM_ICONS.length];
    form.colour = FORM_COLOURS[n % FORM_COLOURS.length];
    store.state.forms.unshift(form);
    save();
    pendingFocus = "#title-edit";
    go(href.builder(form.id));
  },
  "add-field"() { addFieldDialog(); },
  "move-up"(btn) { moveField(btn.dataset.id, -1); },
  "move-down"(btn) { moveField(btn.dataset.id, 1); },
  "remove-field"(btn) {
    const form = currentForm();
    if (form.fields.length === 1) { toast("Keep at least one question in your form."); return; }
    const i = form.fields.findIndex((f) => f.id === btn.dataset.id);
    form.fields.splice(i, 1);
    store.touch(form); save();
    render({ focus: form.fields[i] ? `#label-${form.fields[i].id}` : "[data-action=add-field]" });
    toast("Question removed.");
  },
  publish() {
    const form = currentForm();
    if (form.status !== "published") { form.status = "published"; store.touch(form); save(); render(); toast("Your form is published."); }
    shareDialog(form);
  },
  unpublish() {
    const form = currentForm();
    form.status = "draft"; store.touch(form); save();
    render({ focus: "[data-action=publish]" });
    toast("The form is a draft again. Its link no longer accepts responses.");
  },
  "delete-form"() {
    const form = currentForm();
    const n = form.responses.length;
    confirmDialog(`Delete “${form.title}”?`, `This removes the form${n ? ` and its ${n} ${n === 1 ? "response" : "responses"}` : ""} from this browser. It can't be undone.`, "Delete form", "confirm-delete", true);
  },
  "confirm-delete"() {
    const form = currentForm();
    store.state.forms = store.state.forms.filter((f) => f.id !== form.id);
    save(); closeDialog();
    go(href.forms);
    toast("Form deleted.");
  },
  "copy-link"() {
    const input = document.querySelector("#share-link");
    input.select();
    (navigator.clipboard?.writeText(input.value) ?? Promise.reject())
      .then(() => toast("Link copied."))
      .catch(() => toast("Press Ctrl+C (or ⌘C) to copy the selected link."));
  },
  export() {
    const form = currentForm();
    const date = new Date().toISOString().slice(0, 10);
    // The BOM helps spreadsheet apps read the file as UTF-8.
    downloadText("﻿" + responsesToCsv(form), `morrow-${slugify(form.title)}-responses-${date}.csv`, "text/csv;charset=utf-8");
    toast("CSV downloaded.");
  },
  "edit-name"() {
    openDialog("Update your name", `<form id="name-form" novalidate><label class="dialog-label" for="name-input">Name</label><input id="name-input" class="dialog-input" autocomplete="name" maxlength="80" value="${esc(store.state.user.name)}"></form>`,
      `<button type="button" class="btn btn-soft" data-action="close-dialog">Cancel</button><button type="submit" form="name-form" class="btn btn-dark">Save</button>`);
  },
  reset() { confirmDialog("Reset this demo workspace?", "This restores the example forms and removes the forms and answers you made here.", "Reset workspace", "confirm-reset", true); },
  "confirm-reset"() {
    store.reset(); closeDialog();
    ui.search = ""; ui.status = "all";
    go(href.overview);
    toast("Demo workspace restored.");
  },
  signout() {
    store.setSignedIn(false);
    history.pushState(null, "", location.pathname + location.search);
    route = parseRoute("");
    render();
    window.scrollTo(0, 0);
    focusSoon("main");
    toast("You're signed out.");
  },
  "answer-again"() { render({ focus: "main h1" }); },
};

function moveField(id, delta) {
  const form = currentForm();
  const i = form.fields.findIndex((f) => f.id === id);
  const j = i + delta;
  if (j < 0 || j >= form.fields.length) return;
  [form.fields[i], form.fields[j]] = [form.fields[j], form.fields[i]];
  store.touch(form); save();
  // Keep focus on the same control so keyboard users can keep moving the question.
  const edge = delta < 0 ? j === 0 : j === form.fields.length - 1;
  render({ focus: `[data-action=${edge ? (delta < 0 ? "move-down" : "move-up") : delta < 0 ? "move-up" : "move-down"}][data-id="${id}"]` });
}

/* ---------- Events ---------- */

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action], [data-status], [data-add-type]");
  if (!el || el.disabled) return;
  if (el.dataset.status) {
    ui.status = el.dataset.status;
    render({ focus: `[data-status="${ui.status}"]` });
    return;
  }
  if (el.dataset.addType) {
    const form = currentForm();
    if (form.fields.length >= LIMITS.fields) return;
    const field = newField(el.dataset.addType);
    form.fields.push(field);
    store.touch(form); save(); closeDialog();
    render({ focus: `#label-${field.id}` });
    toast(`${FIELD_TYPE_LABELS[field.type]} question added.`);
    return;
  }
  const fn = actions[el.dataset.action];
  if (fn) { e.preventDefault(); fn(el); }
});

document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.id === "search") {
    ui.search = t.value;
    const list = document.querySelector("#form-list");
    const shown = shownForms();
    if (list) list.innerHTML = formRows(shown);
    const count = document.querySelector("#list-count");
    if (count) count.textContent = `(${shown.length})`;
    return;
  }
  const form = currentForm();
  if (!form) return;
  if (t.id === "title-edit") form.title = t.value.slice(0, LIMITS.title);
  else if (t.id === "desc-edit") form.description = t.value.slice(0, LIMITS.description);
  else if (t.dataset.label) form.fields.find((f) => f.id === t.dataset.label).label = t.value.slice(0, LIMITS.label);
  else if (t.dataset.options) {
    const opts = [...new Set(t.value.split("\n").map((o) => o.trim().slice(0, LIMITS.option)).filter(Boolean))].slice(0, LIMITS.options);
    form.fields.find((f) => f.id === t.dataset.options).options = opts;
  } else return;
  store.touch(form); save();
  refreshPreview(form);
});

document.addEventListener("change", (e) => {
  // Checkboxes fire "change" (and "input" in modern browsers); handle both safely.
  const t = e.target;
  if (!t.dataset?.required) return;
  const form = currentForm();
  if (!form) return;
  form.fields.find((f) => f.id === t.dataset.required).required = t.checked;
  store.touch(form); save();
  refreshPreview(form);
});

document.addEventListener("submit", (e) => {
  const f = e.target;
  if (f.id === "auth-form") {
    e.preventDefault();
    const email = f.querySelector("#auth-email").value.trim();
    const name = f.querySelector("#auth-name").value.trim() || "Alex Morgan";
    const error = f.querySelector("#auth-error");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      error.textContent = "Enter an email address like name@example.com.";
      error.hidden = false;
      f.querySelector("#auth-email").setAttribute("aria-invalid", "true");
      f.querySelector("#auth-email").focus();
      return;
    }
    store.state.user = { name: name.slice(0, 80), email: email.slice(0, 120) };
    save(); store.setSignedIn(true); closeDialog();
    go(href.overview);
    toast("Your workspace is ready.");
    return;
  }
  if (f.id === "name-form") {
    e.preventDefault();
    const name = f.querySelector("#name-input").value.trim();
    if (name) { store.state.user.name = name.slice(0, 80); save(); }
    closeDialog();
    render({ focus: "[data-action=edit-name]" });
    toast("Your name is updated.");
    return;
  }
  if (f.matches(".public-form-body")) {
    e.preventDefault();
    const form = store.findForm(f.dataset.form);
    const mode = f.dataset.mode;
    if (!form || (mode === "public" && form.status !== "published")) { render(); return; }
    const answers = cleanAnswers(form, Object.fromEntries(new FormData(f)));
    const errors = validateAnswers(form, answers);
    for (const field of form.fields) {
      const msg = f.querySelector(`#err-${field.id}`);
      const input = f.querySelector(`#field-${field.id}`);
      msg.textContent = errors[field.id] || "";
      msg.hidden = !errors[field.id];
      if (errors[field.id]) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
    const firstError = form.fields.find((field) => errors[field.id]);
    if (firstError) { f.querySelector(`#field-${firstError.id}`).focus(); return; }
    if (mode === "public") {
      form.responses.unshift({ id: "r" + Date.now().toString(36), submittedAt: new Date().toISOString(), answers });
      save();
    }
    app.innerHTML = thankYouView(form, mode);
    focusSoon("main h1");
  }
});

// Escape closes the dialog natively; clicking the backdrop closes it too.
document.querySelector("#dialog").addEventListener("click", (e) => {
  if (e.target === e.currentTarget && isDialogOpen()) closeDialog();
});

window.addEventListener("hashchange", onRouteChange);
// Answers and forms can change in another tab (e.g. a response sent from the share link).
// Without this, an older copy in this tab could overwrite the new answer on its next save.
window.addEventListener("storage", (e) => {
  if (!e.key || !e.key.startsWith("morrow")) return;
  store.reload();
  const typing = document.activeElement?.matches("input, textarea, select") && app.contains(document.activeElement);
  if (route.name === "public" || route.name === "preview" || typing || isDialogOpen()) return;
  render();
});

render();
if (route.name === "landing") document.getElementById(route.section)?.scrollIntoView();
