// The form as respondents see it, plus the static copy used in the builder's live preview.

import { esc, LIMITS } from "../data.js";
import { icon } from "../icons.js";
import { brand } from "./landing.js";

/** Input markup for one question. In "static" mode the controls are only a picture of the form. */
function control(field, mode) {
  const id = `field-${field.id}`;
  const err = `err-${field.id}`;
  const common = `id="${id}" name="${field.id}"${field.required ? " required" : ""} aria-describedby="${err}"${mode === "static" ? " disabled" : ""}`;
  if (field.type === "long") return `<textarea ${common} maxlength="${LIMITS.answer}" placeholder="Write your answer here…"></textarea>`;
  if (field.type === "choice") {
    const options = field.options.length ? field.options : ["(no options yet)"];
    return `<select ${common}><option value="">Choose an answer…</option>${options.map((o) => `<option>${esc(o)}</option>`).join("")}</select>`;
  }
  const type = field.type === "email" ? "email" : "text";
  const extra = field.type === "email" ? ' autocomplete="email" inputmode="email"' : field.label.toLowerCase().includes("name") ? ' autocomplete="name"' : "";
  return `<input ${common} type="${type}" maxlength="500"${extra} placeholder="${field.type === "email" ? "you@example.com" : "Your answer"}">`;
}

/**
 * The form card. mode: "static" (builder preview, not submittable), "public" (saves answers)
 * or "preview" (owner preview from the builder: behaves like the real form but saves nothing).
 */
export function formCanvas(form, mode) {
  const heading = mode === "static" ? "h3" : "h1";
  const fields = form.fields
    .map((f) => `
      <div class="builder-field">
        <label for="field-${f.id}">${esc(f.label)}${f.required ? "" : ' <span class="optional">(optional)</span>'}</label>
        ${control(f, mode)}
        <p class="field-error" id="err-${f.id}" hidden></p>
      </div>`)
    .join("");
  const body = mode === "static"
    ? `<div class="public-form-body">${fields}<span class="builder-submit">Send your answer &nbsp;→</span></div>`
    : `<form class="public-form-body" data-form="${esc(form.id)}" data-mode="${mode}" novalidate>${fields}<button class="builder-submit" type="submit">Send your answer &nbsp;→</button></form>`;
  return `
    <div class="form-canvas">
      <div class="public-brand">${brand()}</div>
      <${heading} class="form-title">${esc(form.title)}</${heading}>
      <p class="form-intro">${esc(form.description)}</p>
      ${body}
    </div>`;
}

const page = (inner, banner = "") => `<main id="main" class="public-form" tabindex="-1">${banner}${inner}<p class="public-foot">Made with Morrow · a portfolio demo: answers stay in this browser.</p></main>`;

const previewBanner = `<p class="preview-banner" role="note">${icon("eye", "icon icon-sm")} Preview: this is how respondents see your form. Answers sent here are not saved.</p>`;

export function publicView(form, mode) {
  if (!form) return page(`<div class="form-canvas message-card"><h1>This form isn't available.</h1><p>The link may be old, or the form was deleted. Ask the person who shared it for a new link.</p></div>`);
  if (mode === "public" && form.status !== "published") {
    return page(`<div class="form-canvas message-card"><h1>This form isn't accepting responses yet.</h1><p>It's still a draft. Please check back later, or ask the person who shared it.</p></div>`);
  }
  return page(formCanvas(form, mode), mode === "preview" ? previewBanner : "");
}

export function thankYouView(form, mode) {
  const saved = mode === "public";
  return page(`
    <div class="form-canvas message-card">
      <div class="thanks-icon">${icon("check", "icon icon-xl")}</div>
      <h1 tabindex="-1">Thanks for sharing.</h1>
      <p>${saved ? "Your answer is saved in this browser demo." : "This was a preview, so your answer was not saved."}</p>
      <button type="button" class="btn btn-dark" data-action="answer-again">Send another response</button>
    </div>`, saved ? "" : previewBanner);
}
