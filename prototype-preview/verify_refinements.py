"""Run against a local StillRoom dev server in a fresh Chromium context."""
import sys
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as runner:
    browser = runner.chromium.launch()
    page = browser.new_page(viewport={"width": 1366, "height": 850})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(6000)
    page.goto(sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5182", wait_until="networkidle", timeout=45000)

    def click(label):
        page.get_by_text(label, exact=True).filter(visible=True).first.click()

    def navigate(name):
        nav = page.locator('nav[aria-label="Workspaces"]:visible')
        nav.get_by_text(name, exact=True).click()
        expect(nav.locator('[aria-current=page]')).to_have_text(name)

    def fit(width):
        page.set_viewport_size({"width": width, "height": 760})
        assert page.evaluate("""document.documentElement.scrollWidth <= innerWidth + 1 &&
            [...document.querySelectorAll('dialog[open]')].every(d => d.scrollWidth <= d.clientWidth + 1)""")

    instrument = """window.feedback = [];
        const original = Element.prototype.animate;
        Element.prototype.animate = function(frames, options) {
          if (options?.id === 'tool-feedback') window.feedback.push(this.parentElement.innerText);
          return original.call(this, frames, options);
        }; void 0"""
    page.add_init_script(instrument)
    page.evaluate(instrument)
    for name in ["Home", "Delivery", "Studio", "Business", "Automations", "Culling"]:
        navigate(name)
        page.wait_for_function("name => window.feedback.at(-1)?.trim() === name", arg=name)
    fit(390)
    click("More")
    page.get_by_role("dialog", name="More").get_by_text("Business", exact=True).click()
    expect(page.locator(".business-v2 nav button:last-child")).to_have_css("color", "rgb(21, 39, 57)")
    page.locator("nav:visible").get_by_text("Culling", exact=True).press("Enter")
    page.wait_for_function("window.feedback.at(-1)?.trim() === 'Culling'")
    for width in [390, 768, 960, 1024, 1366]:
        fit(width)

    click("Review 1 frame")
    page.keyboard.press("p")
    expect(page.locator(".keeper-strip img")).to_have_count(5)
    click("Undo")
    expect(page.locator(".review-room footer")).to_contain_text("1 left")
    page.keyboard.press("p")
    click("Prepare gallery")
    expect(page.locator("#thumbs img")).to_have_count(5)
    page.keyboard.press("Escape")
    page.reload(wait_until="networkidle")
    navigate("Home")
    page.locator(".avatar:visible").first.click()
    page.locator("#preference-0").click()
    click("Upgrade to Pro · $49 once")
    fit(375)
    click("Compare all features")
    expect(page.get_by_role("table", name="Plan comparison")).to_contain_text("Gallery drafts")
    fit(320)
    click("Get StillRoom Pro — $49 once")
    expect(page.get_by_role("dialog", name="Checkout")).to_be_visible()
    page.keyboard.press("Escape")
    click("Continue free trial")
    fit(1280)
    page.emulate_media(reduced_motion="reduce")
    page.evaluate("window.feedback = []")
    navigate("Culling")
    page.evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
    assert not page.evaluate("window.feedback")
    page.locator(".avatar:visible").first.click()
    click("Replay onboarding")
    click("Compare portraits")
    click("Frame A")
    click("Keep frame A")
    click("Go to shoots")
    expect(page.locator(".resume-shoot")).to_be_visible()
    page.locator(".resume-shoot .primary").click()
    page.get_by_role("button", name="Shoot tools").click()
    click("Export XMP")
    page.get_by_role("button", name="CSV selection").click()
    click("Explore Pro options")
    click("I have a license key")
    license_field = page.get_by_label("License key", exact=True)
    expect(license_field).to_be_focused()
    license_field.fill("invalid")
    license_field.press("Enter")
    expect(license_field).to_have_attribute("aria-invalid", "true")
    click("Back to Pro")
    expect(page.get_by_role("dialog", name="Pro")).to_be_visible()
    click("Continue free trial")
    expect(page.get_by_role("button", name="CSV selection")).to_have_attribute("aria-pressed", "true")
    click("Explore Pro options")
    click("Get StillRoom Pro — $49 once")
    click("Confirm simulated purchase")
    click("Preview export")
    expect(page.get_by_role("dialog", name="Export preview")).to_contain_text("CSV selection")
    assert not errors, errors
    browser.close()
    print("Workspace feedback, review, gallery, plans, reduced motion and onboarding passed")
