# Morrow Forms

Morrow is an original form-builder SaaS concept for freelancers and small teams: **create a form, share a link, review the answers.** It is a self-initiated portfolio project by Alamgir Ahmed. It is not a real company, and it has no real customers.

The app is fully static: HTML, CSS and vanilla JavaScript ES modules. It has no framework, no build step, no runtime dependencies and no backend. Accounts and data are simulated in the browser's `localStorage`.

![Morrow landing page](docs/screenshots/01-landing-desktop.webp)

## What you can do

1. Choose **Start for free** to create the local demo workspace. It comes seeded with four example forms.
2. Create a form. Edit its title and introduction, then add short-answer, email, long-answer or single-choice questions. Reorder them, mark them required or optional, and edit the choice options.
3. Preview the form while it is still a draft, then publish it and copy the share link.
4. Open the link and submit an answer. Required fields and email addresses are checked inline.
5. Review the answers under **Responses**, then download them as CSV.
6. Stop accepting responses, delete a form, rename the workspace owner or reset the demo data.

## Run locally

Any static file server works. The bundled server sends the same security headers as production:

```bash
python3 tests/serve.py 4100
# open http://127.0.0.1:4100/
```

Opening `index.html` directly from disk will not work. Browsers block ES modules over `file://`.

## Tests

| Command | What it covers |
|---|---|
| `npm test` (`node --test tests/*.test.mjs`) | 10 unit tests for the data layer: seed data, validation, filters, answer cleaning, CSV export and escaping, slugs and dates |
| `npm run test:e2e` | 102 Playwright checks in Chromium. They cover the full journey, routing, focus, XSS, CSV, cross-tab safety, responsive overflow at 375/768/1024/1440 px, axe-core accessibility scans and console errors |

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

`vercel.json` sets these headers:

- a strict Content Security Policy (`'self'` only, no inline scripts or styles);
- `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` and `Permissions-Policy`;
- long-lived caching for the font files.

## Security and data notes

- This is a **browser-only demo**. Sign-in is simulated, so there are no passwords and no server. Forms and answers never leave the visitor's browser.
- A shared link only works in the browser profile that created the form. Real multi-user sharing needs a backend with authentication, a database, server-side validation and rate limiting.
- All user text is HTML-escaped before rendering. CSV cells that begin with `= + - @` or a tab or carriage return are prefixed to prevent formula injection.
- The app has no secrets, API keys, analytics, third-party requests or cookies.
- Do not use the demo to collect real personal information.

## Credits

- Fonts: [Manrope](https://github.com/sharanda/manrope) and [DM Sans](https://github.com/googlefonts/dm-fonts), both under the SIL Open Font License 1.1. The licences are in `fonts/`.
- The brand, copy, illustrations and interface are original. Tally, Typeform and Fillout were used only for category research.
