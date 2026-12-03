# Morrow Forms: portfolio case study

> **Self-initiated concept project** by Alamgir Ahmed. Morrow is not a real company. It has no clients, users, testimonials or business metrics, and none are claimed.

## 1. Product concept

**Morrow** is a lightweight form builder for freelancers, independent studios and small teams. It helps them ask clear questions, share a tidy form and keep the answers organized. Its promise: **Ask better. Hear more.**

**The problem.** Small teams need intake, feedback, RSVP and pulse-check forms. The tools they find tend to feel either too technical, or polished but loaded with usage limits and upgrade prompts. Morrow focuses on one narrow loop and makes it easy: **create → share → collect → review.**

Unlike Project 1, this is not a BEFORE/AFTER redesign. It is an original SaaS product concept, built from research through to a tested release.

## 2. Market and competitor research

Public product and pricing pages were checked on 3 December 2026. Plan details change over time.

| Product | Publicly described strengths | Opportunity for Morrow |
|---|---|---|
| Tally | Document-like editor, broad input blocks, logic, generous free tier | Keep the first use approachable, and make the form and its answers feel like one workspace |
| Typeform | Polished conversational forms, logic, integrations; plans tied to response counts | Keep create-share-review direct, with no plan comparison inside the core task |
| Fillout | Multi-page forms, logic, integrations, generous free tier | Win on a calmer, more focused first workflow rather than on breadth |

