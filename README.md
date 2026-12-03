# Morrow Forms

**An original form-builder web app: create a form, share a link, review the answers.**

[**Live demo**](https://morrow-forms.vercel.app/) · [**Case study**](https://portfolio-sigma-one-2gn0jugkzy.vercel.app/projects/morrow-forms) · [Detailed write-up](CASE-STUDY.md)

> **Self-initiated portfolio project** by Alamgir Ahmed. Morrow is a fictional product: it is not a real company and has no customers, users or business results.
>
> **Browser-only demo.** There is no server or database. Sign-in is simulated, and every form and answer is stored in the visitor's own browser (`localStorage`). A share link therefore only works in the browser profile that created the form. Do not enter real personal information.

![Morrow landing page](docs/screenshots/01-landing-desktop.webp)

## Overview

Morrow is a form-builder concept for freelancers, independent studios and small teams. It focuses on one complete loop: **create → share → collect → review**. It is built as a fast, accessible, fully static web app: HTML, CSS and vanilla JavaScript ES modules, with no framework, no build step and no runtime dependencies.

## Features

1. **Demo workspace.** Choose **Start for free** to create a local workspace, seeded with four example forms.
2. **Form builder.** Edit the title and introduction, then add short-answer, email, long-answer or single-choice questions. Reorder them, mark them required or optional, and edit the choice options. A live preview updates as you type.
3. **Publish and share.** Preview a draft without saving anything, publish it and copy the share link.
4. **Public form with validation.** Required fields and email addresses are checked inline; errors are announced to screen readers and focus moves to the first problem.
5. **Responses and CSV export.** Review answers in the inbox or per form, and download them as CSV.
6. **Form management.** Stop accepting responses, delete a form, rename the workspace owner or reset the demo data.
7. **Responsive layout.** Bottom navigation and a single-column builder on phones.

## Screenshots

| Builder with live preview | Responses |
|---|---|
| ![Form builder with questions and a live preview](docs/screenshots/03-builder-desktop.webp) | ![Responses page with a Download CSV button](docs/screenshots/06-responses-desktop.webp) |

| Overview (phone) | Inline validation (phone) |
|---|---|
| ![Workspace overview on a phone](docs/screenshots/08-overview-mobile.webp) | ![Public form on a phone showing inline error messages](docs/screenshots/10-public-form-errors-mobile.webp) |

More screenshots are in [`docs/screenshots/`](docs/screenshots).

## Tech stack

| Area | Used |
|---|---|
| Markup and styling | Semantic HTML, CSS custom properties, grid, media queries |
| Application | Vanilla JavaScript ES modules, hash routing, native `<dialog>` |
| Data | `localStorage` with a versioned data model (browser only) |
| Fonts | Manrope and DM Sans, self-hosted (SIL OFL 1.1) |
| Testing | Node.js test runner, Playwright (Python, Chromium), axe-core |
| Hosting | Vercel static hosting; security headers in `vercel.json` |

## Run locally

Requirements: Python 3 (for the local server). Node.js 20+ is only needed for the unit tests.

Any static file server works. The bundled server sends the same security headers as production:

```bash
python3 tests/serve.py 4100
# open http://127.0.0.1:4100/
```

Opening `index.html` directly from disk will not work, because browsers block ES modules over `file://`.

**Environment variables:** none.

## Tests

| Command | What it covers |
|---|---|
| `npm test` (`node --test tests/*.test.mjs`) | 10 unit tests for the data layer: seed data, validation, filters, answer cleaning, CSV export and escaping, slugs and dates |
| `npm run test:e2e` | 107 Playwright checks in Chromium: the full journey, routing, focus, XSS, CSV, cross-tab safety, SEO tags, responsive overflow at 375/768/1024/1440 px, axe-core accessibility scans and console errors |

Last run on 4 December 2026: 10 / 10 unit tests and 107 / 107 end-to-end checks passed.

The end-to-end suite needs Python with Playwright installed, plus a path to `axe.min.js` from the `axe-core` npm package. `npm run test:e2e` expects that file at `node_modules/axe-core/` (`npm install --no-save axe-core`). Alternatively, pass the path yourself:

```bash
python3 tests/serve.py 4100 &
python3 tests/test_e2e.py http://127.0.0.1:4100/ path/to/axe.min.js
```

## Project structure

```
index.html            App shell, meta/OG tags, dialog and toast regions
css/styles.css        Design tokens, layouts, components, responsive rules
js/main.js            Rendering, routing glue and all user actions
js/router.js          Hash routes (#/overview, #/forms/<id>, #form/<id> …)
js/store.js           localStorage persistence (versioned, cross-tab aware)
js/data.js            Pure data model: forms, fields, validation, CSV
js/ui.js              Dialog, toast, focus and download helpers
js/icons.js           Inline SVG icon set
js/views/*.js         Landing, workspace, builder and public form views
fonts/                Self-hosted Manrope and DM Sans (SIL OFL 1.1)
tests/                Unit tests, end-to-end tests, local server
docs/screenshots/     Case-study screenshots
vercel.json           Security headers and font caching
```

## Deploying to Vercel

- **Framework preset:** Other
- **Root directory:** the repository root, which contains `index.html`
- **Build command:** none. **Output directory:** default (`.`)
- **Environment variables:** none needed

`vercel.json` sets:

- a strict Content Security Policy (`'self'` only, no inline scripts or styles);
- `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` and `Permissions-Policy`;
- long-lived caching for the font files.

## Security and data notes

- This is a **browser-only demo**. Sign-in is simulated, so there are no passwords and no server. Forms and answers never leave the visitor's browser.
- A shared link only works in the browser profile that created the form. Real multi-user sharing would need a backend with authentication, a database, server-side validation and rate limiting.
- All user text is HTML-escaped before rendering. CSV cells that begin with `= + - @` or a tab or carriage return are prefixed to prevent formula injection.
- The app has no secrets, API keys, analytics, third-party requests or cookies.

## Credits

- Fonts: [Manrope](https://github.com/sharanda/manrope) and [DM Sans](https://github.com/googlefonts/dm-fonts), both under the SIL Open Font License 1.1. The licences are in `fonts/`.
- The brand, copy, illustrations and interface are original. Tally, Typeform and Fillout were used only for category research.

Designed and built by **Alamgir Ahmed**.
