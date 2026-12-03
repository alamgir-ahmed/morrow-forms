// Signed-in workspace: shell, overview, form library, all responses and settings.

import { esc, fullDateTime, greeting, initials, relativeTime, workspaceStats } from "../data.js";
import { icon } from "../icons.js";
import { href } from "../router.js";
import { brand } from "./landing.js";

const NAV = [
  ["overview", href.overview, "home", "Overview"],
  ["forms", href.forms, "forms", "My forms"],
  ["responses", href.responses, "inbox", "Responses"],
  ["settings", href.settings, "settings", "Settings"],
];

/** Which sidebar item is current for a route. */
function section(routeName) {
  if (routeName === "builder") return "forms";
  if (routeName === "form-responses") return "responses";
  return routeName;
}

export function shell(state, routeName, content) {
  const current = section(routeName);
  return `
  <div class="workspace">
    <a class="skip-link" href="#main" data-action="skip">Skip to main content</a>
    <header class="appbar">
      <a href="${href.overview}" class="brand">${brand()}</a>
      <div class="appbar-right">
        <button type="button" class="btn btn-soft" data-action="help">${icon("help", "icon icon-sm")} Help</button>
        <a class="user-pill" href="${href.settings}" aria-label="${esc(initials(state.user.name))}: account settings">${esc(initials(state.user.name))}</a>
      </div>
    </header>
    <div class="app-shell">
      <nav class="sidebar" aria-label="Workspace">
        <p class="side-label">Workspace</p>
        ${NAV.map(([id, link, ico, label]) => `<a class="side-link${current === id ? " active" : ""}" href="${link}"${current === id ? ' aria-current="page"' : ""}><span class="side-icon">${icon(ico)}</span>${label}</a>`).join("")}
        <p class="side-bottom">A little more room to ask.<br><span class="side-plan">Morrow Free</span></p>
      </nav>
      <main id="main" class="main" tabindex="-1">${content}</main>
    </div>
  </div>`;
}

const pageHead = (kicker, title, sub, actions = "") => `
  <div class="page-head">
    <div>
      ${kicker}
      <h1 tabindex="-1">${title}</h1>
      ${sub ? `<p class="page-sub">${sub}</p>` : ""}
    </div>
    ${actions ? `<div class="page-actions">${actions}</div>` : ""}
  </div>`;

const newFormButton = `<button type="button" class="btn btn-dark" data-action="new-form">${icon("plus", "icon icon-sm")} New form</button>`;

/** One row in a form list. */
export function formRows(forms, now = new Date()) {
  if (!forms.length) {
    return `<div class="blank-state"><div class="big-icon">${icon("spark", "icon icon-lg")}</div><h3>No forms match</h3><p>Try another search, or make a new form.</p><button type="button" class="btn btn-dark" data-action="new-form">Create a form</button></div>`;
  }
  return `<ul class="form-list">${forms
    .map((f) => {
      const n = f.responses.length;
      return `<li class="form-row">
        <a class="form-name" href="${href.builder(f.id)}"><span class="form-thumb ${esc(f.colour)}">${icon(f.icon)}</span><span>${esc(f.title)}</span></a>
        <span class="status${f.status === "draft" ? " draft" : ""}">${f.status === "draft" ? "Draft" : "Published"}</span>
        <a class="row-link" href="${href.formResponses(f.id)}" aria-label="${n} ${n === 1 ? "response" : "responses"} to ${esc(f.title)}">${n} ${n === 1 ? "response" : "responses"}</a>
        <span class="row-muted hide-mobile">${esc(relativeTime(f.updatedAt, now))}</span>
      </li>`;
    })
    .join("")}</ul>`;
}

const searchBox = (term) => `
  <div class="search-wrap">
    ${icon("search", "icon icon-sm search-icon")}
    <input class="search" id="search" type="search" placeholder="Find a form" value="${esc(term)}" aria-label="Search forms by title" autocomplete="off">
  </div>`;

export function overviewView(state, ui, shown, now = new Date()) {
  const stats = workspaceStats(state.forms);
  const first = state.user.name.split(" ")[0];
  const today = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const hour = now.getHours();
  return `
    ${pageHead(`<p class="page-kicker">${today}</p>`, `${greeting(now)}, ${esc(first)} <span class="greeting-icon">${icon(hour >= 6 && hour < 18 ? "sun" : "moon")}</span>`, "A little clarity goes a long way. Here's your workspace.", newFormButton)}
    <div class="dashboard-top">
      <div class="welcome-card">
        <div class="welcome-art">${icon("spark", "icon icon-xl")}</div>
        <h2>Make room for a good question.</h2>
        <p>Start with a blank page or keep the momentum going.</p>
        <button type="button" class="btn btn-dark" data-action="new-form">Create a form ${icon("arrowUpRight", "icon icon-sm")}</button>
      </div>
      <div class="metric-card">
        <p class="metric-title">All-time responses</p>
        <p class="metric-num">${stats.responses}</p>
        <p class="metric-trend">Across ${stats.published} published ${stats.published === 1 ? "form" : "forms"}</p>
      </div>
    </div>
    <section class="table-card" aria-labelledby="list-title">
      <div class="table-head">
        <h2 id="list-title">Your forms <span class="count">(${state.forms.length})</span></h2>
        ${searchBox(ui.search)}
      </div>
      <div id="form-list" aria-live="polite">${formRows(shown, now)}</div>
    </section>`;
}

