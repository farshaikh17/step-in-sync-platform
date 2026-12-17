import os
import tempfile
import threading
import unittest
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image


def find_browser_executable():
    candidates = [
        os.environ.get("CHROME_BIN"),
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        "/usr/bin/google-chrome",
        "/usr/bin/chromium",
        "/usr/bin/chromium-browser",
    ]
    for c in candidates:
        if c and Path(c).is_file():
            return str(c)
    return None


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class AppPlatformE2E(unittest.TestCase):
    def test_full_app_workflows_and_qa(self):
        try:
            from playwright.sync_api import sync_playwright
        except ImportError:
            raise unittest.SkipTest("playwright not installed")

        executable = find_browser_executable()
        if not executable:
            raise unittest.SkipTest("No compatible browser (Chrome/Edge) found")

        demo_dir = Path(__file__).resolve().parents[1] / "demo"
        handler = partial(QuietHandler, directory=str(demo_dir))
        server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        threading.Thread(target=server.serve_forever, daemon=True).start()

        app_url = f"http://127.0.0.1:{server.server_port}/app.html"

        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp_dir:
            tmp_path = Path(tmp_dir)
            img_a = tmp_path / "stage_a.jpg"
            img_damaged = tmp_path / "broken_cam.jpg"
            img_b = tmp_path / "stage_b.jpg"
            Image.new("RGB", (40, 30), "gold").save(img_a, "JPEG")
            img_damaged.write_bytes(b"\xff\xd8\xff\xe0broken-jpeg-bytes")
            Image.new("RGB", (40, 30), "crimson").save(img_b, "JPEG")

            with sync_playwright() as p:
                browser = p.chromium.launch(headless=True, executable_path=executable)
                page = browser.new_page(viewport={"width": 1440, "height": 900})
                errors = []
                page.on("pageerror", lambda e: errors.append(str(e)))

                page.goto(app_url, wait_until="domcontentloaded")
                page.wait_for_selector(".event-banner")

                # 1. Verify Overview, Readiness & Global Search Dropdown
                self.assertIn("Aarav", page.locator(".event-banner h2").text_content())
                self.assertIn("Readiness", page.locator(".readiness-ring").text_content())
                page.fill("#globalSearch", "Kapoor")
                page.wait_for_selector("#searchDropdown.open")
                self.assertIn("Kapoor Family", page.locator("#searchDropdown").text_content())
                page.fill("#globalSearch", "")
                page.select_option("#eventPicker", "evt-rohan-zara")
                self.assertIn("Rohan", page.locator(".event-banner h2").text_content())
                page.select_option("#eventPicker", "evt-aarav-meera")

                # 2. Create a new event via modal
                page.click("#newEventBtn")
                page.fill("#modalForm input[name='name']", "Diya & Kabir")
                page.fill("#modalForm input[name='venue']", "St. Regis Mumbai")
                page.click("#modalForm button[type='submit']")
                self.assertIn("Diya", page.locator(".event-banner h2").text_content())

                # Switch back to Aarav & Meera for operational tests
                page.select_option("#eventPicker", "evt-aarav-meera")

                # 3. Guests & Hospitality: verify collision detection & deduplication
                page.click("button[data-route='guests']")
                self.assertIn("Room Collision", page.locator("#viewRoot").text_content())
                initial_rows = page.locator("tbody tr").count()

                # Re-add Kapoor Family (Mumbai) -> updates in-place instead of adding row
                page.click("button:has-text('+ Add / Update Household')")
                page.fill("#modalForm input[name='household']", "Kapoor Family (Mumbai)")
                page.fill("#modalForm input[name='confirmed']", "10")
                page.fill("#modalForm input[name='veg']", "7")
                page.fill("#modalForm input[name='room']", "Suite 402 · Table 1")
                page.click("#modalForm button[type='submit']")
                self.assertEqual(page.locator("tbody tr").count(), initial_rows)
                self.assertIn("28", page.locator(".kpi-grid").text_content())  # 26 -> 28 confirmed

                # 4. Sangeet & Run of Show: live timing calculation + cue creation + Rehearsals + Tasks
                page.click("button[data-route='sangeet']")
                self.assertIn("34 Minutes Total", page.locator(".event-banner h2").text_content())
                page.click("button:has-text('+ Add Stage Cue')")
                page.fill("#modalForm input[name='title']", "Grand Parent Duet")
                page.fill("#modalForm input[name='track']", "Tum Hi Ho")
                page.fill("#modalForm input[name='performers']", "Parents")
                page.click("#modalForm button[type='submit']")
                self.assertIn("Grand Parent Duet", page.locator("tbody").text_content())
                page.click("button.tab-pill:has-text('Rehearsals')")
                self.assertIn("Bride Cousins", page.locator("tbody").text_content())
                page.click("button.tab-pill:has-text('Team Tasks')")
                self.assertIn("Confirm stage LED cues", page.locator("tbody").text_content())
                page.click("button.tab-pill:has-text('Stage Cues')")

                # 5. Leads & Attribution: stage filters & enquiry deduplication
                page.click("button[data-route='enquiries']")
                total_leads = page.locator("tbody tr").count()
                page.click("button.tab-pill:has-text('Booked')")
                booked_rows = page.locator("tbody tr").count()
                self.assertLess(booked_rows, total_leads)
                page.click("button.tab-pill:has-text('All')")

                # Duplicate enquiry with same phone + date as Aarav & Meera
                page.click("button:has-text('+ Log New Enquiry')")
                page.fill("#modalForm input[name='client']", "Aarav & Meera")
                page.fill("#modalForm input[name='phone']", "+91 98201 44120")
                page.fill("#modalForm input[name='date']", "2026-12-20")
                page.click("#modalForm button[type='submit']")
                self.assertEqual(page.locator("tbody tr").count(), total_leads)

                # 6. Vendors & Financials + Unit Economics Calculator
                page.click("button[data-route='vendors']")
                self.assertIn("Taj Lands End Banquets", page.locator("tbody").text_content())
                self.assertIn("Contribution Margin", page.locator("#viewRoot").text_content())

                # 7. Private Photo Vault: new collection + mixed batch upload (A, damaged, B) & retry + guest share/revoke
                page.click("button[data-route='gallery']")
                page.click("button:has-text('+ New Collection')")
                page.fill("#modalForm input[name='name']", "Mehendi Afternoon")
                page.click("#modalForm button[type='submit']")
                page.wait_for_selector("#vaultFileInput", state="attached")
                page.locator("#vaultFileInput").set_input_files([str(img_a), str(img_damaged), str(img_b)])
                page.wait_for_function("document.getElementById('uploadReport')?.textContent.includes('1 failed (broken_cam.jpg)')", timeout=10000)
                report1 = page.locator("#uploadReport").text_content()
                self.assertIn("2 added", report1)
                self.assertIn("1 failed (broken_cam.jpg)", report1)
                self.assertIn("broken_cam.jpg: failed", page.locator(".batch-chips").text_content())

                # Retry same 3 files -> 2 duplicates, 1 failed
                page.locator("#vaultFileInput").set_input_files([str(img_a), str(img_damaged), str(img_b)])
                page.wait_for_function("document.getElementById('uploadReport')?.textContent.includes('2 duplicates')", timeout=10000)
                report2 = page.locator("#uploadReport").text_content()
                self.assertIn("2 duplicates", report2)
                self.assertIn("1 failed (broken_cam.jpg)", report2)

                # Create & revoke guest link
                page.click("button:has-text('+ Create 90-Day Link')")
                page.locator("button:has-text('Revoke Access')").first.click()
                self.assertIn("Revoked", page.locator("#viewRoot").text_content())

                # 8. 360 Spatial Replay presets & Settings
                page.click("button[data-route='replay']")
                page.wait_for_selector("#replayCanvas")
                page.click("button:has-text('Family Seating')")
                page.click("button[data-route='settings']")
                self.assertIn("app.stepinsync.com", page.locator("#viewRoot").text_content())

                self.assertEqual(errors, [])
                browser.close()

    def test_app_connected_to_live_gallery_backend(self):
        try:
            from playwright.sync_api import sync_playwright
        except ImportError:
            raise unittest.SkipTest("playwright not installed")

        executable = find_browser_executable()
        if not executable:
            raise unittest.SkipTest("No compatible browser found")

        import sys
        sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "studio"))
        import gallery

        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as directory:
            gallery.STORE = Path(directory)
            gallery.initialize()
            server = gallery.ThreadingHTTPServer(("127.0.0.1", 0), gallery.Handler)
            self.addCleanup(server.server_close)
            self.addCleanup(server.shutdown)
            threading.Thread(target=server.serve_forever, daemon=True).start()

            tmp_path = Path(directory)
            img_a = tmp_path / "live_a.jpg"
            img_bad = tmp_path / "live_bad.jpg"
            img_b = tmp_path / "live_b.jpg"
            Image.new("RGB", (30, 30), "teal").save(img_a, "JPEG")
            img_bad.write_bytes(b"corrupt-bytes")
            Image.new("RGB", (30, 30), "orange").save(img_b, "JPEG")

            app_url = f"http://127.0.0.1:{server.server_port}/app#{gallery.ADMIN}"
            with sync_playwright() as p:
                browser = p.chromium.launch(headless=True, executable_path=executable)
                page = browser.new_page()
                page.goto(app_url, wait_until="domcontentloaded")
                page.wait_for_selector("#backendStatus.server", timeout=10000)
                self.assertIn("Private Studio Synced", page.locator("#backendStatus").text_content())

                page.click("button[data-route='gallery']")
                page.wait_for_selector("#vaultFileInput", state="attached")
                page.locator("#vaultFileInput").set_input_files([str(img_a), str(img_bad), str(img_b)])
                page.wait_for_function("document.getElementById('uploadReport')?.textContent.includes('1 failed (live_bad.jpg)')", timeout=10000)

                page.click("button:has-text('+ Create 90-Day Link')")
                page.wait_for_selector("a:has-text('Preview Guest View')", timeout=5000)
                browser.close()
            server.shutdown()
            server.server_close()

    def test_choreographer_and_client_portal_two_way_flow(self):
        try:
            from playwright.sync_api import sync_playwright
        except ImportError:
            raise unittest.SkipTest("playwright not installed")

        executable = find_browser_executable()
        if not executable:
            raise unittest.SkipTest("No compatible browser found")

        demo_dir = Path(__file__).resolve().parents[1] / "demo"
        handler = partial(QuietHandler, directory=str(demo_dir))
        server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        threading.Thread(target=server.serve_forever, daemon=True).start()

        base = f"http://127.0.0.1:{server.server_port}"

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, executable_path=executable)
            context = browser.new_context(viewport={"width": 1366, "height": 860})
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))

            # 1. Choreographer adds a hidden draft act & tests reorder + delete
            page.goto(f"{base}/app.html", wait_until="domcontentloaded")
            page.click("button[data-route='sangeet']")
            page.click("button:has-text('+ Add Stage Cue')")
            page.fill("#modalForm input[name='title']", "Secret Surprise Act")
            page.fill("#modalForm input[name='track']", "Surprise Mix")
            page.fill("#modalForm input[name='performers']", "Groom")
            page.select_option("#modalForm select[name='visibleToClient']", "false")
            page.click("#modalForm button[type='submit']")
            self.assertIn("Secret Surprise Act", page.locator("tbody").text_content())

            # Remove a temporary act cleanly
            page.click("button:has-text('+ Add Stage Cue')")
            page.fill("#modalForm input[name='title']", "Temp Act To Delete")
            page.fill("#modalForm input[name='track']", "Test Song")
            page.fill("#modalForm input[name='performers']", "Test")
            page.click("#modalForm button[type='submit']")
            self.assertIn("Temp Act To Delete", page.locator("tbody").text_content())
            page.locator("tr:has-text('Temp Act To Delete') button[title='Remove act']").click()
            self.assertNotIn("Temp Act To Delete", page.locator("tbody").text_content())

            # 2. Client Portal opens for Aarav & Meera
            client_page = context.new_page()
            client_page.on("pageerror", lambda e: errors.append(str(e)))
            client_page.goto(f"{base}/client.html?event=evt-aarav-meera", wait_until="domcontentloaded")
            client_text = client_page.locator("body").text_content()

            # Zero tech terms & hidden draft is NOT visible to client
            for jargon in ("SQLite", "IndexedDB", "SHA-256", "Cloudflare"):
                self.assertNotIn(jargon, client_text)
            self.assertIn("Welcome Family Medley", client_text)
            self.assertNotIn("Secret Surprise Act", client_text)

            # Watch Practice Guide modal works
            client_page.locator("button:has-text('View Practice Guide')").first.click()
            client_page.wait_for_selector("#videoModal[open]")
            client_page.click("#videoModal button:has-text('✕')")

            # Client requests a song change
            client_page.locator("button:has-text('Request Song Change')").first.click()
            client_page.fill("#actionForm input[name='from']", "Aarav (Groom)")
            client_page.fill("#actionForm textarea[name='note']", "Add 2-minute live dhol intro")
            client_page.click("#actionForm button[type='submit']")
            self.assertIn("Add 2-minute live dhol intro", client_page.locator("#portalRoot").text_content())

            # Client updates Family RSVP without double-counting
            client_page.click("button[data-tab='guests']")
            client_page.click("button:has-text('+ Update Family RSVP')")
            client_page.fill("#actionForm input[name='household']", "Kapoor Family (Mumbai)")
            client_page.fill("#actionForm input[name='confirmed']", "12")
            client_page.fill("#actionForm input[name='veg']", "9")
            client_page.click("#actionForm button[type='submit']")
            self.assertIn("30 confirmed guests", client_page.locator("#portalRoot").text_content())

            # Photos & 360 tabs on client portal render cleanly
            client_page.click("button[data-tab='photos']")
            client_page.click("button[data-tab='replay']")
            client_page.wait_for_selector("#replayCanvas")

            # 3. Choreographer sees client's song request & approves it
            page.reload(wait_until="domcontentloaded")
            page.click("button[data-route='sangeet']")
            self.assertIn("Add 2-minute live dhol intro", page.locator("#viewRoot").text_content())
            page.locator("button:has-text('Approve & Apply')").first.click()
            page.click("button[data-route='guests']")
            self.assertIn("30", page.locator(".kpi-grid").text_content())

            self.assertEqual(errors, [])
            browser.close()
        server.shutdown()
        server.server_close()
