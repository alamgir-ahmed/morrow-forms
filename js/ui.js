// Shared UI helpers: the dialog, the toast message and focus handling.

import { icon } from "./icons.js";

const dialog = document.querySelector("#dialog");
const toastEl = document.querySelector("#toast");

/**
 * Opens the shared <dialog>. `body` and `actions` are HTML strings built from escaped values.
 * Native showModal() traps focus, closes on Escape and returns focus to the opener.
 */
export function openDialog(title, body, actions) {
  dialog.innerHTML = `
    <div class="dialog-head">
      <h2 id="dialog-title">${title}</h2>
      <button type="button" class="dialog-close" data-action="close-dialog" aria-label="Close">${icon("close")}</button>
    </div>
    ${body}
    <div class="dialog-actions">${actions}</div>`;
  dialog.showModal();
  const first = dialog.querySelector("[autofocus], input, textarea, select") || dialog.querySelector(".dialog-actions .btn-dark, .dialog-actions button");
  first?.focus();
}

export function closeDialog() {
  if (dialog.open) dialog.close();
}

export function isDialogOpen() {
  return dialog.open;
}

let toastTimer;
/** Short status message, announced to screen readers through role="status". */
export function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2800);
}

/** Moves focus to the first selector in `selector` (a comma list, in priority order) that matches; optionally selects its text. */
export function focusSoon(selector, select = false) {
  requestAnimationFrame(() => {
    // Try each selector in order (querySelector with a list would return the first in document order).
    const el = selector.split(",").map((s) => document.querySelector(s.trim())).find(Boolean);
    if (!el) return;
    el.focus({ preventScroll: el.matches("h1, main") });
    if (select && typeof el.select === "function") el.select();
  });
}

/** Triggers a file download of `text`. */
export function downloadText(text, filename, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
