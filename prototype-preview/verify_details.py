"""Regression walk for secondary controls. Pass a local Vite URL, optionally a screenshots directory."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright, expect

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5173"
out = Path(sys.argv[2]) if len(sys.argv) > 2 else None
if out:
    out.mkdir(exist_ok=True, parents=True)

with sync_playwright() as runner:
    browser = runner.chromium.launch()
    page = browser.new_page(viewport=dict(width=1280, height=820))
    page.set_default_timeout(7000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url, wait_until="networkidle", timeout=45000)

    def snap(name):
        if out:
            page.wait_for_timeout(360)
            page.screenshot(path=out / (name + ".jpg"), quality=90)
        print(name, flush=True)

    def button(name):
        return page.get_by_role("button", name=name, exact=True).first

    def click(name):
        page.get_by_text(name, exact=True).filter(visible=True).first.click()

    def escape():
        page.keyboard.press("Escape")

    def nav(name):
        page.locator("nav:visible").get_by_text(name, exact=True).first.click()

    def resize(w):
        page.set_viewport_size(dict(width=w, height=780))

    def fit():
        assert page.evaluate("""document.documentElement.scrollWidth <= innerWidth + 1 &&
            [...document.querySelectorAll('dialog[open]')].every(e=>e.scrollWidth<=e.clientWidth+1)""")

    def no_results(field, label):
        field.fill("zzqxmissing")
        expect(page.locator(".sr-empty:visible")).not_to_have_count(0)
        snap(label)
        button("Clear search").click()
        expect(field).to_have_value("")
        expect(field).to_be_focused()

    for name in ["Home", "Delivery", "Studio", "Business", "Automations", "Settings"]:
        if name == "Settings":
            page.locator(".avatar:visible").first.click()
        else:
            nav(name)
        page.locator("header:visible .tools button").first.click()
        no_results(page.locator("dialog[open] input:visible").first, name)
        escape()
    nav("Delivery")
    click("Client preview")
    click("View shortlist")
    expect(page.locator("#viewer .sr-empty")).to_be_visible()
    snap("shortlist")
    click("All photos")
    page.locator("#viewer .heart").first.click()
    click("View shortlist")
    expect(page.locator("#proof .heart")).to_have_count(1)
    escape()
    page.locator(".kit-actions button").first.click()
    field = page.get_by_placeholder("Search filename or tag")
    count = page.locator(".kit-strip button[aria-pressed=true]").count()
    no_results(field, "Photo lab")
    expect(page.locator(".kit-strip button[aria-pressed=true]")).to_have_count(count)
    page.get_by_label("Photo source").select_option("files")
    expect(page.get_by_text("Add your first photo")).to_be_visible()
    page.locator('.delivery-kit dialog input[type=file]').first.set_input_files(
        Path(__file__).resolve().parents[1] / "public/home/film.png")
    click("Clear local files")
    expect(button("Cancel")).to_be_focused()
    snap("Clear files")
    escape()
    expect(button("Clear local files")).to_be_visible()
    click("Clear local files")
    click("Clear files")
    expect(page.get_by_text("Add your first photo")).to_be_visible()
    page.get_by_label("Photo source").select_option("keepers")
    escape()
    click("Manage galleries & sharing")
    expect(page.locator(".subrow [aria-pressed=true]")).to_have_text("Sharing")
    button("Preview gallery QR").click()
    snap("Gallery QR")
    escape()
    button("Client Preview").click()
    portal = page.get_by_role("dialog", name="Local client gallery preview")
    expect(portal).to_be_visible()
    if portal.locator('input[type=password]').count():
        field = portal.locator('input[type=password]')
        pin = field.get_attribute("placeholder").split(" · ")[-1]
        field.fill("invalid")
        field.press("Enter")
        expect(field).to_have_attribute("aria-invalid", "true")
        field.fill(pin)
        field.press("Enter")
    resize(375)
    portal.get_by_role("button", name="Print Store").first.click()
    layer = page.get_by_role("dialog", name="Print store preview")
    expect(layer).to_be_visible()
    snap("Print drawer")
    fit()
    escape()
    expect(layer).not_to_be_visible()
    expect(portal).to_be_visible()
    portal.get_by_role("button", name="With Notes").click()
    snap("Notes")
    fit()
    portal.get_by_role("button", name="All (").first.click()
    portal.locator('[role=button][aria-label^="Inspect "]').first.click()
    expect(page.get_by_role("dialog", name="Inspect client photo")).to_be_visible()
    page.keyboard.press("ArrowRight")
    escape()
    expect(portal).to_be_visible()
    escape()
    resize(1280)
    for area, tools in [
        ("Delivery",["Guest matching","Event booth","Print store","Watermark & FTP","Sharing"]),
        ("Studio",["Albums","Invitations","Shot lists","Portfolio"]),
        ("Business",["Quotes","Contracts","Crew & finance","Tasks & expenses"]),
    ]:
        nav(area)
        if area == "Delivery":
            page.locator("#tools").get_by_text(tools[0],exact=True).click()
        elif area == "Studio":
            page.locator("#shortcuts").get_by_text(tools[0],exact=True).click()
        else:
            page.keyboard.press("Control+k")
            page.get_by_label("Search StillRoom").fill("Quotes & invoices")
            page.locator(".os-menu:visible button").first.click()
        for name in tools:
            page.locator(".subrow").get_by_text(name,exact=True).click()
            expect(page.locator(".subrow button[aria-pressed=true]")).to_have_text(name)
            resize(375)
            page.wait_for_timeout(300)
            fit()
            for selector in [".subrow [aria-pressed=true]", ".legacy-nav [aria-current=page]"]:
                bounds = page.locator(selector).bounding_box()
                assert bounds["x"] >= 0 and bounds["x"] + bounds["width"] <= 376, (name, bounds)
            snap(name)
            resize(1280)
            if name in ["Guest matching", "Invitations"]:
                click("Event QR" if name == "Guest matching" else "Invite QR Code")
                snap(name+" QR")
                escape()
    row = page.locator('.os-board:visible button[aria-label^="Remove "]')
    original = row.count()
    row.first.click()
    expect(row).to_have_count(original - 1)
    click("Undo")
    expect(row).to_have_count(original)
    nav("Business")
    page.locator(".job-bar button").filter(has_text="Production").click()
    no_results(page.get_by_placeholder("Client, owner, item or blocker"), "Production")
    escape()
    assert not errors, errors
    browser.close()
    print("Detail walk passed")