export function formsView(state, ui, shown, now = new Date()) {
  const tabs = [["all", "All forms"], ["published", "Published"], ["draft", "Draft"]];
  const label = tabs.find(([id]) => id === ui.status)[1];
  return `
    ${pageHead('<p class="page-kicker">Your workspace</p>', "My forms", "Every question you're asking, all in one place.", newFormButton)}
    <div class="filter-tabs" role="group" aria-label="Show forms">
      ${tabs.map(([id, text]) => `<button type="button" class="tab${ui.status === id ? " active" : ""}" data-status="${id}" aria-pressed="${ui.status === id}">${text}</button>`).join("")}
    </div>
    <section class="table-card" aria-labelledby="list-title">
      <div class="table-head">
        <h2 id="list-title">${label} <span class="count" id="list-count">(${shown.length})</span></h2>
        ${searchBox(ui.search)}
      </div>
      <div id="form-list" aria-live="polite">${formRows(shown, now)}</div>
    </section>`;
}

/** One response card. Labels come from the form's current questions. */
export function responseCard(form, response, heading, level = 3) {
  const rows = form.fields
    .map((f) => `<div class="answer"><dt>${esc(f.label)}</dt><dd>${esc(response.answers[f.id] || "—")}</dd></div>`)
    .join("");
  return `<article class="response-card">
    <div class="response-card-head"><h${level} class="response-heading">${heading}</h${level}><time datetime="${esc(response.submittedAt)}">${esc(fullDateTime(response.submittedAt))}</time></div>
    <dl>${rows}</dl>
  </article>`;
}

export function responsesView(state) {
  const stats = workspaceStats(state.forms);
  const withAnswers = state.forms.filter((f) => f.responses.length);
  const groups = withAnswers.length
    ? withAnswers
        .map((f) => `
        <section class="response-group" aria-labelledby="g-${esc(f.id)}">
          <div class="group-head">
            <h2 id="g-${esc(f.id)}">${esc(f.title)} <span class="count">· ${f.responses.length} ${f.responses.length === 1 ? "answer" : "answers"}</span></h2>
            <a class="text-link" href="${href.formResponses(f.id)}">Open and export</a>
          </div>
          ${f.responses.slice(0, 2).map((r) => responseCard(f, r, "Response")).join("")}
          ${f.responses.length > 2 ? `<a class="more-link" href="${href.formResponses(f.id)}">See all ${f.responses.length} responses</a>` : ""}
        </section>`)
        .join("")
    : `<div class="empty-responses">No responses yet. Publish a form and share its link to begin collecting answers.</div>`;
  return `
    ${pageHead('<p class="page-kicker">A little listening</p>', "Responses", "All the answers your forms have collected.")}
    <div class="responses-grid">
      <div class="response-stat"><p>Total answers</p><strong>${stats.responses}</strong></div>
      <div class="response-stat"><p>Published forms</p><strong>${stats.published}</strong></div>
      <div class="response-stat"><p>Forms in draft</p><strong>${stats.drafts}</strong></div>
    </div>
    ${groups}`;
}

export function formResponsesView(form) {
  const n = form.responses.length;
  return `
    ${pageHead(`<a class="back-link" href="${href.responses}">${icon("arrowLeft", "icon icon-sm")} All responses</a>`, esc(form.title), `${n} ${n === 1 ? "answer" : "answers"} collected · <a class="text-link" href="${href.builder(form.id)}">Edit form</a>`,
      `<button type="button" class="btn btn-soft" data-action="export"${n ? "" : " disabled"}>${icon("download", "icon icon-sm")} Download CSV</button>`)}
    ${n ? form.responses.map((r, i) => responseCard(form, r, `Response ${n - i}`, 2)).join("") : `<div class="empty-responses">No answers yet. ${form.status === "published" ? "Share your form link and check back soon." : "Publish the form to start collecting answers."}</div>`}`;
}

export function settingsView(state) {
  return `
    ${pageHead('<p class="page-kicker">Your space, your way</p>', "Settings", "Keep your workspace details up to date.")}
    <div class="settings-card">
      <div class="setting-row"><div><strong>Your name</strong><span>How we say hello</span></div><button type="button" class="btn btn-soft" data-action="edit-name">${esc(state.user.name)} <span class="sr-only">— change your name</span></button></div>
      <div class="setting-row"><div><strong>Email address</strong><span>Used for your account in this demo</span></div><span class="setting-value">${esc(state.user.email)}</span></div>
      <div class="setting-row"><div><strong>Your plan</strong><span>All core building tools included</span></div><span class="status">Morrow Free</span></div>
      <div class="setting-row"><div><strong>Demo data</strong><span>Everything is saved only in this browser.</span></div><button type="button" class="btn btn-soft" data-action="reset">Reset workspace</button></div>
      <div class="setting-row"><div><strong>Sign out</strong><span>Return to the Morrow welcome page</span></div><button type="button" class="btn btn-soft" data-action="signout">Sign out</button></div>
    </div>`;
}

export function notFoundView() {
  return `${pageHead("", "We couldn't find that page", "It may have been a form that was deleted.", `<a class="btn btn-dark" href="${href.overview}">Back to overview</a>`)}`;
}
