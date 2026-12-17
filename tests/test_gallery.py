import gc
import io
import json
import os
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
import zipfile
from contextlib import closing
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"studio"))
import gallery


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


class StudioFlow(unittest.TestCase):
    def test_planner_and_guest(self):
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as directory:
            gallery.STORE=Path(directory)
            gallery.initialize()
            server=gallery.ThreadingHTTPServer(("127.0.0.1",0),gallery.Handler)
            self.addCleanup(server.server_close)
            self.addCleanup(server.shutdown)
            threading.Thread(target=server.serve_forever,daemon=True).start()

            opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
            def request(path,body=None,admin=False,album=None):
                headers={}
                if admin: headers["Authorization"]="Bearer "+gallery.ADMIN
                if album: headers["X-Album"]=album
                req=urllib.request.Request(f"http://127.0.0.1:{server.server_port}"+path,data=body,headers=headers)
                try:
                    with opener.open(req) as r: return r.status,r.read()
                except urllib.error.HTTPError as err:
                    with err: return err.code,err.read()

            self.assertEqual(request("/admin/list")[0],403)
            self.assertEqual(request("/")[0],200)
            self.assertEqual(request("/guest")[0],200)
            self.assertEqual(request("/sw.js")[0],200)
            self.assertEqual(request("/app")[0],200)
            self.assertEqual(request("/client")[0],200)
            def upload(color,album):
                f=io.BytesIO()
                gallery.Image.new("RGB",(5,5),color).save(f,"PNG")
                status,data=request("/admin/upload",f.getvalue(),True,album)
                self.assertEqual(status,200)
                return json.loads(data)["duplicate"]
            self.assertFalse(upload("red","Family"))
            self.assertTrue(upload("red","Family"))
            self.assertFalse(upload("white","Private"))
            self.assertEqual(request("/admin/photo/1")[0],403)
            self.assertEqual(request("/admin/photo/1",admin=True)[0],200)
            list_payload=json.loads(request("/admin/list",admin=True)[1])
            self.assertIn("Family",list_payload["photos"])
            self.assertEqual(request("/admin/upload",b"not an image",True,"Family")[0],400)
            code,body=request("/admin/share",b'{"album":"Family"}',True)
            self.assertEqual(code,200)
            token=json.loads(body)["token"]
            path="/view/"+token+"/"
            self.assertFalse(upload("blue","Family"))
            ids=json.loads(request(path+"list")[1])["photos"]
            self.assertEqual(ids,[1])
            self.assertEqual(request(path+"1")[0],200)
            self.assertEqual(request(path+"2")[0],404)
            self.assertEqual(request(path+"3")[0],404)
            with zipfile.ZipFile(io.BytesIO(request(path+"export")[1])) as z:
                self.assertEqual(set(z.namelist()),{"index.html","photos/1.jpg"})
            self.assertEqual(request("/admin/revoke",json.dumps({"token":token}).encode(),True)[0],200)
            for part in ("1","list","export"):
                self.assertEqual(request(path+part)[0],404)

    def test_upload_batch_damaged_image_recovery(self):
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as directory:
            gallery.STORE = Path(directory)
            gallery.initialize()
            server = gallery.ThreadingHTTPServer(("127.0.0.1", 0), gallery.Handler)
            self.addCleanup(server.server_close)
            self.addCleanup(server.shutdown)
            threading.Thread(target=server.serve_forever, daemon=True).start()

            opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
            def request(path, body=None, admin=False, album=None):
                headers = {}
                if admin: headers["Authorization"] = "Bearer " + gallery.ADMIN
                if album: headers["X-Album"] = album
                req = urllib.request.Request(f"http://127.0.0.1:{server.server_port}" + path, data=body, headers=headers)
                try:
                    with opener.open(req) as r: return r.status, r.read()
                except urllib.error.HTTPError as err:
                    with err: return err.code, err.read()

            def make_image(color):
                buf = io.BytesIO()
                gallery.Image.new("RGB", (10, 10), color).save(buf, "JPEG")
                return buf.getvalue()

            img_a = make_image("red")
            img_damaged = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01damaged-binary-data"
            img_b = make_image("blue")

            # First upload: A, damaged, B
            status_a, res_a = request("/admin/upload", img_a, admin=True, album="Sangeet")
            self.assertEqual(status_a, 200)
            self.assertFalse(json.loads(res_a)["duplicate"])

            status_dam, res_dam = request("/admin/upload", img_damaged, admin=True, album="Sangeet")
            self.assertEqual(status_dam, 400)

            status_b, res_b = request("/admin/upload", img_b, admin=True, album="Sangeet")
            self.assertEqual(status_b, 200)
            self.assertFalse(json.loads(res_b)["duplicate"])

            with closing(gallery.database()) as db:
                photos = db.execute("SELECT id, hash FROM photos WHERE album='Sangeet' ORDER BY id").fetchall()
            self.assertEqual(len(photos), 2)

            # Retry same three: A, damaged, B
            status_a2, res_a2 = request("/admin/upload", img_a, admin=True, album="Sangeet")
            self.assertEqual(status_a2, 200)
            self.assertTrue(json.loads(res_a2)["duplicate"])

            status_dam2, res_dam2 = request("/admin/upload", img_damaged, admin=True, album="Sangeet")
            self.assertEqual(status_dam2, 400)

            status_b2, res_b2 = request("/admin/upload", img_b, admin=True, album="Sangeet")
            self.assertEqual(status_b2, 200)
            self.assertTrue(json.loads(res_b2)["duplicate"])

            with closing(gallery.database()) as db:
                photos_after_retry = db.execute("SELECT id, hash FROM photos WHERE album='Sangeet' ORDER BY id").fetchall()
            self.assertEqual(len(photos_after_retry), 2)

    def test_browser_form_damaged_batch_and_connection_recovery(self):
        try:
            from playwright.sync_api import sync_playwright
        except ImportError:
            raise unittest.SkipTest("playwright not installed")

        executable = find_browser_executable()
        if not executable:
            raise unittest.SkipTest("No compatible browser (Chrome/Edge) found")

        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as directory:
            gallery.STORE = Path(directory)
            gallery.initialize()
            server = gallery.ThreadingHTTPServer(("127.0.0.1", 0), gallery.Handler)
            self.addCleanup(server.server_close)
            self.addCleanup(server.shutdown)
            threading.Thread(target=server.serve_forever, daemon=True).start()

            tmp_path = Path(directory)
            img_a = tmp_path / "photo_a.jpg"
            img_damaged = tmp_path / "photo_damaged.jpg"
            img_b = tmp_path / "photo_b.jpg"

            gallery.Image.new("RGB", (20, 20), "red").save(img_a, "JPEG")
            img_damaged.write_bytes(b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01damaged-binary-data")
            gallery.Image.new("RGB", (20, 20), "blue").save(img_b, "JPEG")

            studio_url = f"http://127.0.0.1:{server.server_port}/#{gallery.ADMIN}"

            with sync_playwright() as p:
                browser = p.chromium.launch(headless=True, executable_path=executable)
                page = browser.new_page()
                page.goto(studio_url)
                page.wait_for_selector("#album")

                # Scenario 1: Submit [photo_a, photo_damaged, photo_b]
                page.fill("#album", "Sangeet Night")
                file_input = page.locator("#files")
                file_input.set_input_files([str(img_a), str(img_damaged), str(img_b)])
                page.click("button:has-text('Upload photos')")
                page.wait_for_selector("button:has-text('Upload photos'):not([disabled])", timeout=10000)

                msg1 = page.locator("#message").text_content()
                # Acceptance criterion: A and B appear exactly once. The result names the rejected file and reports two added and one failed.
                self.assertIn("2 added", msg1)
                self.assertIn("1 failed", msg1)
                self.assertIn("photo_damaged.jpg", msg1)

                with closing(gallery.database()) as db:
                    rows1 = db.execute("SELECT id, hash FROM photos WHERE album='Sangeet Night'").fetchall()
                self.assertEqual(len(rows1), 2)

                # Scenario 2: Retry the same three
                file_input.set_input_files([str(img_a), str(img_damaged), str(img_b)])
                page.click("button:has-text('Upload photos')")
                page.wait_for_selector("button:has-text('Upload photos'):not([disabled])", timeout=10000)

                msg2 = page.locator("#message").text_content()
                # Acceptance criterion: Two duplicates, one failed, zero added. The collection still contains two photos.
                self.assertIn("2 duplicates", msg2)
                self.assertIn("1 failed", msg2)
                self.assertIn("0 added", msg2)
                self.assertIn("photo_damaged.jpg", msg2)

                with closing(gallery.database()) as db:
                    rows2 = db.execute("SELECT id, hash FROM photos WHERE album='Sangeet Night'").fetchall()
                self.assertEqual(len(rows2), 2)

                # Reload page and observe collection contents
                page.reload()
                page.wait_for_selector("#albums")
                albums_text = page.locator("#albums").text_content()
                self.assertIn("Sangeet Night · 2 photos", albums_text)

                # Scenario 3: Connection fails mid-batch
                img_c = tmp_path / "photo_c.jpg"
                img_d = tmp_path / "photo_d.jpg"
                gallery.Image.new("RGB", (20, 20), "green").save(img_c, "JPEG")
                gallery.Image.new("RGB", (20, 20), "yellow").save(img_d, "JPEG")

                page.fill("#album", "Haldi")
                upload_attempt = 0
                def abort_second_upload(route):
                    nonlocal upload_attempt
                    upload_attempt += 1
                    if upload_attempt == 2:
                        route.abort("failed")
                    else:
                        route.continue_()

                page.route("**/admin/upload", abort_second_upload)
                file_input.set_input_files([str(img_a), str(img_c), str(img_d)])
                page.click("button:has-text('Upload photos')")
                page.wait_for_selector("button:has-text('Upload photos'):not([disabled])", timeout=10000)

                msg_abort = page.locator("#message").text_content()
                # Acceptance criterion: Show where progress stopped and which files remain unattempted.
                # If the last response was lost, indicate that its outcome is unknown.
                self.assertIn("Progress stopped at photo_c.jpg", msg_abort)
                self.assertIn("Outcome of photo_c.jpg is unknown", msg_abort)
                self.assertIn("photo_d.jpg", msg_abort)
                self.assertIn("Unattempted", msg_abort)

                # Recovery: Unroute and retry all files
                page.unroute("**/admin/upload")
                file_input.set_input_files([str(img_a), str(img_c), str(img_d)])
                page.click("button:has-text('Upload photos')")
                page.wait_for_selector("button:has-text('Upload photos'):not([disabled])", timeout=10000)

                msg_recovered = page.locator("#message").text_content()
                self.assertIn("1 duplicates", msg_recovered)
                self.assertIn("2 added", msg_recovered)

                with closing(gallery.database()) as db:
                    haldi_rows = db.execute("SELECT id FROM photos WHERE album='Haldi'").fetchall()
                self.assertEqual(len(haldi_rows), 3)
            server.shutdown()
            server.server_close()

    def test_per_event_capacity_isolation(self):
        original_cap = gallery.MAX_ALBUM_PHOTOS
        gallery.MAX_ALBUM_PHOTOS = 2
        self.addCleanup(setattr, gallery, "MAX_ALBUM_PHOTOS", original_cap)

        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as directory:
            gallery.STORE = Path(directory)
            gallery.initialize()
            server = gallery.ThreadingHTTPServer(("127.0.0.1", 0), gallery.Handler)
            self.addCleanup(server.server_close)
            self.addCleanup(server.shutdown)
            threading.Thread(target=server.serve_forever, daemon=True).start()

            opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
            def upload_color(color, album):
                buf = io.BytesIO()
                gallery.Image.new("RGB", (8, 8), color).save(buf, "JPEG")
                req = urllib.request.Request(
                    f"http://127.0.0.1:{server.server_port}/admin/upload",
                    data=buf.getvalue(),
                    headers={"Authorization": "Bearer " + gallery.ADMIN, "X-Album": album},
                )
                try:
                    with opener.open(req) as r:
                        return r.status, json.loads(r.read())
                except urllib.error.HTTPError as err:
                    with err:
                        return err.code, json.loads(err.read())

            # Fill Wedding A to its 2-photo cap
            self.assertEqual(upload_color("red", "WeddingA")[0], 200)
            self.assertEqual(upload_color("green", "WeddingA")[0], 200)
            status_over, body_over = upload_color("blue", "WeddingA")
            self.assertEqual(status_over, 400)
            self.assertIn("capacity reached", body_over["error"])

            # Wedding B must still be able to upload its own photos
            self.assertEqual(upload_color("yellow", "WeddingB")[0], 200)
            self.assertEqual(upload_color("purple", "WeddingB")[0], 200)
            server.shutdown()
            server.server_close()
