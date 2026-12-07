#!/usr/bin/env python3
"""Deploy-time repair of internal links that would 404 on the published site.

The Pages deploy drops the untranslated <locale>/calculators folders to stay
under the size limit, but thousands of pages still link to them. This script
runs on the staged _site folder (never on the repository sources) and:

  1. points a dead /<locale>/... link at the same page without the locale
     prefix when that page is published;
  2. removes hreflang alternates whose target is not published;
  3. removes sitemap <url> entries whose file is not published.

Usage: python3 scripts/deploy-fix-dead-links.py _site
"""
import os
import re
import sys

ORIGIN = "https://friendlycalculator.in"
root = sys.argv[1] if len(sys.argv) > 1 else "_site"

published = set()
for d, _, fs in os.walk(root):
    rel = os.path.relpath(d, root).replace(os.sep, "/")
    for f in fs:
        published.add(f if rel == "." else rel + "/" + f)

redirects = set()
rp = os.path.join(root, "_redirects")
if os.path.exists(rp):
    for line in open(rp, encoding="utf-8", errors="replace"):
        parts = line.split()
        if len(parts) >= 2 and parts[0].startswith("/") and ":" not in parts[0] and "*" not in parts[0]:
            redirects.add(parts[0].rstrip("/"))


def exists(path):
    path = path.split("#")[0].split("?")[0]
    if path.rstrip("/") in redirects:
        return True
    p = path.lstrip("/")
    if p == "" or p.endswith("/"):
        return (p + "index.html") in published
    return p in published or (p + "/index.html") in published or (p + ".html") in published


LOCALE = re.compile(r"^/([a-z]{2,3})/(.*)$")
HREF = re.compile(r'(\bhref=)(["\'])(' + re.escape(ORIGIN) + r')?(/[^"\'\s<>]*)\2')
ALT = re.compile(r'[ \t]*<link\b[^>]*\brel=["\']alternate["\'][^>]*\bhreflang=[^>]*>\n?|[ \t]*<link\b[^>]*\bhreflang=[^>]*\brel=["\']alternate["\'][^>]*>\n?', re.I)
HREFVAL = re.compile(r'\bhref=["\']([^"\']+)["\']')
stats = {"links": 0, "hreflang": 0, "sitemap": 0, "files": 0}


def fix_alt(m):
    h = HREFVAL.search(m.group(0))
    if h and h.group(1).startswith(ORIGIN):
        if not exists(h.group(1)[len(ORIGIN):] or "/"):
            stats["hreflang"] += 1
            return ""
    return m.group(0)


def fix_href(m):
    path = m.group(4)
    if path.startswith("//") or exists(path):
        return m.group(0)
    lm = LOCALE.match(path)
    if lm and exists("/" + lm.group(2)):
        stats["links"] += 1
        return m.group(1) + m.group(2) + (m.group(3) or "") + "/" + lm.group(2) + m.group(2)
    return m.group(0)


for rel in sorted(published):
    full = os.path.join(root, rel)
    if rel.endswith(".html"):
        try:
            src = open(full, encoding="utf-8").read()
        except UnicodeDecodeError:
            continue
        out = ALT.sub(fix_alt, src)
        out = HREF.sub(fix_href, out)
    elif rel.endswith(".xml") and "sitemap" in rel:
        src = open(full, encoding="utf-8", errors="replace").read()

        def fix_url(m):
            loc = re.search(r"<loc>\s*([^<\s]+)\s*</loc>", m.group(0))
            if loc and loc.group(1).startswith(ORIGIN) and not exists(loc.group(1)[len(ORIGIN):] or "/"):
                stats["sitemap"] += 1
                return ""
            return m.group(0)

        out = re.sub(r"[ \t]*<url>.*?</url>\n?", fix_url, src, flags=re.S)
    else:
        continue
    if out != src:
        stats["files"] += 1
        with open(full, "w", encoding="utf-8") as fh:
            fh.write(out)

print("Dead-link repair: %(links)d links repointed, %(hreflang)d hreflang alternates removed, "
      "%(sitemap)d sitemap entries removed, %(files)d files changed" % stats)
