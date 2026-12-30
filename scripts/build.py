#!/usr/bin/env python3
"""Build the site into _site/.

    python3 scripts/build.py          build
    python3 scripts/build.py --serve  build, then preview at http://localhost:8000

Pages come from pages/*.html. Files there starting with _ are shared pieces.
Placeholders a page can use:

    {{ head }}  {{ nav }}  {{ stats }}  the shared pieces
    {{ cv }}                           the whole resume as HTML
    {{ cards Experience, show 4 }}     homepage cards for one resume section
    {{ updated }}                      month the resume last changed

Everything else in the repo is copied as is, apart from the SKIP list.
The PDF is built separately, by .github/workflows/site.yml.
"""
import datetime
import functools
import http.server
import pathlib
import re
import shutil
import subprocess
import sys

import resume

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "_site"
SKIP = shutil.ignore_patterns(".*", "_site", "pages", "scripts", "*.tex", "*.md", "__pycache__")


def updated():
    """Month of the last commit that touched the resume, or this month."""
    git = subprocess.run(["git", "log", "-1", "--format=%cd", "--date=format:%B %Y", "--", "documents/resume.tex"],
                         cwd=ROOT, capture_output=True, text=True)
    return git.stdout.strip() or datetime.date.today().strftime("%B %Y")


def build():
    sections = resume.parse((ROOT / "documents/resume.tex").read_text(encoding="utf-8"))
    pieces = {p.stem[1:]: p.read_text(encoding="utf-8").strip() for p in (ROOT / "pages").glob("_*.html")}

    def fill(match, home):
        name = match.group(1)
        if name in pieces:
            return pieces[name].replace("{{ home }}", home)
        if name == "cv":
            return resume.cv(sections)
        if name == "updated":
            return updated()
        cards = re.fullmatch(r"cards (.+), show (\d+)", name)
        if cards:
            return resume.cards(sections, cards.group(1), int(cards.group(2)))
        sys.exit("unknown placeholder: " + match.group())

    shutil.rmtree(OUT, ignore_errors=True)
    shutil.copytree(ROOT, OUT, ignore=SKIP)
    for page in (ROOT / "pages").glob("[!_]*.html"):
        home = "" if page.name == "index.html" else "/"
        text = re.sub(r"\{\{ (.+?) \}\}", lambda m: fill(m, home), page.read_text(encoding="utf-8"))
        (OUT / page.name).write_text(text, encoding="utf-8")
    print("built", OUT)


class Preview(http.server.SimpleHTTPRequestHandler):
    """Finds cv.html at /cv, the way GitHub does."""

    def translate_path(self, path):
        found = pathlib.Path(super().translate_path(path))
        return str(found if found.exists() else found.with_suffix(".html"))


if __name__ == "__main__":
    build()
    if "--serve" in sys.argv:
        print("preview at http://localhost:8000 (Ctrl+C to stop)")
        handler = functools.partial(Preview, directory=OUT)
        http.server.ThreadingHTTPServer(("localhost", 8000), handler).serve_forever()
