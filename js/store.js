// Browser-local persistence. This is a portfolio demo: the "account" and all forms and
// responses live in this browser's localStorage and never leave the device.

import { createSeed, parseWorkspace } from "./data.js";

const STORAGE_KEY = "morrow-workspace-v2";
const SIGNED_IN_KEY = "morrow-signed-in";

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage blocked (e.g. some private modes)
  }
}

export const store = {
  state: parseWorkspace(read(STORAGE_KEY)),

  /** Saves the workspace. Returns false if the browser refused (storage full or blocked). */
  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      return true;
    } catch {
      return false;
    }
  },

  /** Re-reads the workspace, e.g. after another tab changed it. */
  reload() {
    this.state = parseWorkspace(read(STORAGE_KEY));
  },

  findForm(id) {
    return this.state.forms.find((f) => f.id === id) || null;
  },

  /** Marks a form as just edited. */
  touch(form) {
    form.updatedAt = new Date().toISOString();
  },

  reset() {
    this.state = createSeed();
    return this.save();
  },

  isSignedIn() {
    return read(SIGNED_IN_KEY) === "yes";
  },

  setSignedIn(value) {
    try {
      if (value) localStorage.setItem(SIGNED_IN_KEY, "yes");
      else localStorage.removeItem(SIGNED_IN_KEY);
    } catch {
      /* storage blocked: the session simply won't persist */
    }
  },
};
