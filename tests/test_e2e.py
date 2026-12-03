"""
Morrow Forms browser tests (Playwright for Python + axe-core).

Usage:
    python3 -m http.server 4100 --bind 127.0.0.1      # from the project root, in another terminal
    python3 tests/test_e2e.py http://127.0.0.1:4100/ path/to/axe.min.js

axe.min.js comes from the axe-core npm package (MPL-2.0). Exit code 1 if any check fails.
"""
import json
import re
import sys

from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4100/"
AXE = open(sys.argv[2], encoding="utf-8").read() if len(sys.argv) > 2 else None
results = []
console_errors = []


def check(name, cond, detail=""):
    results.append((bool(cond), name, detail))
    print(("PASS " if cond else "FAIL ") + name + (f" [{detail}]" if detail and not cond else ""))


def axe(page, label):
    if not AXE:
        return
    page.add_script_tag(content=AXE)
    v = page.evaluate("""async () => (await axe.run(document, {runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice']}))
        .violations.map(v => v.id + ' x' + v.nodes.length + ': ' + v.nodes[0].target.join(' '))""")
    check(f"axe-core: {label}", not v, "; ".join(v))


def overflow(page):
    return page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")


def stored(page):
    return page.evaluate("JSON.parse(localStorage.getItem('morrow-workspace-v2'))")


def watch(page):
    page.on("console", lambda m: console_errors.append(f"{page.url} {m.text}") if m.type == "error" else None)
    page.on("pageerror", lambda e: console_errors.append(f"{page.url} {e}"))


def wait_route(page, pattern, selector="main h1"):
    """Waits for the address to change and for the new view to be drawn."""
    page.wait_for_url(re.compile(pattern))
    page.wait_for_function("sel => !!document.querySelector(sel) && !document.querySelector('.landing') || location.hash === ''", arg=selector)
    page.wait_for_timeout(60)  # focus is moved on the next animation frame


