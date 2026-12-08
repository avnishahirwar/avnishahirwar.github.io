#!/usr/bin/env python3
"""Deploy-time repair of internal links that would 404 on the published site.

The Pages deploy drops the untranslated <locale>/calculators folders to stay
under the size limit, but thousands of pages still link to them. This script
runs on the staged _site folder (never on the repository sources) and:

  1. points a dead /<locale>/... link at the same page without the locale
     prefix when that page is published;
  2. resolves exact _redirects aliases to published local targets, because
     GitHub Pages does not apply Netlify redirect rules;
  3. removes hreflang alternates whose target is not published;
  4. removes sitemap <url> entries whose file is not published;
  5. creates noindex static redirect fallbacks for missing exact aliases;
  6. routes homepage search query normalization through the shared matcher.

Usage: python3 scripts/deploy-fix-dead-links.py _site
"""
import html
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

redirects = {}
rp = os.path.join(root, "_redirects")
if os.path.exists(rp):
    with open(rp, encoding="utf-8", errors="replace") as rules:
        for line in rules:
            parts = line.split()
            if len(parts) >= 2 and all(
                value.startswith("/") and not value.startswith("//")
                and not any(char in value for char in ":*?#")
                for value in parts[:2]
            ):
                redirects[parts[0]] = parts[1]


def exists(path):
    path = path.split("#")[0].split("?")[0]
    p = path.lstrip("/")
    if p == "" or p.endswith("/"):
        return (p + "index.html") in published
    return p in published or (p + "/index.html") in published or (p + ".html") in published


LOCALE = re.compile(r"^/([a-z]{2,3})/(.*)$")
HREF = re.compile(r'(\bhref=)(["\'])(' + re.escape(ORIGIN) + r')?(/[^"\'\s<>]*)\2')
ALT = re.compile(r'[ \t]*<link\b[^>]*\brel=["\']alternate["\'][^>]*\bhreflang=[^>]*>\n?|[ \t]*<link\b[^>]*\bhreflang=[^>]*\brel=["\']alternate["\'][^>]*>\n?', re.I)
HREFVAL = re.compile(r'\bhref=["\']([^"\']+)["\']')
# The inline homepage search must use the exact same normalization as the
# catalogue matcher. This preserves Unicode letters, numbers and marks while
# keeping its acronym and diacritic behavior consistent with regression tests.
HOMEPAGE_NORMALIZER_OLD = "const normalize=value=>String(value||'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();"
HOMEPAGE_NORMALIZER_NEW = "const normalize=value=>FriendlyCalculatorSearchMatcher.normalize(value);"
stats = {"links": 0, "hreflang": 0, "sitemap": 0, "files": 0, "search_normalizers": 0}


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
    path_only = path.split("#", 1)[0].split("?", 1)[0]
    suffix = path[len(path_only):]
    destination = redirects.get(path_only)
    if destination and exists(destination):
        stats["links"] += 1
        return m.group(1) + m.group(2) + (m.group(3) or "") + destination + suffix + m.group(2)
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
        if HOMEPAGE_NORMALIZER_OLD in out:
            if "calculator-search-matcher.js" not in out:
                raise RuntimeError(f"Homepage search normalizer found without shared matcher script: {rel}")
            out = out.replace(HOMEPAGE_NORMALIZER_OLD, HOMEPAGE_NORMALIZER_NEW)
            stats["search_normalizers"] += 1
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

fallbacks = 0
for source, destination in redirects.items():
    if exists(source) or not exists(destination):
        continue
    if not re.fullmatch(r"/[A-Za-z0-9._/-]+", source) or any(
        segment in (".", "..") for segment in source.split("/")
    ):
        continue
    relative = source.lstrip("/")
    if not relative.endswith(".html"):
        relative = relative.rstrip("/") + "/index.html"
    filename = os.path.join(root, relative)
    if os.path.exists(filename):
        continue
    os.makedirs(os.path.dirname(filename), exist_ok=True)
    target = html.escape(destination, quote=True)
    canonical = html.escape(ORIGIN + destination, quote=True)
    with open(filename, "w", encoding="utf-8") as page:
        page.write(
            '<!doctype html><html lang="en"><head><meta charset="utf-8">'
            '<meta name="robots" content="noindex,follow">'
            f'<link rel="canonical" href="{canonical}">'
            f'<meta http-equiv="refresh" content="0;url={target}">'
            '<title>Page moved | Friendly Calculator</title></head>'
            f'<body><p>This page has moved. <a href="{target}">Continue to the new page</a>.</p></body></html>'
        )
    published.add(relative)
    fallbacks += 1

print("Dead-link repair: %(links)d links repointed, %(hreflang)d hreflang alternates removed, "
      "%(sitemap)d sitemap entries removed, %(files)d files changed" % stats)
print(f"Homepage search normalizers routed through shared matcher: {stats['search_normalizers']}")
print(f"Created {fallbacks} static redirect fallbacks for GitHub Pages")