Sources: [Tally getting started](https://tally.so/help/get-started), [Tally features](https://tally.so/features), [Tally plans](https://tally.so/help/plans-and-pricing), [Typeform pricing](https://www.typeform.com/pricing), [Fillout pricing](https://support.fillout.com/pricing).

**Takeaway.** The category already has capable editors. A portfolio MVP should show a coherent product loop and a clear visual voice, not try to match every mature feature. No competitor logos, copy, screenshots or interface designs were reproduced.

## 3. Scope and journey

**Main journey.** Visitor → demo workspace → overview → new form → questions → preview → publish → share → respondent answers → owner reviews and exports.

**In scope:**

- marketing landing page;
- simulated sign-up and sign-in;
- overview dashboard;
- searchable, filterable form library;
- form builder with four question types, reordering, required/optional, and editable choice options;
- live preview and a draft preview page;
- publish and share;
- public form with inline validation;
- response inbox and per-form responses;
- CSV export;
- stop accepting responses, delete form;
- settings and demo reset.

**Deliberately out of scope:** real authentication, cloud storage, collaboration, payments, file uploads, conditional logic, integrations, email notifications and analytics. These need a backend and operational security, which a static demo cannot honestly provide.

## 4. Design system

- **Voice:** warm, calm, clear, quietly optimistic.
- **Palette:**
  - paper `#f7f7f2` and white surfaces;
  - deep green `#234a38` for primary actions;
  - leaf `#b8e5b0` for accents;
  - restrained coral and lilac in the illustrations;
  - text greys and greens tuned to meet WCAG AA contrast (`--muted #5f665b`, `--green-text #46704c`).
- **Typography:** Manrope for headings and DM Sans for interface text. Both are self-hosted, so the app makes no third-party font requests.
- **Layout:**
  - open landing page;
  - desktop: a compact sidebar, and a two-column builder with the questions next to a live preview;
  - mobile: bottom navigation, and the builder stacks to a single column with the questions first.
- **Icons:** a small original inline-SVG set.

## 5. Architecture

A static, client-only app built from ES modules, with no framework, build step or dependencies.

| Module | Responsibility |
|---|---|
| `js/data.js` | Pure data model: forms and fields with stable ids, seed data, validation, answer cleaning, CSV export. Unit-tested. |
| `js/store.js` | Versioned `localStorage` persistence. Reloads when another tab changes the data. |
| `js/router.js` | Hash routes for every screen, so Back/Forward, refresh and shared links all work |
| `js/views/*` | Landing, workspace (overview, forms, responses, settings), builder, public form |
| `js/main.js` | Rendering, focus management and every user action |

**Data model v2.** Answers are keyed by **field id**, not by question label. This lets two questions share a label, and renaming a question does not orphan its answers.

**Security headers** (`vercel.json`):

- a strict CSP with `'self'` only (no inline script or style, no third-party origins, `frame-ancestors 'none'`);
- `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options: DENY`.

**Production path.** Replace the simulated sign-in and `localStorage` with:

- an identity provider;
- an authenticated API;
- a database with per-account access control;
- server-side validation, rate limiting and a data-retention policy.

## 6. Continuation log: what was found and fixed

The project began as an untested MVP produced in an earlier session. Its own notes recorded that it had never been run in a real browser. I set it up locally, put it through browser QA and fixed what I found.

**Functional bugs in the original MVP:**

1. The web fonts were never loaded, so every heading fell back to a serif font.
2. Submitting the builder's preview form saved an empty response.
3. Draft (unpublished) forms could still be answered through their public link.
4. Two questions with the same label overwrote each other's answers.
5. Choice questions had hard-coded options, so the user could not edit them.
6. The greeting and dates were hard-coded, not computed.
7. "Make another response" sent respondents to the marketing home page.
8. The public form had no `<main>` landmark or page heading.
9. The success toast had no styling.
10. There were no URLs per screen (Back and refresh lost your place), and no way to delete a form.

**Accessibility problems:**

- about 40 text colours failed contrast;
- several inputs had no labels;
- focus was not moved on navigation;
- form errors were not shown or announced next to their fields.

**Fixes:**

- modular rewrite of the JavaScript;
- stable field ids;
- editable options;
- hash routing;
- delete and stop-accepting actions;
- inline validation with `aria-invalid` and per-field messages;
- skip links;
- focus management;
- `aria-current` and `aria-pressed`;
- an inert live preview;
- self-hosted fonts;
- a strict CSP;
- favicon and Open Graph image.

**Found during my own QA and fixed:**

- a risk of data loss when two tabs edited the same workspace (now reloaded through the `storage` event);
- heading-order and label-name mismatches flagged by axe;
- the builder panel truncating labels;
- preview overflow on mobile;
- a cropped forms table on tablets.

## 7. Testing results (local, 3 December 2026)

All results below come from runs I actually performed against a local server that sends the production headers.

| Check | Result |
|---|---|
| Unit tests (Node test runner) | **10 / 10 passed** |
| End-to-end checks (Playwright, Chromium) | **102 / 102 passed** |
| axe-core scans: landing, overview, library, builder, responses, settings, public form, thank-you page, dialogs (1440 px and 375 px) | **0 violations** |
| Horizontal overflow: 10 views × 375 / 768 / 1024 / 1440 px | **None** |
| Console errors and uncaught exceptions during the full run | **None** |
| Lighthouse, mobile (`/` and `/#form/f1`) | **100 / 100 / 100 / 100** (Performance / Accessibility / Best Practices / SEO) |
| Lighthouse, desktop (`/` and `/#form/f1`) | **100 / 100 / 100 / 100** |
| XSS: script and HTML in form titles, labels and answers | Rendered as text, nothing executed |
| CSV: formula-injection payloads, duplicate labels, commas, quotes, new lines | Escaped correctly |

**Not yet verified:**

- the live Vercel deployment (pending);
- real Safari and Firefox (tested in Chromium only);
- screen readers with a human user (automated checks are not full WCAG conformance).

## 8. Known limitations

- Data is stored per browser. A share link only works in the browser profile that created the form. This is by design for a backend-free demo, and the app says so to users.
- DM Sans ships as WOFF rather than WOFF2, because a WOFF2 encoder was not available in the build environment. The file is a subset and is about 26 KB.
- Automated accessibility testing catches only a portion of issues. Manual screen-reader testing is still recommended.

## 9. Screenshots

All screenshots are in `docs/screenshots/`, captured from the running app:

| File | Screen |
|---|---|
| `01-landing-desktop.webp` | Marketing landing page |
| `02-overview-desktop.webp` | Workspace overview |
| `03-builder-desktop.webp` | Form builder with live preview |
| `04-share-dialog-desktop.webp` | Publish / share dialog |
| `05-public-form-desktop.webp` | Respondent view |
| `06-responses-desktop.webp` | Per-form responses |
| `07-landing-mobile.webp` | Landing page, mobile |
| `08-overview-mobile.webp` | Overview, mobile |
| `09-builder-mobile.webp` | Builder, mobile |
| `10-public-form-errors-mobile.webp` | Inline validation, mobile |

## 10. Technologies

HTML5, CSS (custom properties, grid, media queries), vanilla JavaScript (ES modules), `localStorage`, Node test runner, Playwright, axe-core, Lighthouse, Vercel (static hosting with security headers).

## 11. Release status

- **Local build:** complete and tested.
- **GitHub repository and Vercel deployment:** waiting for the owner's approval. Live demo and repository links will be added after the deployment is verified.
