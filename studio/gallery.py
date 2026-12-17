"""Local wedding photo studio. Start with python studio/gallery.py."""
import hashlib
import html
import io
import json
import os
import re
import secrets
import sqlite3
import sys
import time
import warnings
import zipfile
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image, ImageOps, UnidentifiedImageError

ROOT = Path(__file__).resolve().parent
STORE = Path(os.environ.get("SIS_DATA", str(Path.home() / ".step-in-sync")))
ADMIN = secrets.token_urlsafe(32)
MAX_UPLOAD = 12 * 1024 * 1024
MAX_ALBUM_PHOTOS = int(os.environ.get("SIS_ALBUM_CAP", "1000"))
Image.MAX_IMAGE_PIXELS = 32_000_000


def database():
    return sqlite3.connect(STORE / "gallery.sqlite", timeout=15)


def initialize():
    STORE.mkdir(parents=True, exist_ok=True)
    with closing(database()) as db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS photos(id INTEGER PRIMARY KEY, album TEXT, hash TEXT,
          image BLOB NOT NULL, UNIQUE(album,hash));
        CREATE TABLE IF NOT EXISTS shares(token TEXT PRIMARY KEY, album TEXT, until INTEGER);
        CREATE TABLE IF NOT EXISTS members(token TEXT, photo INTEGER, PRIMARY KEY(token,photo));
        """)


def jpeg(raw):
    with warnings.catch_warnings():
        warnings.simplefilter("error", Image.DecompressionBombWarning)
        with Image.open(io.BytesIO(raw), formats=("JPEG", "PNG", "WEBP")) as original:
            image = ImageOps.exif_transpose(original).convert("RGB")
            image.thumbnail((1800, 1800))
            stream = io.BytesIO()
            image.save(stream, "JPEG", quality=82)
            return stream.getvalue()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass  # Guest access links stay out of the request log.

    def send(self, body, kind="application/json", status=200, download=None):
        if not isinstance(body, bytes):
            body = json.dumps(body).encode()
        self.send_response(status)
        for key, val in {"Content-Type": kind, "Content-Length": str(len(body)),
                         "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
                         "X-Content-Type-Options": "nosniff"}.items():
            self.send_header(key, val)
        if download:
            self.send_header("Content-Disposition", 'attachment; filename="wedding-album.zip"')
        self.end_headers()
        self.wfile.write(body)

    def route(self):
        path = urlsplit(self.path).path
        method = self.command
        if method == "GET" and path in ("/", "/guest", "/sw.js", "/app", "/client", "/showcase"):
            if path == "/sw.js":
                return self.send((ROOT / "sw.js").read_bytes(), "application/javascript; charset=utf-8")
            if path in ("/app", "/client", "/showcase"):
                page_map = {"/app": "app.html", "/client": "client.html", "/showcase": "showcase.html"}
                target = ROOT.parent / "demo" / page_map[path]
                return self.send(target.read_bytes(), "text/html; charset=utf-8")
            return self.send((ROOT / ("studio.html" if path == "/" else "guest.html")).read_bytes(), "text/html; charset=utf-8")
        with closing(database()) as db, db:
            if path.startswith("/admin/"):
                if not secrets.compare_digest(self.headers.get("Authorization", ""), "Bearer " + ADMIN):
                    return self.send({"error":"Open the private studio link printed at startup."},status=403)
                if method == "GET" and path == "/admin/list":
                    albums = db.execute("SELECT album,count(*) FROM photos GROUP BY album").fetchall()
                    shares = db.execute("SELECT token,album,until FROM shares ORDER BY rowid DESC").fetchall()
                    photo_map = {}
                    for pid, palbum in db.execute("SELECT id,album FROM photos ORDER BY id").fetchall():
                        photo_map.setdefault(palbum, []).append(pid)
                    return self.send({"albums":albums,"shares":shares,"album_cap":MAX_ALBUM_PHOTOS,"photos":photo_map})
                admin_photo = re.fullmatch(r"/admin/photo/([0-9]+)", path)
                if method == "GET" and admin_photo:
                    row = db.execute("SELECT image FROM photos WHERE id=?", (int(admin_photo.group(1)),)).fetchone()
                    if row:
                        return self.send(row[0], "image/jpeg")
                    return self.send({"error": "Photo not found."}, status=404)
                if method == "POST":
                    size = int(self.headers.get("Content-Length","0"))
                    if not 0 < size <= MAX_UPLOAD:
                        return self.send({"error":"Choose an image under 12 MB."},status=413)
                    raw = self.rfile.read(size)
                    if len(raw) != size:
                        raise ValueError("Incomplete upload")
                    if path == "/admin/upload":
                        from urllib.parse import unquote
                        album = unquote(self.headers.get("X-Album","")).strip()
                        if not 0 < len(album) <= 100:
                            raise ValueError("Enter an album name (1–100 characters).")
                        image = jpeg(raw)
                        digest = hashlib.sha256(image).hexdigest()
                        db.execute("BEGIN IMMEDIATE")
                        existing = db.execute("SELECT 1 FROM photos WHERE album=? AND hash=?", (album,digest)).fetchone()
                        if not existing:
                            if db.execute("SELECT count(*) FROM photos WHERE album=?", (album,)).fetchone()[0] >= MAX_ALBUM_PHOTOS:
                                raise ValueError(f"Collection capacity reached ({MAX_ALBUM_PHOTOS} photos)")
                            db.execute("INSERT INTO photos(album,hash,image) VALUES(?,?,?)",(album,digest,image))
                        return self.send({"duplicate":bool(existing)})
                    data = json.loads(raw)
                    if path == "/admin/share":
                        album = data["album"]
                        token = secrets.token_urlsafe(24)
                        db.execute("BEGIN IMMEDIATE")
                        if not db.execute("SELECT 1 FROM photos WHERE album=?", (album,)).fetchone():
                            raise ValueError("Upload an album first.")
                        db.execute("INSERT INTO shares VALUES(?,?,?)",(token,album,int(time.time())+90*86400))
                        db.execute("INSERT INTO members SELECT ?,id FROM photos WHERE album=?", (token,album))
                        return self.send({"token":token})
                    if path == "/admin/revoke":
                        db.execute("DELETE FROM members WHERE token=?", (data["token"],))
                        db.execute("DELETE FROM shares WHERE token=?", (data["token"],))
                        return self.send({"ok":True})
            match = re.fullmatch(r"/view/([A-Za-z0-9_-]+)/([0-9]+|list|export)",path)
            if method == "GET" and match:
                token,part=match.groups()
                share=db.execute("SELECT album FROM shares WHERE token=? AND until>?",(token,int(time.time()))).fetchone()
                if share:
                    query=" FROM photos JOIN members ON members.photo=photos.id WHERE members.token=?"
                    if part == "list":
                        return self.send({"album":share[0],"photos":[r[0] for r in db.execute("SELECT id"+query+" ORDER BY id",(token,))]})
                    if part == "export":
                        import tempfile
                        with tempfile.TemporaryFile() as buf:
                            tags=[]
                            with zipfile.ZipFile(buf,"w") as archive:
                                for i,img in db.execute("SELECT id,image"+query+" ORDER BY id",(token,)):
                                    name=f"photos/{i}.jpg"
                                    archive.writestr(name,img)
                                    tags.append(f'<img loading="lazy" style="max-width:100%" src="{name}" alt="Wedding photograph {i}">')
                                archive.writestr("index.html","<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width, initial-scale=1'><h1>"+html.escape(share[0])+"</h1>"+"".join(tags))
                            length=buf.tell()
                            buf.seek(0)
                            self.send_response(200)
                            self.send_header("Content-Type","application/zip")
                            self.send_header("Content-Length",str(length))
                            self.send_header("Cache-Control","no-store")
                            self.send_header("Content-Disposition",'attachment; filename="wedding-album.zip"')
                            self.end_headers()
                            import shutil
                            shutil.copyfileobj(buf,self.wfile)
                            return
                    row=db.execute("SELECT image"+query+" AND photos.id=?",(token,int(part))).fetchone()
                    if row:
                        return self.send(row[0],"image/jpeg")
        self.send({"error":"This link is unavailable."},status=404)

    def dispatch(self):
        try:
            self.route()
        except (ValueError, KeyError, TypeError, OSError, Image.DecompressionBombError, Image.DecompressionBombWarning) as exc:
            if isinstance(exc,(BrokenPipeError,ConnectionResetError)):
                return
            msg = str(exc) if isinstance(exc, ValueError) and str(exc) else "Check the input or use a smaller JPEG, PNG or WebP image."
            self.send({"error": msg}, status=400)

    do_GET = do_POST = dispatch


if __name__ == "__main__":
    initialize()
    server=ThreadingHTTPServer(("127.0.0.1",int(sys.argv[1]) if len(sys.argv)>1 else 8764),Handler)
    print(f"Step in Sync App: http://127.0.0.1:{server.server_port}/app#{ADMIN}",flush=True)
    print(f"Client Portal: http://127.0.0.1:{server.server_port}/client",flush=True)
    print(f"Private studio: http://127.0.0.1:{server.server_port}/#{ADMIN}",flush=True)
    server.serve_forever()
