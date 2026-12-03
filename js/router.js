// Hash-based routes, so the app works on any static host and links can be shared.
//
//   (empty)                  landing page, or the overview when signed in
//   #how, #features          landing page sections
//   #/overview               workspace overview
//   #/forms                  form library
//   #/forms/<id>             form builder
//   #/forms/<id>/responses   one form's responses
//   #/responses              all responses
//   #/settings               settings
//   #form/<id>               public form (respondents)
//   #preview/<id>            owner preview: nothing is saved

export const LANDING_SECTIONS = ["how", "features"];

export function parseRoute(hash) {
  const h = decodeURIComponent(String(hash || "").replace(/^#/, ""));
  if (!h) return { name: "root" };
  if (LANDING_SECTIONS.includes(h)) return { name: "landing", section: h };
  let m;
  if ((m = h.match(/^form\/([\w-]+)$/))) return { name: "public", id: m[1] };
  if ((m = h.match(/^preview\/([\w-]+)$/))) return { name: "preview", id: m[1] };
  if (h === "/overview") return { name: "overview" };
  if (h === "/forms") return { name: "forms" };
  if ((m = h.match(/^\/forms\/([\w-]+)$/))) return { name: "builder", id: m[1] };
  if ((m = h.match(/^\/forms\/([\w-]+)\/responses$/))) return { name: "form-responses", id: m[1] };
  if (h === "/responses") return { name: "responses" };
  if (h === "/settings") return { name: "settings" };
  return { name: "not-found" };
}

export const href = {
  overview: "#/overview",
  forms: "#/forms",
  builder: (id) => `#/forms/${encodeURIComponent(id)}`,
  formResponses: (id) => `#/forms/${encodeURIComponent(id)}/responses`,
  responses: "#/responses",
  settings: "#/settings",
  publicForm: (id) => `#form/${encodeURIComponent(id)}`,
  preview: (id) => `#preview/${encodeURIComponent(id)}`,
};

/** Absolute URL of a hash route on this site (for share links). */
export function absolute(hashRoute) {
  return location.href.split("#")[0] + hashRoute;
}
