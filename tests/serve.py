"""Local static server that sends the same headers as vercel.json, so the CSP is tested before deploying.

Usage (from the project root):  python3 tests/serve.py 4100
"""
import http.server
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RULES = json.loads((ROOT / "vercel.json").read_text())["headers"]


def pattern(source):
    # vercel "source" uses path-to-regexp; "/(.*)" and "/fonts/(.*)" are enough here.
    return re.compile("^" + source.replace("(.*)", ".*") + "$")


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        path = self.path.split("?")[0]
        for rule in RULES:
            if pattern(rule["source"]).match(path):
                for h in rule["headers"]:
                    self.send_header(h["key"], h["value"])
        super().end_headers()

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 4100
    http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
