"""Smoke-check the README's local preview routes using Python's standard library.

Run from any directory: python3 /path/to/repository/scripts/check_preview.py
Serves the checkout on an ephemeral loopback port, checks HTTP status, media type,
and PDF signatures, then shuts down. Does not execute browser JavaScript
or validate external services, visual layout, or the contents of the report.
"""

from functools import partial
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import unquote, urljoin, urlsplit
from urllib.request import urlopen


ROUTES = (
    ("/", "index.html", "text/html"),
    ("/resume/", "resume/index.html", "text/html"),
    ("/resume-viewer.js", "resume-viewer.js", "text/javascript"),
    ("/assets/Resume_Sihun_Wang.pdf", "assets/Resume_Sihun_Wang.pdf", "application/pdf"),
    ("/assets/Resume_Sihun_Wang_KO.pdf", "assets/Resume_Sihun_Wang_KO.pdf", "application/pdf"),
    ("/health-agent/", "health-agent/index.html", "text/html"),
    ("/health-agent/report.pdf", "health-agent/report.pdf", "application/pdf"),
)


class ResumeLinks(HTMLParser):
    """Read static PDF anchors, script sources, and the first base href."""

    def __init__(self) -> None:
        super().__init__()
        self.base = None
        self.links = []
        self.scripts = []

    def handle_starttag(self, tag, attrs) -> None:
        attrs = dict(attrs)
        href = attrs.get("href")
        if tag == "base" and href is not None and self.base is None:
            self.base = href
        if tag == "a" and href and urlsplit(href).path.lower().endswith(".pdf"):
            self.links.append(href)
        if tag == "script" and attrs.get("src"):
            self.scripts.append(attrs["src"])


def check_viewer_script_links(root: Path) -> None:
    """Require both resume entry points to reference the local viewer script."""
    origin = "http://preview.local"
    for route, filename in (("/", "index.html"), ("/resume/", "resume/index.html")):
        parser = ResumeLinks()
        parser.feed((root / filename).read_text(encoding="utf-8"))
        base = urljoin(origin + route, parser.base or "")
        targets = [urlsplit(urljoin(base, src)) for src in parser.scripts]
        if not any(
            (target.scheme, target.netloc) == ("http", "preview.local")
            and unquote(target.path) == "/resume-viewer.js"
            for target in targets
        ):
            raise RuntimeError(f"{filename}: no script resolves to local /resume-viewer.js")


def check_resume_links(root: Path) -> None:
    """Require static resume PDF links to target PDF routes covered by the check."""
    parser = ResumeLinks()
    parser.feed((root / "resume/index.html").read_text(encoding="utf-8"))
    origin = "http://preview.local"
    base = urljoin(origin + "/resume/", parser.base or "")
    covered = {route for route, _, media_type in ROUTES if media_type == "application/pdf"}
    if not parser.links:
        raise RuntimeError("Resume page has no static PDF links")
    for href in parser.links:
        target = urlsplit(urljoin(base, href))
        if (target.scheme, target.netloc) != ("http", "preview.local"):
            raise RuntimeError(f"Resume PDF link is not local: {href}")
        if unquote(target.path) not in covered:
            raise RuntimeError(f"Resume PDF link is not covered by smoke check: {href}")


def check_preview(root: Path) -> None:
    """Raise on a missing file, unexpected HTTP response, or invalid PDF signature."""
    for _, filename, _ in ROUTES:
        if not (root / filename).is_file():
            raise FileNotFoundError(f"Required preview file is missing: {filename}")

    check_resume_links(root)
    check_viewer_script_links(root)

    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            for route, _, expected_type in ROUTES:
                url = f"http://127.0.0.1:{server.server_port}{route}"
                with urlopen(url, timeout=10) as response:
                    media_type = response.headers.get_content_type()
                    type_matches = media_type == expected_type or (
                        expected_type == "text/javascript" and media_type == "application/javascript"
                    )
                    if response.status != 200 or not type_matches:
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
