"""Regression checks for StillRoom critique findings. Use a local Vite dev server."""
from pathlib import Path
import re
import sys
from playwright.sync_api import sync_playwright, expect

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5173"
out = Path(sys.argv[2]) if len(sys.argv) > 2 else None

def verify(browser, width, height, capped=False):
    page = browser.new_page(viewport=dict(width=width, height=height),
                            has_touch=width < 600, is_mobile=width < 600)
    page.set_default_timeout(6500)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    if capped:
        # The sample gallery normally permits all keepers. Restrict this test tab only.
        def cap(route):
            response = route.fetch()
            body = response.text()
            assert "selectionLimit: proofFrames.length" in body
            route.fulfill(response=response, body=body.replace("selectionLimit: proofFrames.length", "selectionLimit: 1"))
        page.route("**/src/prototype/main.tsx*", cap)

    page.goto(url, wait_until="networkidle", timeout=45000)
    page.locator(".resume-shoot").wait_for()
    def snap(name):
        page.wait_for_timeout(250)
        if out:
            out.mkdir(exist_ok=True, parents=True)
            page.screenshot(path=out / f"fix-{width}-{name}.jpg", quality=86)
        assert page.evaluate("""document.documentElement.scrollWidth <= innerWidth + 1 &&
            [...document.querySelectorAll('dialog[open]')].every(d => d.scrollWidth <= d.clientWidth + 1)"""), name
        print(width, name, flush=True)

    def press(node):
        node.tap() if width < 600 else node.click()

    def click(name, root=page):
        press(root.get_by_role("button", name=name, exact=True))

    def nav(name):
        click(name, page.locator('nav[aria-label=Workspaces]:visible'))

    def contrast(node):
        return node.evaluate("""e => {
          const rgb = getComputedStyle(e).color.match(/[0-9]+/g).map(Number);
          const [r,g,b] = rgb.map(v => v<=10 ? v/3294.6 : ((v/255+.055)/1.055)**2.4);
          return 1.05/(.05+.2126*r+.7152*g+.0722*b)
        }""")

    esc = lambda: page.keyboard.press("Escape")
    viewer = page.locator("#viewer")
    hearts = viewer.locator("#proof .heart")
    portal = page.get_by_role("dialog", name="Local client gallery preview")
    if not capped:
        badge = page.locator(".shoot-tile .badge").last
        expect(badge).to_have_css("background-color", "rgba(23, 25, 29, 0.85)")
        snap("library")
        nav("Studio")
        for selector in ["#days .other", "#month .line h2 span"]:
            assert contrast(page.locator(selector).first) >= 4.5, selector
        for selector in [".entry time small", "#feature .tag"]:
            expect(page.locator(selector).first).to_have_css("font-size", "12px")
        snap("calendar")
        if width < 940:
            click("More")
            press(page.get_by_role("dialog", name="More").get_by_text("Business", exact=True))
        else:
            nav("Business")
        expect(page.locator("#clients .status").first).to_have_css("font-size", "12px")
        expect(page.locator("#feature .tag")).to_have_css("font-size", "12px")
        snap("business")
        nav("Culling")
        press(page.locator(".avatar:visible").first)
        press(page.get_by_text("Keyboard shortcuts", exact=True))
        guide = page.get_by_role("dialog", name="Shortcuts")
        expect(guide.locator("h3")).to_have_text(["Global", "Both review modes", "Basic review"])
        expect(guide.locator("details dl")).to_be_hidden()
        snap("shortcuts")
        press(guide.locator("summary"))
        expect(guide.locator("details dl")).to_contain_text("Grid")
        expect(guide.locator("details dl")).to_be_visible()
        guide.get_by_text("Filmstrip", exact=True).scroll_into_view_if_needed()
        snap("expanded")
        esc()
        nav("Culling")
        page.keyboard.press("?")
        expect(page.locator("dialog[open]")).to_contain_text("Review later")
        esc()
        click("Try a sample shoot")
        expect(page.get_by_role("button", name="Review later", exact=True)).to_be_visible()
        snap("sample")
        click("Back to shoots")
        press(page.locator(".resume-shoot .primary"))
        expect(page.locator(".review-room .shot")).to_have_count(1)
        page.keyboard.press("?")
        expect(page.locator("dialog[open]")).not_to_contain_text("Grid")
        expect(page.locator("dialog[open]")).to_contain_text("Previous")
        snap("basic-guide")
        click("Advanced review", guide)
        expect(page.locator(".dark-review:visible")).to_be_visible()
        page.keyboard.press("?")
        expect(guide.locator("details dl")).to_be_visible()
        expect(guide).not_to_contain_text("Compare · Single")
        snap("advanced-guide")
        esc()
        esc()
        press(page.locator(".resume-shoot .primary"))
        snap("single")
        click("Compare")
        snap("picker")
        press(page.locator(".reference-list button").first)
        expect(page.locator(".shot")).to_have_count(2)
        expect(page.locator(".shot").first).to_have_accessible_name(re.compile("reference"))
        expect(page.locator(".shot").last).to_have_accessible_name(re.compile("deciding"))
        expect(page.locator(".controls")).to_contain_text("Review later")
        snap("compare")
        page.keyboard.press("p")
        click("Prepare gallery")
        expect(page.locator("#thumbs img")).to_have_count(5)
    else:
        nav("Delivery")
    expect(page.locator("#designer .caption h2")).to_be_visible()
    snap("gallery")
    click("Client preview")
    if not capped:
        expect(viewer.get_by_text("Submit Selection")).to_be_in_viewport()
        snap("initial-proof")
    press(hearts.first)
    if capped:
        press(hearts.nth(1))
        expect(viewer.get_by_role("alert")).to_contain_text("Limit reached")
        snap("limit")
        click("View shortlist", viewer.get_by_role("alert"))
        expect(hearts).to_have_count(1)
        click("All photos", viewer)
    else:
        expect(viewer.get_by_text("Submit Selection")).to_be_in_viewport()
        snap("proof")
    press(viewer.locator(".inspect").nth(1))
    detail = page.get_by_role("dialog", name="Inspect photograph")
    expect(detail.locator(".inspect-keys")).to_have_count(0 if width < 600 else 1)
    if not capped:
        snap("inspection-open")
    page.keyboard.press("ArrowRight")
    expect(detail.locator(".inspect-keys")).to_be_visible()
    next_filename = detail.locator(".head b").inner_text()
    page.keyboard.press("f")
    if capped:
        expect(detail.get_by_role("alert")).to_contain_text("Limit reached")
    snap("capped-detail" if capped else "detail")
    click("Previous photo", detail)
    expect(detail.locator(".head b")).not_to_have_text(next_filename)
    expect(detail.locator(".inspect-keys")).to_have_count(0 if width < 600 else 1)
    esc()
    if capped:
        click("Notes & prints", viewer)
        press(portal.locator('[aria-label="Shortlist frame"]').nth(1))
        expect(portal.get_by_role("alert")).to_contain_text("Limit reached")
        click("View shortlist", portal.get_by_role("alert"))
        expect(portal.locator('[aria-label="Shortlist frame"]')).to_have_count(1)
        assert not errors, errors
        page.close()
        return
    click("Submit Selection", viewer)
    expect(viewer.get_by_role("status")).to_contain_text("2 photos approved in this preview. Nothing was sent.")
    expect(hearts.first).to_be_disabled()
    snap("approved")
    press(viewer.locator(".inspect").first)
    page.keyboard.press("f")
    esc()
    expect(viewer.get_by_role("status")).to_contain_text("2 photos approved")
    click("Edit selection", viewer)
    press(hearts.first)
    esc()
    snap("discard")
    click("Keep editing")
    click("Back to Delivery", viewer)
    click("Discard changes")
    click("Client preview")
    expect(hearts.first).to_have_attribute("aria-pressed","true")
    click("Edit selection", viewer)
    press(hearts.first)
    click("Cancel", viewer)
    expect(hearts.first).to_have_attribute("aria-pressed","true")
    click("Edit selection", viewer)
    press(hearts.first)
    click("Submit Selection", viewer)
    expect(viewer.get_by_role("status")).to_contain_text("1 photo approved")
    click("View shortlist", viewer)
    expect(hearts).to_have_count(1)
    top = viewer.evaluate("e=>e.scrollTop")
    click("Notes & prints", viewer)
    expect(portal).to_be_visible()
    expect(portal.locator('[aria-label="Shortlist frame"]').first).to_be_disabled()
    snap("notes")
    press(portal.locator('[role=button][aria-label^="Inspect "]').first)
    counter = portal.locator(".proof-counter")
    expect(counter).to_be_visible()
    if width < 600:
        expect(counter).not_to_contain_text("Browse")
    else:
        expect(counter).to_contain_text("Browse")
    snap("portal-inspect")
    page.keyboard.press("ArrowRight")
    expect(counter).to_contain_text("Browse")
    expect(counter).not_to_contain_text("F to favorite")
    click("Previous proof", portal)
    expect(counter).to_contain_text("1 /")
    if width < 600:
        expect(counter).not_to_contain_text("Browse")
    esc()
    click("Edit selection", portal)
    press(portal.locator('[aria-label="Shortlist frame"]').first)
    snap("notes-draft")
    click("Exit", portal)
    click("Keep editing")
    click("Cancel", portal)
    click("Exit", portal)
    expect(viewer).to_be_visible()
    expect(hearts).to_have_count(1)
    expect(viewer.get_by_role("status")).to_contain_text("1 photo approved")
    assert abs(viewer.evaluate("e=>e.scrollTop") - top) <= 2
    snap("returned")
    click("Open client album", viewer)
    expect(page.locator(".album-source button[aria-pressed=true]")).to_contain_text("1")
    nav("Culling")
    press(page.locator(".shoot-tile").filter(has_text="Studio Portrait Burst").first)
    press(page.locator(".review-room .strip button:has(.K)").nth(2))
    page.keyboard.press("x")
    click("Library")
    nav("Delivery")
    expect(page.locator(".retained-proof")).to_contain_text("1 approved photo")
    snap("retained")
    click("Client preview")
    expect(viewer.get_by_role("status")).to_contain_text("1 photo approved")
    expect(hearts.nth(2)).to_have_attribute("aria-pressed","true")
    esc()
    click("Restore to keepers")
    expect(page.locator(".retained-proof")).to_have_count(0)
    expect(page.locator("#thumbs img")).to_have_count(5)
    assert not errors, errors
    page.close()

with sync_playwright() as p:
    browser = p.chromium.launch()
    for w,h in [(1440,900),(390,844),(320,640)]:
        verify(browser,w,h)
        verify(browser,w,h,True)
    browser.close()
