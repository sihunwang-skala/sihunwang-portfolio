"""Smoke-check the README's local preview routes using Python's standard library.

Run from any directory: python3 /path/to/repository/scripts/check_preview.py
Serves the checkout on an ephemeral loopback port, checks HTTP status, media type,
and PDF signatures, then shuts down. Does not execute browser JavaScript
or validate external services, visual layout, or the contents of the report.
"""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.request import urlopen


ROUTES = (
    ("/", "index.html", "text/html"),
    ("/resume/", "resume/index.html", "text/html"),
    ("/assets/Resume_Sihun_Wang.pdf", "assets/Resume_Sihun_Wang.pdf", "application/pdf"),
    ("/assets/Resume_Sihun_Wang_KO.pdf", "assets/Resume_Sihun_Wang_KO.pdf", "application/pdf"),
    ("/health-agent/", "health-agent/index.html", "text/html"),
    ("/health-agent/report.pdf", "health-agent/report.pdf", "application/pdf"),
)


def check_preview(root: Path) -> None:
    """Raise on a missing file, unexpected HTTP response, or invalid PDF signature."""
    for _, filename, _ in ROUTES:
        if not (root / filename).is_file():
            raise FileNotFoundError(f"Required preview file is missing: {filename}")

    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            for route, _, expected_type in ROUTES:
                url = f"http://127.0.0.1:{server.server_port}{route}"
                with urlopen(url, timeout=10) as response:
                    media_type = response.headers.get_content_type()
                    if response.status != 200 or media_type != expected_type:
                        raise RuntimeError(
                            f"{route}: expected 200 {expected_type}, "
                            f"got {response.status} {media_type}"
                        )
                    if expected_type == "application/pdf" and response.read(5) != b"%PDF-":
                        raise RuntimeError(f"{route}: invalid PDF signature")
                    # Drain the body so the local server finishes the response cleanly.
                    while response.read(65536):
                        pass
                print(f"PASS {route} (200 {expected_type})")
        finally:
            server.shutdown()
            worker.join()


if __name__ == "__main__":
    check_preview(Path(__file__).resolve().parents[1])
