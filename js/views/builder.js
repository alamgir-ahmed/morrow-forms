// Form builder: questions on the left, a live (non-interactive) preview on the right.

import { esc, FIELD_TYPE_LABELS, LIMITS, relativeTime } from "../data.js";
import { FIELD_ICONS, icon } from "../icons.js";
import { href } from "../router.js";
import { formCanvas } from "./public.js";

function fieldItem(field, index, total) {
  const n = index + 1;
  const typeLabel = FIELD_TYPE_LABELS[field.type];
  const options = field.type === "choice"
    ? `<div class="field-options-edit">
        <label class="mini-field-label" for="opts-${field.id}">Answer options <span class="hint">(one per line)</span></label>
        <textarea id="opts-${field.id}" class="dialog-input options-input" data-options="${field.id}" rows="${Math.max(3, field.options.length)}">${esc(field.options.join("\n"))}</textarea>
      </div>`
    : "";
  return `
  <li class="field-item" data-field-id="${field.id}">
    <div class="field-main">
      <span class="field-type" title="${typeLabel}">${icon(FIELD_ICONS[field.type])}</span>
      <label class="sr-only" for="label-${field.id}">Question ${n} (${typeLabel})</label>
      <input class="field-label" id="label-${field.id}" data-label="${field.id}" value="${esc(field.label)}" maxlength="${LIMITS.label}">
      <div class="field-tools">
        <button type="button" class="icon-btn" data-action="move-up" data-id="${field.id}" aria-label="Move question ${n} up"${index === 0 ? " disabled" : ""}>${icon("arrowUp", "icon icon-sm")}</button>
        <button type="button" class="icon-btn" data-action="move-down" data-id="${field.id}" aria-label="Move question ${n} down"${index === total - 1 ? " disabled" : ""}>${icon("arrowDown", "icon icon-sm")}</button>
        <button type="button" class="icon-btn" data-action="remove-field" data-id="${field.id}" aria-label="Remove question ${n}: ${esc(field.label)}">${icon("trash", "icon icon-sm")}</button>
      </div>
    </div>
    <div class="field-extra">
      <label class="check"><input type="checkbox" data-required="${field.id}"${field.required ? " checked" : ""}> Required</label>
      <span class="field-type-name">${typeLabel}</span>
    </div>
    ${options}
  </li>`;
}

export function builderView(form, now = new Date()) {
  const published = form.status === "published";
  return `
  <div class="page-head">
    <div>
      <a class="back-link" href="${href.forms}">${icon("arrowLeft", "icon icon-sm")} My forms</a>
      <h1 tabindex="-1" id="builder-title">${esc(form.title)}</h1>
      <p class="page-sub" id="builder-sub">${published ? "Published" : "Draft"} · Edited ${esc(relativeTime(form.updatedAt, now).toLowerCase())}</p>
    </div>
    <div class="page-actions">
      <a class="btn btn-soft" href="${href.preview(form.id)}" target="_blank" rel="noopener">${icon("eye", "icon icon-sm")} Preview<span class="sr-only"> (opens in a new tab)</span></a>
      <button type="button" class="btn btn-dark" data-action="publish">${published ? `${icon("link", "icon icon-sm")} Share form` : `Publish form ${icon("arrowUpRight", "icon icon-sm")}`}</button>
    </div>
  </div>

  <div class="builder-layout">
    <section class="builder-panel" aria-labelledby="questions-title">
      <div class="panel-head"><h2 id="questions-title">Questions</h2><span class="panel-count" id="field-count">${form.fields.length} ${form.fields.length === 1 ? "question" : "questions"}</span></div>
      <ol class="field-list">${form.fields.map((f, i) => fieldItem(f, i, form.fields.length)).join("")}</ol>
      <button type="button" class="add-field" data-action="add-field"${form.fields.length >= LIMITS.fields ? " disabled" : ""}>${icon("plus", "icon icon-sm")} Add a question</button>

      <hr class="panel-rule">
      <label class="dialog-label" for="title-edit">Form title</label>
      <input class="dialog-input" id="title-edit" value="${esc(form.title)}" maxlength="${LIMITS.title}">
      <label class="dialog-label" for="desc-edit">A short introduction</label>
      <textarea class="dialog-input" id="desc-edit" rows="3" maxlength="${LIMITS.description}">${esc(form.description)}</textarea>

      <hr class="panel-rule">
      <h2 class="panel-subtitle">Form status</h2>
      <p class="panel-note">${published ? "Published: anyone with the link can answer in this browser demo." : "Draft: the share link shows “not accepting responses” until you publish."}</p>
      <div class="panel-buttons">
        ${published ? '<button type="button" class="btn btn-soft" data-action="unpublish">Stop accepting responses</button>' : ""}
        <button type="button" class="btn btn-soft btn-danger" data-action="delete-form">${icon("trash", "icon icon-sm")} Delete form</button>
      </div>
    </section>

    <section class="canvas-panel" aria-labelledby="preview-label">
      <div class="canvas-top"><h2 id="preview-label">Live preview</h2><span>${published ? "Published" : "Draft"}</span></div>
      <div id="live-preview" inert>${formCanvas(form, "static")}</div>
    </section>
  </div>`;
}
