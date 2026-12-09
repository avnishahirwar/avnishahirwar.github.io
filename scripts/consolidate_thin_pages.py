#!/usr/bin/env python3
"""Consolidate near-duplicate calculator pages (AdSense low-value-content cure).

For every variant page listed in reports/thin-content-clusters.json:
  - every repo copy (calculators/ and <locale>/calculators/) becomes
    noindex,follow with rel=canonical pointing at the primary page;
  - its URL is removed from every sitemap*.xml in the repo root.
Also fixes the homepage-family hreflang defects:
  - drops hreflang="en-gb" alternates that duplicate the uk target
    (uk is the Ukrainian language code, en-gb must not point at /uk/);
  - rewrites hreflang="ml"|"uk" href="/xx/" to the explicit /xx/index.html
    form used by all other locales.
Idempotent. Prints a summary.
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://friendlycalculator.in"
SKIP = {".git", "node_modules"}
report = json.load(open(os.path.join(ROOT, "reports", "thin-content-clusters.json")))
variants = {v for c in report["detail"] for v in c["variants"]}
primaries = {c["primary"]: c["primary_title"] for c in report["detail"]}

stat = {"noindexed": 0, "canonical_fixed": 0, "sitemap_removed": 0,
        "sitemap_files": 0, "engb_removed": 0, "locale_href_fixed": 0, "files_touched": 0}

variant_slug_set = {s[:-5] for s in variants}


def iter_html(root):
    for dp, dn, fn in os.walk(root):
        dn[:] = [d for d in dn if d not in SKIP]
        for f in fn:
            if f.endswith(".html"):
                yield os.path.join(dp, f)


# ---- 1. noindex + canonical on variant copies across locales ----
for path in iter_html(ROOT):
    rel = os.path.relpath(path, ROOT).replace(os.sep, "/")
    base = os.path.basename(rel)[:-5]
    if base not in variant_slug_set:
        continue
    # find matching primary slug for canonical target
    primary = None
    for c in report["detail"]:
        if base in {v[:-5] for v in c["variants"]}:
            primary = c["primary"][:-5]
            break
    if not primary:
        continue
    src = open(path, encoding="utf-8", errors="ignore").read()
    orig = src
    if 'rel="canonical"' in src:
        src = re.sub(r'<link rel="canonical" href="[^"]*">',
                     f'<link rel="canonical" href="{BASE}/calculators/{primary}.html">', src, count=1)
    else:
        hc = src.find("</head>")
        src = src[:hc] + f'\n<link rel="canonical" href="{BASE}/calculators/{primary}.html">\n' + src[hc:]
    if 'name="robots"' in src:
        src = re.sub(r'<meta name="robots" content="[^"]*">',
                     '<meta name="robots" content="noindex,follow">', src, count=1)
    else:
        hc = src.find("</head>")
        src = src[:hc] + '\n<meta name="robots" content="noindex,follow">\n' + src[hc:]
    if src != orig:
        open(path, "w", encoding="utf-8").write(src)
        stat["noindexed"] += 1
        stat["files_touched"] += 1

# ---- 2. remove variant URLs from sitemaps ----
for sm in sorted(os.listdir(ROOT)):
    if not (sm.startswith("sitemap") and sm.endswith(".xml")):
        continue
    p = os.path.join(ROOT, sm)
    s = open(p, encoding="utf-8", errors="ignore").read()
    orig = s
    changed = 0
    def drop(m):
        global_changed = None
        loc = re.search(r"<loc>\s*([^<\s]+)\s*</loc>", m.group(0))
        if loc:
            path = loc.group(1)[len(BASE):].lstrip("/")
            if path in variants or (path.startswith("calculators/") and os.path.basename(path)[:-5] in variant_slug_set):
                stat["sitemap_removed"] += 1
                return ""
        return m.group(0)
    s = re.sub(r"[ \t]*<url>.*?</url>\n?", drop, s, flags=re.S)
    if s != orig:
        open(p, "w", encoding="utf-8").write(s)
        stat["sitemap_files"] += 1

# ---- 3. hreflang fixes ----
ENGB = re.compile(r'[ \t]*<link\b[^>]*hreflang="en-gb"[^>]*>\n?', re.I)
UK = re.compile(r'hreflang="uk"')
LOCFIX = re.compile(r'(<link\b[^>]*hreflang="(ml|uk)"[^>]*href=")' + re.escape(BASE) + r'/\2/"')

for path in iter_html(ROOT):
    src = open(path, encoding="utf-8", errors="ignore").read()
    head = src[: src.find("</head>") + 7 if "</head>" in src else 30000]
    if 'hreflang="en-gb"' not in head and 'hreflang="ml" href="' + BASE + '/ml/"' not in head and 'hreflang="uk" href="' + BASE + '/uk/"' not in head:
        continue
    orig = src
    if 'hreflang="en-gb"' in head and UK.search(head):
        src = ENGB.sub("", src, count=1)
        stat["engb_removed"] += 1
    new = LOCFIX.sub(lambda m: m.group(1) + BASE + "/" + m.group(2) + "/index.html", src)
    if new != src:
        stat["locale_href_fixed"] += 1
        src = new
    if src != orig:
        open(path, "w", encoding="utf-8").write(src)
        stat["files_touched"] += 1

print(json.dumps(stat, indent=1))
