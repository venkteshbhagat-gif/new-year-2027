"""Tiny zero-dependency preview server for the hand-painted Pinterest scrapbook preview."""

from __future__ import annotations

import mimetypes
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
ASSETS_DIR = ROOT / "assets"
HOST = "127.0.0.1"
PORT = 3001

ROUTES = {
    "/": ROOT / "preview.html",
    "/preview.html": ROOT / "preview.html",
    "/preview.css": ROOT / "preview.css",
    "/preview.js": ROOT / "preview.js",
}


class HandpaintedHandler(BaseHTTPRequestHandler):
    def _serve(self, head_only: bool = False) -> None:
        pathname = urlsplit(self.path).path
        target = ROUTES.get(pathname)

        if target is None and pathname.startswith("/assets/"):
            filename = pathname.removeprefix("/assets/")
            if "/" not in filename and "\\" not in filename and ".." not in filename:
                candidate = ASSETS_DIR / filename
                if candidate.is_file():
                    target = candidate

        if target is None or not target.is_file():
            body = b"Not Found"
            self.send_response(404)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if not head_only:
                self.wfile.write(body)
            return

        content_type, _ = mimetypes.guess_type(target.name)
        if not content_type:
            content_type = "application/octet-stream"
        if content_type.startswith("text/") or content_type == "application/javascript":
            content_type = f"{content_type}; charset=utf-8"

        data = target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        if not head_only:
            self.wfile.write(data)

    def do_GET(self) -> None:
        self._serve(head_only=False)

    def do_HEAD(self) -> None:
        self._serve(head_only=True)


def main() -> None:
    server = ThreadingHTTPServer((HOST, PORT), HandpaintedHandler)
    print(f"Hand-painted scrapbook preview running at http://{HOST}:{PORT}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
