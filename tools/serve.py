#!/usr/bin/env python3
"""Preview public/ locally WITH the headers from public/_headers (CSP, Trusted Types, …).

    python tools/serve.py [port]        → http://localhost:8000/

Like `python -m http.server`, but it applies the Cloudflare-style _headers file, so CSP problems
show up in the browser console before deploying. It also serves 404.html for missing paths.
HSTS and upgrade-insecure-requests are dropped because localhost is plain HTTP.
Python 3.10+, standard library only.
"""
from __future__ import annotations

import fnmatch
import http.server
import sys
from functools import partial
from pathlib import Path

PUBLIC = Path(__file__).resolve().parent.parent / "public"
LOCAL_ONLY_DROP = {"strict-transport-security"}


def parse_headers(path: Path) -> list[tuple[str, list[tuple[str, str]]]]:
    rules: list[tuple[str, list[tuple[str, str]]]] = []
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        if not line[0].isspace():
            rules.append((line.strip(), []))
        elif rules and ":" in line:
            name, value = line.strip().split(":", 1)
            rules[-1][1].append((name.strip(), value.strip()))
    return rules


class Handler(http.server.SimpleHTTPRequestHandler):
    rules = parse_headers(PUBLIC / "_headers")

    def end_headers(self) -> None:
        url = self.path.split("?", 1)[0]
        for pattern, headers in self.rules:
            if fnmatch.fnmatch(url, pattern.replace(":splat", "*")):
                for name, value in headers:
                    if name.lower() in LOCAL_ONLY_DROP:
                        continue
                    if name.lower() == "cache-control" and getattr(self, "_is_error", False):
                        continue    # never let the browser cache a 404 for a file added later
                    if name.lower() == "content-security-policy":
                        value = value.replace("upgrade-insecure-requests;", "").replace("; upgrade-insecure-requests", "")
                    self.send_header(name, value)
        super().end_headers()

    def send_error(self, code: int, message: str | None = None, explain: str | None = None) -> None:
        self._is_error = True
        page = PUBLIC / "404.html"
        if code == 404 and page.exists():
            body = page.read_bytes()
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().send_error(code, message, explain)


def main() -> None:
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    server = http.server.ThreadingHTTPServer(("127.0.0.1", port), partial(Handler, directory=str(PUBLIC)))
    print(f"Serving public/ with _headers on http://localhost:{port}/  (Ctrl+C to stop)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
