"""Local preview server for the exercise videos: serves this folder on 127.0.0.1 without browser caching, so an
edited exercise or rig.js shows on the next reload. Usage: python video/sunucu.py [port] (default 5190)."""
import functools
import http.server
import pathlib
import sys


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5190
    handler = functools.partial(NoCacheHandler, directory=str(pathlib.Path(__file__).parent))
    with http.server.ThreadingHTTPServer(("127.0.0.1", port), handler) as server:
        print(f"Preview: http://127.0.0.1:{port}/onizleme.html?egzersiz=kopru-kurma")
        server.serve_forever()
