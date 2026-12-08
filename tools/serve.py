#!/usr/bin/env python3
"""Server di sviluppo senza cache: l'iPad vede subito le modifiche.

Uso: python3 tools/serve.py [porta]   (porta predefinita 8000)
"""
import http.server
import socket
import sys
from functools import partial
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def lan_ip():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("192.0.2.1", 80))  # nessun pacchetto inviato: serve solo a scoprire l'IP locale
            return s.getsockname()[0]
    except OSError:
        return "IP-del-PC"


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    handler = partial(NoCacheHandler, directory=str(ROOT))
    with http.server.ThreadingHTTPServer(("0.0.0.0", port), handler) as httpd:
        print(f"Sul PC:   http://localhost:{port}")
        print(f"Sull'iPad: http://{lan_ip()}:{port}")
        httpd.serve_forever()
