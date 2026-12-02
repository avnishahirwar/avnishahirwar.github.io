#!/usr/bin/env python3
"""Remove hreflang alternates that point at noindex pages, and all hreflang from noindex pages.

Google expects hreflang clusters to contain indexable URLs. Noindex pages remain available,
but they must not participate in reciprocal language clusters.
"""
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIGIN = "https://friendlycalculator.in"
SKIP = {".git", "node_modules", "tests", "artifacts", "docs"}

html_files = []
for directory, dirs, files in os.walk(ROOT):
    dirs[:] = [name for name in dirs if name not in SKIP]
    html_files.extend(
        os.path.join(directory, name)
        for name in files
        if name.lower().endswith(".html")
    )

NOINDEX = re.compile(
    r'<meta\b(?=[^>]*\bname=["\'](?:robots|googlebot)["\'])'
    r'(?=[^>]*\bcontent=["\'][^"\']*\bnoindex\b)[^>]*>',
    re.I,
)
HREFLANG = re.compile(
    r'[ \t]*<link\b'
    r'(?=[^>]*\brel=["\']alternate["\'])'
    r'(?=[^>]*\bhreflang=["\'][^"\']+["\'])'
    r'(?=[^>]*\bhref=["\'][^"\']+["\'])'
    r'[^>]*>[ \t]*\n?',
    re.I,
)
HREF = re.compile(r'\bhref=["\']([^"\']*)["\']', re.I)


def url_to_file(url):
    if url.startswith(ORIGIN):
        url = url[len(ORIGIN):]
    elif not url.startswith("/"):
        return None

    url = url.split("#", 1)[0].split("?", 1)[0]
    if url.endswith("/"):
        url += "index.html"
    else:
        url = url or "/index.html"

    target = os.path.normpath(os.path.join(ROOT, url.lstrip("/")))
    if os.path.commonpath([ROOT, target]) != ROOT:
        return None
    return target


contents = {}
noindex_files = set()
for filename in html_files:
    with open(filename, encoding="utf8", errors="ignore") as handle:
        html = handle.read()
    contents[filename] = html
    if NOINDEX.search(html[:12000]):
        noindex_files.add(os.path.normpath(filename))

changed = 0
removed = 0
for filename, html in contents.items():
    if "hreflang" not in html:
        continue

    self_noindex = os.path.normpath(filename) in noindex_files

    def clean(match):
        global removed
        if self_noindex:
            removed += 1
            return ""
        href_match = HREF.search(match.group(0))
        target = url_to_file(href_match.group(1)) if href_match else None
        if target and os.path.normpath(target) in noindex_files:
            removed += 1
            return ""
        return match.group(0)

    updated = HREFLANG.sub(clean, html)
    if updated != html:
        with open(filename, "w", encoding="utf8") as handle:
            handle.write(updated)
        changed += 1

print("hreflang cleanup:", changed, "pages changed;", removed, "links removed;", len(noindex_files), "noindex pages checked")
