import asyncio
import gzip
import hashlib
import html
import json
import os
import re
import time
import types
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from shell_core import Shell

# The Apps runtime installs nothing, so this serves with the standard library only: one `respond`, reached by the `python app.py`
# server below (the App) and by the small ASGI call `app` (the hosted run's uvicorn and the tests' client).
ROOT = os.path.dirname(os.path.abspath(__file__))
STATIC = os.path.join(ROOT, "static")
ASSET_TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
               ".json": "application/json", ".map": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
               ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".ico": "image/x-icon", ".woff2": "font/woff2"}
NO_ASSET = "the App serves no file of that type"
COMPRESS_MIN_BYTES = 1024
shell = Shell(ROOT)
TITLE_TAG = re.compile(r"<title>.*?</title>", re.IGNORECASE | re.DOTALL)


def titled_index(text: str, title: str) -> str:
    tag = f"<title>{html.escape(title)}</title>"
    if TITLE_TAG.search(text):
        return TITLE_TAG.sub(lambda _m: tag, text, count=1)
    return re.sub(r"(<head[^>]*>)", lambda m: m.group(1) + tag, text, count=1, flags=re.IGNORECASE) if "<head" in text.lower() else tag + text


def json_reply(payload, status=200, headers=None):
    body = json.dumps(payload, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode("utf-8")
    return status, dict(headers or {}, **{"content-type": "application/json"}), body


def static_reply(path: str, request_headers: dict):
    full = os.path.realpath(os.path.join(STATIC, *[p for p in path.split("/") if p]))
    if os.path.commonpath([full, os.path.realpath(STATIC)]) != os.path.realpath(STATIC) or not os.path.isfile(full):
        return 404, {"content-type": "text/plain; charset=utf-8"}, b"Not Found"
    kind = ASSET_TYPES.get(os.path.splitext(full)[1].lower())
    if kind is None:
        return json_reply({"error": NO_ASSET}, 404)
    stat = os.stat(full)
    etag = '"' + hashlib.md5(f"{stat.st_mtime}-{stat.st_size}".encode()).hexdigest() + '"'
    headers = {"content-type": kind, "cache-control": "no-cache", "etag": etag}
    if request_headers.get("if-none-match") == etag:
        return 304, headers, b""
    with open(full, "rb") as handle:
        return 200, headers, handle.read()


def respond(method: str, target: str, request_headers: dict, body: bytes):
    """One request in, (status, headers, body) out: the routes, the asset types, gzip and nosniff the App always had."""
    started = time.perf_counter()
    parts = urllib.parse.urlsplit(target)
    path = urllib.parse.unquote(parts.path)
    if path == "/health":
        reply = json_reply({"ok": True, "pages": len(shell.pages)}) if method == "GET" else json_reply({"detail": "Method Not Allowed"}, 405)
    elif path.startswith("/api/"):
        if method not in ("GET", "POST"):
            reply = json_reply({"detail": "Method Not Allowed"}, 405)
        else:
            query = dict(urllib.parse.parse_qsl(parts.query, keep_blank_values=True))
            status, payload = shell.handle(method, path[len("/api/"):], query, request_headers, body)
            spent = (time.perf_counter() - started) * 1000
            reply = json_reply(payload, status, {"cache-control": "no-store", "server-timing": f"app;dur={spent:.1f}"})
    elif method != "GET":
        reply = json_reply({"detail": "Method Not Allowed"}, 405)
    elif path in ("/", "/index.html"):
        with open(os.path.join(STATIC, "index.html"), encoding="utf-8") as handle:
            text = titled_index(handle.read(), shell.tab_title())
        reply = 200, {"content-type": ASSET_TYPES[".html"], "cache-control": "no-cache"}, text.encode("utf-8")
    else:
        reply = static_reply(path, request_headers)
    status, headers, payload = reply
    headers = dict(headers, **{"x-content-type-options": "nosniff"})
    if "gzip" in request_headers.get("accept-encoding", "").lower():
        headers["vary"] = "Accept-Encoding"
        if status == 200 and len(payload) >= COMPRESS_MIN_BYTES:
            payload, headers["content-encoding"] = gzip.compress(payload, 5, mtime=0), "gzip"
    headers["content-length"] = str(len(payload))
    return status, headers, payload


async def app(scope, receive, send):
    if scope["type"] == "lifespan":
        while True:
            message = await receive()
            await send({"type": message["type"] + ".complete"})
            if message["type"] == "lifespan.shutdown":
                return
    body = b""
    while True:
        message = await receive()
        body += message.get("body", b"")
        if not message.get("more_body"):
            break
    headers = {k.decode("latin-1").lower(): v.decode("latin-1") for k, v in scope["headers"]}
    target = scope["raw_path"].decode("latin-1") if scope.get("raw_path") else scope["path"]
    if scope.get("query_string"):
        target += "?" + scope["query_string"].decode("latin-1")
    status, out, payload = await asyncio.to_thread(respond, scope["method"], target, headers, body)
    await send({"type": "http.response.start", "status": status, "headers": [(k.encode("latin-1"), v.encode("latin-1")) for k, v in out.items()]})
    await send({"type": "http.response.body", "body": payload})


# The route table the tests read (path and the function that answers it), as the framework this replaced kept it.
app.routes = [types.SimpleNamespace(path="/", endpoint=respond)]


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def handle_one(self):
        size = int(self.headers.get("content-length") or 0)
        headers = {k.lower(): v for k, v in self.headers.items()}
        status, out, payload = respond(self.command, self.path, headers, self.rfile.read(size) if size else b"")
        self.send_response(status)
        for key, value in out.items():
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(payload)

    do_GET = do_POST = do_PUT = do_DELETE = do_PATCH = handle_one

    def log_message(self, *_args):
        pass


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", int(os.environ.get("DATABRICKS_APP_PORT") or 8000)), Handler).serve_forever()
