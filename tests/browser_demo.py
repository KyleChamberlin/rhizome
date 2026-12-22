#!/usr/bin/env python3
"""Browser smoke test of the no-build preview using local Chromium + Playwright.
No CAD or browser assets are downloaded from the Internet.
"""

import json
import pathlib
import socketserver
import threading
import zipfile
from http.server import SimpleHTTPRequestHandler

from playwright.sync_api import expect, sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT / "site"), **kw)

    def log_message(self, *args):
        pass


with socketserver.TCPServer(("127.0.0.1", 0), Handler) as server:
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
        page = browser.new_page(viewport={"width": 1440, "height": 1000}, accept_downloads=True)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{server.server_address[1]}/")
        expect(page.locator("#runtime")).to_have_text("No-build preview")
        expect(page.locator("#totalHeight")).to_have_text("58.7 cm")
        expect(page.locator("#capacity")).to_have_text("193 mL")
        expect(page.locator("#parts tr")).to_have_count(8)
        page.locator("#generate").click()
        expect(page.locator("#kitStatus")).to_have_text("Ready", timeout=15000)
        with page.expect_download() as dl:
            page.locator('button[data-part="section"]').click()
        assert dl.value.suggested_filename == "section.stl"
        assert pathlib.Path(dl.value.path()).read_bytes() == (ROOT / "cad/stl/section.stl").read_bytes()
        with page.expect_download() as dl:
            page.locator("#zip").click()
        with zipfile.ZipFile(dl.value.path()) as z:
            assert len([x for x in z.namelist() if x.endswith(".stl")]) == 8
            assert json.loads(z.read("print-manifest.json"))["parts"][2]["qty"] == 2
        page.locator('input[name="section_count"]').fill("3")
        expect(page.locator("#kitStatus")).to_have_text("Ready")
        expect(page.locator("#zip")).to_be_disabled()
        page.locator('input[name="section_length"]').fill("125")
        expect(page.locator("#kitStatus")).to_have_text("Not generated")
        expect(page.locator('button[data-part="section"]')).to_be_disabled()
        expect(page.locator("#generate")).to_be_disabled()
        with page.expect_download() as dl:
            page.locator("#save").click()
        design = json.loads(pathlib.Path(dl.value.path()).read_text())
        assert design["config"]["section_length"] == 125
        page.locator("#reset").click()
        expect(page.locator("#totalHeight")).to_have_text("58.7 cm")
        page.locator("#file").set_input_files(
            {"name": "design.json", "mimeType": "application/json", "buffer": json.dumps(design).encode()}
        )
        expect(page.locator('input[name="section_length"]')).to_have_value("125")
        page.locator("#preset").select_option("compact")
        expect(page.locator("#parts tr")).to_have_count(7)
        expect(page.locator("#checks")).to_contain_text("Basic dimensional checks passed")
        page.locator("#preset").select_option("standard")
        page.locator('input[name="pole_d"]').fill("50")
        expect(page.locator("#checks")).to_contain_text("Rod is too large")
        page.locator('input[name="pole_d"]').fill("")
        expect(page.locator("#checks")).to_contain_text("finite number")
        page.locator("#reset").click()
        page.locator("#exploded").click()
        expect(page.locator("#exploded")).to_have_attribute("aria-pressed", "true")
        page.locator("#assembled").click()
        page.screenshot(path=str(ROOT / "docs/demo-desktop.png"), full_page=True)
        page.set_viewport_size({"width": 393, "height": 852})
        page.screenshot(path=str(ROOT / "docs/demo-mobile.png"), full_page=True)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "Mobile overflow"
        assert not errors, errors
        browser.close()
    server.shutdown()
print(
    "PASS: no-build Chromium configurator, default exact STL + ZIP downloads, quantity reuse, stale invalidation, save/import, presets, invalid input, exploded mode, mobile layout. No browser page errors."
)
