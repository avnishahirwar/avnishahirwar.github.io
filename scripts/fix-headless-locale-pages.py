#!/usr/bin/env python3
"""Restore the missing document wrapper on headless locale pages.

49 locale copies of calculator/sub-tools.html and 49 of news/official-updates.html
begin at <meta property="og:type"> and only reach </head><body> later in the
file: the opening doctype, <html lang>, <head>, <title>, description, robots and
canonical were never written. Browsers repair this silently, but crawlers get a
page with no title and no canonical, which is exactly the duplicate/thin signal
AdSense review penalises.

The visible copy is still English, so each page is consolidated with
noindex,follow plus a canonical pointing at the English original. Files that
carry no </head> at all (the Google site-verification token and the embed
snippet fragment) are intentionally left untouched.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://friendlycalculator.in"
SKIP_DIRS = {".git", ".github", "node_modules", "docs", "tests", "scripts",
             "admin", "avnish-ai", "extension", "functions", "workers",
             "supabase", "config", "data", "_data", "mcp-server"}
LOCALE_RE = re.compile(r"^[a-z]{2,3}$")
TITLE_RE = re.compile(r"<title[^>]*>(.*?)</title>", re.S | re.I)
DESC_RE = re.compile(
    r'<meta[^>]+name=["\']description["\'][^>]*content=["\']([^"\']*)["\']', re.I)


def clean(value: str) -> str:
    return re.sub(r"\s+", " ", value).strip()


def url_for(rel: Path) -> str:
    s = str(rel).replace("\\", "/")
    if s.endswith("/index.html"):
        s = s[: -len("index.html")]
    elif s == "index.html":
        return SITE + "/"
    return f"{SITE}/{s}"


def main() -> int:
    dry = "--dry-run" in sys.argv
    fixed = []
    for path in sorted(ROOT.rglob("*.html")):
        rel = path.relative_to(ROOT)
        if any(part in SKIP_DIRS for part in rel.parts[:-1]):
            continue
        html = path.read_text(encoding="utf-8", errors="ignore")
        if re.search(r"<html\b", html, re.I) or "<title" in html.lower():
            continue
        if "</head>" not in html.lower():
            continue  # verification token / fragment: not a document
        parts = rel.parts
        is_locale = len(parts) > 1 and LOCALE_RE.fullmatch(parts[0]) is not None
        lang = parts[0] if is_locale else "en"
        source = ROOT.joinpath(*parts[1:]) if is_locale else path
        title = desc = ""
        if source.exists():
            src = source.read_text(encoding="utf-8", errors="ignore")
            tm, dm = TITLE_RE.search(src), DESC_RE.search(src)
            title = clean(tm.group(1)) if tm else ""
            desc = clean(dm.group(1)) if dm else ""
        if not title:
            h1 = re.search(r"<h1[^>]*>(.*?)</h1>", html, re.S | re.I)
            title = clean(re.sub(r"<[^>]+>", "", h1.group(1))) + " | Friendly Calculator" if h1 else "Friendly Calculator"
        if not desc:
            desc = title

        block = (
            f'<!doctype html><html lang="{lang}"><head>'
            '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f"<title>{title}</title>"
            f'<meta name="description" content="{desc}">'
            '<meta name="robots" content="noindex,follow">'
            f'<link rel="canonical" href="{url_for(source.relative_to(ROOT))}">'
        )
        fixed.append(str(rel))
        if not dry:
            path.write_text(block + html, encoding="utf-8")

    print(("would repair " if dry else "repaired ") + str(len(fixed)) + " headless pages")
    for f in fixed[:6]:
        print("  -", f)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
