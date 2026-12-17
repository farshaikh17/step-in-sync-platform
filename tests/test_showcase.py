import os
import threading
import unittest
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


def find_browser_executable():
    for c in [
        os.environ.get("CHROME_BIN"),
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        "/usr/bin/google-chrome",
        "/usr/bin/chromium",
        "/usr/bin/chromium-browser",
    ]:
        if c and Path(c).is_file():
            return str(c)
    return None


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (ConnectionAbortedError, BrokenPipeError, ConnectionResetError):
            pass


class ShowcaseE2E(unittest.TestCase):
    def test_showcase_roles_live_sync_share_modal_and_mobile(self):
        try:
            from playwright.sync_api import sync_playwright
        except ImportError:
            raise unittest.SkipTest("playwright not installed")
        executable = find_browser_executable()
        if not executable:
            raise unittest.SkipTest("No compatible Chrome/Edge executable found")

        demo_dir = Path(__file__).resolve().parents[1] / "demo"
        handler = partial(QuietHandler, directory=str(demo_dir))
        server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        threading.Thread(target=server.serve_forever, daemon=True).start()

        base = f"http://127.0.0.1:{server.server_port}"
        shot_dir = os.environ.get("SIS_SHOT_DIR")

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, executable_path=executable)
            page = browser.new_page(viewport={"width": 1440, "height": 900})
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))

            page.goto(f"{base}/showcase.html", wait_until="load")
            page.wait_for_selector("#stageTitle")
            self.assertEqual(errors, [])

            # Role switcher checks across all 4 personas
            for role, expected_fragment in [
                ("agency", "app.html"),
                ("acquisition", "sangeet-planner.html"),
                ("replay", "wedding-replay.html"),
                ("client", "client.html"),
            ]:
                page.click(f".role-btn[data-role='{role}']")
                self.assertIn(expected_fragment, page.locator("#stageOpenBtn").get_attribute("href") or "")

            page.wait_for_load_state("networkidle")

            if shot_dir:
                Path(shot_dir).mkdir(parents=True, exist_ok=True)
                page.screenshot(path=str(Path(shot_dir) / "showcase_desktop.png"), full_page=True)

            # Live two-way handshake works even on a fresh browser before visiting app.html
            page.fill("#simNote", "Showcase acoustic flute cue check")
            page.click("button:has-text('Send Request to Choreographer')")
            self.assertIn("Delivered to Choreographer Queue", page.locator("#syncStatusBox").text_content() or "")

            # Share links modal shows real URLs
            page.click("button:has-text('Share Demo Links')")
            page.wait_for_selector("#shareModal[open]")
            self.assertIn("showcase.html", page.locator("#urlShowcase").text_content() or "")
            page.click("#shareModal button[aria-label='Close Share Modal']")

            # Mobile viewport overflow check
            mobile = browser.new_page(viewport={"width": 390, "height": 844})
            mobile.goto(f"{base}/showcase.html", wait_until="domcontentloaded")
            overflow = mobile.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            self.assertLessEqual(overflow, 2)
            if shot_dir:
                mobile.screenshot(path=str(Path(shot_dir) / "showcase_mobile.png"), full_page=False)
            mobile.close()
            browser.close()


if __name__ == "__main__":
    unittest.main()