def sign_up(page, name="Alex Morgan", email="alex@example.com"):
    page.goto(BASE, wait_until="networkidle")
    page.locator(".topbar").get_by_role("button", name="Start for free").click()
    page.fill("#auth-name", name)
    page.fill("#auth-email", email)
    page.get_by_role("button", name="Create workspace").click()
    wait_route(page, r"#/overview$")


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    # ---------- 0. Security headers: the app must work under the strict CSP from vercel.json ----------
    # (Served by tests/serve.py with the same headers; checks are skipped if the server sends no CSP.)
    sec = browser.new_context(viewport={"width": 1280, "height": 800})
    sp = sec.new_page()
    resp = sp.goto(BASE, wait_until="networkidle")
    csp = resp.headers.get("content-security-policy", "")
    if csp:
        sp.add_init_script("window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI));")
        sp.goto(BASE, wait_until="networkidle")
        check("headers: strict CSP, nosniff, frame protection", "script-src 'self'" in csp and resp.headers.get("x-content-type-options") == "nosniff" and resp.headers.get("x-frame-options") == "DENY")
        sp.locator(".topbar").get_by_role("button", name="Start for free").click()
        sp.fill("#auth-email", "csp@example.com")
        sp.get_by_role("button", name="Create workspace").click()
        sp.wait_for_url(re.compile(r"#/overview$"))
        sp.goto(BASE + "#/forms/f1", wait_until="networkidle")
        sp.goto(BASE + "#form/f1", wait_until="networkidle")
        sp.fill("#field-q1", "CSP test"); sp.fill("#field-q2", "csp@example.com"); sp.fill("#field-q3", "Works under the policy.")
        sp.locator("form button[type=submit]").click()
        sp.wait_for_function("document.body.innerText.includes('Thanks for sharing')")
        check("headers: no CSP violations while signing up, editing and answering", sp.evaluate("window.__csp") == [], str(sp.evaluate("window.__csp")))
    sec.close()

    # bypass_csp lets the test inject axe-core; the app itself was checked under the CSP above.
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True, bypass_csp=True)
    ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=BASE.rstrip("/"))
    page = ctx.new_page()
    watch(page)

    # ---------- 1. Landing ----------
    page.goto(BASE, wait_until="networkidle")
    check("landing: title", page.title() == "Morrow — Thoughtful forms, clearer answers", page.title())
    check("landing: one H1", page.locator("h1").count() == 1)
    check("landing: meta description", len(page.locator("meta[name=description]").get_attribute("content")) > 70)
    check("landing: Open Graph image", page.locator("meta[property='og:image']").count() == 1)
    LIVE = "https://morrow-forms.vercel.app/"
    check("seo: one canonical link to the production URL", page.locator("link[rel=canonical]").count() == 1 and page.get_attribute("link[rel=canonical]", "href") == LIVE)
    check("seo: og:url matches canonical", page.get_attribute("meta[property='og:url']", "content") == LIVE)
    og_img = page.get_attribute("meta[property='og:image']", "content")
    check("seo: og:image is an absolute URL to a real file", og_img == LIVE + "og-image.png" and page.request.get(BASE + "og-image.png").ok, og_img)
    robots = page.request.get(BASE + "robots.txt").text()
    check("seo: robots.txt allows crawling and lists the sitemap", "Allow: /" in robots and "Sitemap: " + LIVE + "sitemap.xml" in robots)
    sm = page.request.get(BASE + "sitemap.xml")
    check("seo: sitemap.xml is served and lists the production URL", sm.ok and "<loc>" + LIVE + "</loc>" in sm.text())
    check("landing: favicon", page.locator("link[rel=icon]").count() == 1)
    fonts = page.evaluate("[...document.fonts].filter(f => f.status === 'loaded').map(f => f.family)")
    check("landing: Manrope and DM Sans load from the site", "Manrope" in fonts and "DM Sans" in fonts, str(fonts))
    check("landing: no request leaves the site", page.evaluate("performance.getEntriesByType('resource').every(r => r.name.startsWith(location.origin))"))
    check("landing: illustration hidden from screen readers", page.locator(".hero-art[aria-hidden=true]").count() == 1)
    check("landing: footer says it is a portfolio concept", "portfolio concept" in page.locator("footer").inner_text())
    page.keyboard.press("Tab")
    check("landing: first Tab focuses the skip link", page.evaluate("document.activeElement.textContent.trim()") == "Skip to main content")
    page.keyboard.press("Enter")
    check("landing: skip link moves focus to main", page.evaluate("document.activeElement.id") == "main")
    for anchor in ["how", "features"]:
        page.locator(f".navlinks a[href='#{anchor}']").click()
        page.wait_for_timeout(700)
        top = page.evaluate(f"Math.round(document.getElementById('{anchor}').getBoundingClientRect().top)")
        check(f"landing: nav link #{anchor} scrolls to its section", -5 <= top <= 120, str(top))
    axe(page, "landing (desktop)")

    # Workspace links need the demo account.
    page.goto(BASE + "#/forms", wait_until="networkidle")
    check("signed out: workspace link shows the landing page", page.locator(".landing").count() == 1 and "#/forms" not in page.url)

    # ---------- 2. Sign up ----------
    page.goto(BASE, wait_until="networkidle")
    page.locator(".topbar").get_by_role("button", name="Start for free").click()
    check("sign-up: dialog opens with focus inside", page.locator("dialog[open]").count() == 1 and page.evaluate("document.activeElement.id") == "auth-name")
    axe(page, "sign-up dialog")
    page.keyboard.press("Escape")
    check("sign-up: Escape closes the dialog", page.locator("dialog[open]").count() == 0)
    page.locator(".topbar").get_by_role("button", name="Start for free").click()
    page.fill("#auth-email", "not-an-email")
    page.get_by_role("button", name="Create workspace").click()
    check("sign-up: invalid email shows an inline error", page.locator("#auth-error").is_visible() and page.get_attribute("#auth-email", "aria-invalid") == "true")
    page.fill("#auth-name", "Ada Lovelace")
    page.fill("#auth-email", "ada@example.com")
    page.locator("#auth-email").press("Enter")
    wait_route(page, r"#/overview$")
    check("sign-up: Enter submits and opens the overview", "Ada" in page.locator("main h1").inner_text())
    check("overview: greeting matches the time of day", re.search(r"Good (morning|afternoon|evening), Ada", page.locator("main h1").inner_text()) is not None)
    check("overview: account button shows initials", page.locator(".user-pill").inner_text().strip() == "AL")
    check("overview: sidebar marks the current page", page.locator(".sidebar a[aria-current=page]").inner_text().strip() == "Overview")
    check("overview: 4 example forms", page.locator(".form-row").count() == 4)
    check("overview: counts are live (3 responses, 3 published)", page.locator(".metric-num").inner_text() == "3" and "3 published" in page.locator(".metric-trend").inner_text())
    page.locator("#search").press_sequentially("puls")
    check("overview: search filters while keeping focus", page.locator(".form-row").count() == 1 and page.evaluate("document.activeElement.id") == "search")
    page.fill("#search", "zzz")
    check("overview: no-match message", "No forms match" in page.locator("#form-list").inner_text())
    page.fill("#search", "")
    axe(page, "overview")

    # ---------- 3. Form library ----------
    page.locator(".sidebar").get_by_role("link", name="My forms").click()
    wait_route(page, r"#/forms$")
    page.get_by_role("button", name="Draft", exact=True).click()
    check("forms: Draft filter shows 1 form and is pressed", page.locator(".form-row").count() == 1 and page.get_attribute("[data-status=draft]", "aria-pressed") == "true")
    page.get_by_role("button", name="All forms").click()
    check("forms: All forms shows 4", page.locator(".form-row").count() == 4)
    axe(page, "form library")

    # ---------- 4. Builder ----------
    page.locator("main").get_by_role("button", name="New form").click()
    wait_route(page, r"#/forms/f\w+$", "#title-edit")
    fid = page.url.split("/")[-1]
    check("builder: new form opens with the title selected", page.evaluate("document.activeElement.id") == "title-edit" and page.evaluate("document.activeElement.selectionEnd - document.activeElement.selectionStart") == len("Untitled form"))
    page.keyboard.type("QA intake form")
    check("builder: heading updates while typing", page.locator("#builder-title").inner_text() == "QA intake form")
    check("builder: preview updates while typing", page.locator("#live-preview .form-title").inner_text() == "QA intake form")
    check("builder: title is saved", any(f["title"] == "QA intake form" for f in stored(page)["forms"]))
    page.fill("#desc-edit", "Testing every question type.")
    check("builder: preview is not a real form (cannot submit)", page.locator("#live-preview form").count() == 0 and page.locator("#live-preview[inert]").count() == 1)
    for t in ["email", "long", "choice", "short", "short", "long"]:
        page.get_by_role("button", name="Add a question").click()
        page.locator(f"dialog [data-add-type={t}]").click()
    page.wait_for_timeout(60)
    check("builder: 7 questions after adding 6", page.locator(".field-item").count() == 7)
    check("builder: focus moves to the new question", page.evaluate("document.activeElement.classList.contains('field-label')"))
    choice = page.locator(".field-item").nth(3)
    choice_id = choice.get_attribute("data-field-id")
    page.fill(f"#opts-{choice_id}", "Small\nMedium\nLarge\nMedium\n")
    check("builder: choice options are editable (duplicates and blanks removed)", page.locator(f"#live-preview #field-{choice_id} option").all_inner_texts()[1:] == ["Small", "Medium", "Large"])
    long_id = page.locator(".field-item").nth(2).get_attribute("data-field-id")
    page.locator(f"[data-required={long_id}]").uncheck()
    check("builder: unticking Required marks the question optional", "(optional)" in page.locator(f"#live-preview label[for=field-{long_id}]").inner_text())
    last_id = page.locator(".field-item").nth(6).get_attribute("data-field-id")
    page.locator(f"[data-action=move-up][data-id={last_id}]").click()
    page.wait_for_timeout(60)
    order = [f["id"] for f in next(f for f in stored(page)["forms"] if f["id"] == fid)["fields"]]
    check("builder: Move up reorders and keeps focus", order.index(last_id) == 5 and page.evaluate("document.activeElement.dataset.id") == last_id)
    first_id = page.locator(".field-item").nth(0).get_attribute("data-field-id")
    check("builder: first question cannot move up", page.locator(f"[data-action=move-up][data-id={first_id}]").is_disabled())
    page.locator(f"[data-action=remove-field][data-id={last_id}]").click()
    page.wait_for_timeout(60)
    check("builder: Remove deletes the question and keeps focus nearby", page.locator(".field-item").count() == 6 and page.evaluate("document.activeElement.classList.contains('field-label')"))
    axe(page, "builder")

    page2 = ctx.new_page()
    watch(page2)
    page2.goto(BASE + "#form/" + fid, wait_until="networkidle")
    check("draft: share link does not accept answers", page2.locator("form").count() == 0 and "isn't accepting responses" in page2.locator("h1").inner_text())
    axe(page2, "draft message")
    page2.goto(BASE + "#preview/" + fid, wait_until="networkidle")
    check("preview: banner says answers are not saved", page2.locator(".preview-banner").count() == 1)
    page2.locator("form button[type=submit]").click()
    check("preview: empty submit shows errors", page2.locator(".field-error:visible").count() >= 3)
    inputs = page2.locator("form [name]")
    for i in range(inputs.count()):
        el = inputs.nth(i)
        tag = el.evaluate("e => e.tagName")
        if tag == "SELECT":
            el.select_option(index=1)
        elif el.get_attribute("type") == "email":
            el.fill("preview@example.com")
        else:
            el.fill("preview answer")
    page2.locator("form button[type=submit]").click()
    check("preview: submit shows 'not saved'", "not saved" in page2.locator("main").inner_text())
    check("preview: nothing was stored", len(next(f for f in stored(page2)["forms"] if f["id"] == fid)["responses"]) == 0)

    # ---------- 5. Publish and share ----------
    page.get_by_role("button", name="Publish form").click()
    link = page.input_value("#share-link")
    check("publish: share dialog shows the public link", link.endswith("#form/" + fid), link)
    page.get_by_role("button", name="Copy link").click()
    page.wait_for_timeout(200)
    check("publish: Copy link copies and confirms", page.evaluate("navigator.clipboard.readText()") == link and "copied" in page.locator("#toast").inner_text())
    axe(page, "share dialog")
    page.keyboard.press("Escape")
    check("publish: status shown as Published", page.locator("#builder-sub").inner_text().startswith("Published"))

    # ---------- 6. Respond ----------
    page2.goto(link, wait_until="networkidle")
    check("public: one H1 with the form title", page2.locator("h1").count() == 1 and page2.locator("h1").inner_text() == "QA intake form")
    check("public: page title uses the form title", page2.title().startswith("QA intake form"))
    page2.locator("form button[type=submit]").click()
    first_err = page2.locator("form [aria-invalid=true]").first.get_attribute("id")
    check("public: empty submit marks errors and focuses the first", first_err and page2.evaluate("document.activeElement.id") == first_err)
    fields = next(f for f in stored(page2)["forms"] if f["id"] == fid)["fields"]
    vals = {}
    for f in fields:
        if f["type"] == "email":
            vals[f["id"]] = "wrong"
        elif f["type"] == "choice":
            vals[f["id"]] = "Medium"
        else:
            vals[f["id"]] = f"answer {f['id']}"
    shorts = [f["id"] for f in fields if f["type"] == "short"]
    vals[shorts[0]] = "=HYPERLINK(\"http://example.com\")"
    vals[shorts[-1]] = "<script>window.__xss=1</script>"
    for k, v in vals.items():
        if any(f["id"] == k and f["type"] == "choice" for f in fields):
            page2.select_option(f"#field-{k}", v)
        else:
            page2.fill(f"#field-{k}", v)
    page2.locator("form button[type=submit]").click()
    email_id = next(f["id"] for f in fields if f["type"] == "email")
    check("public: invalid email is rejected with a message", page2.locator(f"#err-{email_id}").is_visible())
    page2.fill(f"#field-{email_id}", "respondent@example.com")
    axe(page2, "public form with errors")
    page2.locator("form button[type=submit]").click()
    check("public: thank-you message", "Thanks for sharing" in page2.locator("h1").inner_text())
    axe(page2, "thank-you")
    saved = next(f for f in stored(page2)["forms"] if f["id"] == fid)["responses"][0]["answers"]
    check("public: every answer saved, including two questions with the same label", len(saved) == len(fields) and saved[shorts[0]].startswith("=HYPERLINK") and saved[shorts[-1]].startswith("<script>"), json.dumps(saved))
    page2.get_by_role("button", name="Send another response").click()
    check("public: 'Send another response' shows the same form", page2.locator("h1").inner_text() == "QA intake form" and page2.locator("form").count() == 1)

    # ---------- 7. Cross-tab: the builder tab must not overwrite the new answer ----------
    page.wait_for_timeout(300)
    page.fill("#desc-edit", "Edited after a response arrived.")
    page.wait_for_timeout(200)
    form_now = next(f for f in stored(page)["forms"] if f["id"] == fid)
    check("cross-tab: editing in the builder keeps the response sent from another tab", len(form_now["responses"]) == 1 and form_now["description"].startswith("Edited after"))

    # ---------- 8. Responses and CSV ----------
    page.goto(BASE + "#/forms/" + fid + "/responses", wait_until="networkidle")
    body = page.locator("main").inner_text()
    check("responses: answer shown as text (no HTML injection)", "<script>window.__xss=1</script>" in body and page.evaluate("window.__xss") is None)
    with page.expect_download() as dl:
        page.get_by_role("button", name="Download CSV").click()
    csv = open(dl.value.path(), encoding="utf-8-sig").read()
    check("csv: file name uses the form title", re.match(r"morrow-qa-intake-form-responses-\d{4}-\d{2}-\d{2}\.csv", dl.value.suggested_filename) is not None, dl.value.suggested_filename)
    header = csv.split("\r\n")[0]
    check("csv: unique column headers", header.count("Short answer") == 2 and "Short answer (2)" in header, header)
    check("csv: formula answers are neutralised", "\"'=HYPERLINK" in csv)
    axe(page, "form responses")
    page.goto(BASE + "#/responses", wait_until="networkidle")
    check("responses: overview lists the new form", "QA intake form" in page.locator("main").inner_text())
    axe(page, "all responses")
    page.goto(BASE + "#/forms/f3/responses", wait_until="networkidle")
    check("responses: CSV button disabled with no answers", page.get_by_role("button", name="Download CSV").is_disabled())

    # ---------- 9. HTML in titles is escaped ----------
    page.goto(BASE + "#/forms/" + fid, wait_until="networkidle")
    page.fill("#title-edit", "<img src=x onerror=window.__xss2=1>")
    page.goto(BASE + "#/overview", wait_until="networkidle")
    check("security: HTML in a form title is shown as text", page.evaluate("window.__xss2") is None and "<img src=x" in page.locator("#form-list").inner_text())

    # ---------- 10. Unpublish and delete ----------
    page.goto(BASE + "#/forms/" + fid, wait_until="networkidle")
    page.get_by_role("button", name="Stop accepting responses").click()
    page2.goto(BASE + "#form/" + fid, wait_until="networkidle")
    page2.reload(wait_until="networkidle")
    check("unpublish: share link stops accepting answers", page2.locator("form").count() == 0)
    page.get_by_role("button", name="Delete form").click()
    check("delete: asks for confirmation and mentions the responses", "1 response" in page.locator("dialog").inner_text())
    axe(page, "delete confirmation")
    page.locator("dialog").get_by_role("button", name="Delete form").click()
    wait_route(page, r"#/forms$")
    check("delete: form removed", not any(f["id"] == fid for f in stored(page)["forms"]))
    page.goto(BASE + "#/forms/" + fid, wait_until="networkidle")
    check("delete: old builder link shows 'not found'", "couldn't find" in page.locator("main h1").inner_text())

    # ---------- 11. Routing ----------
    page.goto(BASE + "#/settings", wait_until="networkidle")
    page.reload(wait_until="networkidle")
    check("routing: refresh keeps the current page", page.locator("main h1").inner_text() == "Settings")
    page.locator(".sidebar").get_by_role("link", name="Responses").click()
    wait_route(page, r"#/responses$")
    page.go_back()
    wait_route(page, r"#/settings$")
    page.wait_for_function("document.querySelector('main h1').textContent === 'Settings'")
    page.wait_for_timeout(60)
    check("routing: Back returns to the previous page", page.locator("main h1").inner_text() == "Settings")
    check("routing: focus moves to the page heading", page.evaluate("document.activeElement.tagName") == "H1")
    page.goto(BASE + "#/nope", wait_until="networkidle")
    check("routing: unknown address shows 'not found' in the workspace", "couldn't find" in page.locator("main h1").inner_text())

    # ---------- 12. Settings ----------
    page.goto(BASE + "#/settings", wait_until="networkidle")
    axe(page, "settings")
    page.get_by_role("button", name=re.compile("change your name")).click()
    page.fill("#name-input", "Grace Hopper")
    page.locator("#name-input").press("Enter")
    check("settings: name change updates the initials", page.locator(".user-pill").inner_text().strip() == "GH")
    page.get_by_role("button", name="Reset workspace").click()
    page.locator("dialog").get_by_role("button", name="Reset workspace").click()
    wait_route(page, r"#/overview$", ".form-row")
    check("settings: reset restores the 4 example forms", page.locator(".form-row").count() == 4)
    page.goto(BASE + "#/settings", wait_until="networkidle")
    page.get_by_role("button", name="Sign out").click()
    check("settings: sign out returns to the landing page", page.locator(".landing").count() == 1)

    # ---------- 13. Help dialog ----------
    sign_up(page)
    page.get_by_role("button", name="Help").click()
    check("help: dialog opens", "A hand, when you need it" in page.locator("dialog").inner_text())
    axe(page, "help dialog")
    page.locator("dialog").get_by_role("button", name="Got it").click()
    check("help: closing returns focus to the Help button", page.evaluate("document.activeElement.textContent.trim()") == "Help")

    # ---------- 14. Responsive and mobile ----------
    views = ["", "#/overview", "#/forms", "#/forms/f1", "#/forms/f1/responses", "#/responses", "#/settings", "#form/f1", "#preview/f3", "#form/f3"]
    for w, h in [(375, 812), (768, 1024), (1024, 768), (1440, 900)]:
        c = browser.new_context(viewport={"width": w, "height": h}, is_mobile=w < 768, has_touch=w < 768, bypass_csp=True)
        p = c.new_page()
        watch(p)
        bad = []
        for i, v in enumerate(views):
            if i == 1:
                p.evaluate("localStorage.setItem('morrow-signed-in', 'yes')")
            p.goto(BASE + v, wait_until="networkidle")
            o = overflow(p)
            if o > 0:
                bad.append(f"{v or 'landing'}: {o}px")
        check(f"{w}px: no horizontal overflow on {len(views)} views", not bad, ", ".join(bad))
        if w == 375:
            p.goto(BASE + "#/overview", wait_until="networkidle")
            nav = p.locator(".sidebar").bounding_box()
            check("375px: workspace navigation sits at the bottom", nav["y"] > 700)
            sizes = p.evaluate("[...document.querySelectorAll('input, textarea, select')].map(e => parseFloat(getComputedStyle(e).fontSize))")
            check("375px: inputs are at least 16px (no zoom on iPhone)", all(s >= 16 for s in sizes), str(sizes))
            for v in ["#/overview", "#/forms/f1", "#form/f1"]:
                p.goto(BASE + v, wait_until="networkidle")
                axe(p, f"375px {v}")
            p.goto(BASE, wait_until="networkidle")
            axe(p, "375px landing")
        c.close()

    check("no console errors or uncaught exceptions", not console_errors, " | ".join(console_errors[:5]))
    browser.close()

passed = sum(1 for ok, _, _ in results if ok)
print(f"\n{passed}/{len(results)} checks passed")
sys.exit(0 if passed == len(results) else 1)
