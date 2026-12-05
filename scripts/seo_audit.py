#!/usr/bin/env python3
"""Site-wide technical SEO audit for Friendly Calculator.
Regex-based (fast) pass over every HTML page. Reports gaps, does not modify.
Usage: python3 scripts/seo_audit.py [--json out.json]
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {".git", "node_modules"}

# JSON-LD types we want to see on tool pages
WANTED_SCHEMA = ("WebApplication", "SoftwareApplication", "FAQPage", "BreadcrumbList")


def iter_html(root):
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for name in filenames:
            if name.endswith(".html"):
                yield os.path.join(dirpath, name)


def audit():
    gaps = {
        "total": 0,
        "no_title": 0, "title_too_long": 0, "title_too_short": 0,
        "no_description": 0, "desc_too_long": 0, "desc_too_short": 0,
        "no_canonical": 0, "no_hreflang_en": 0, "no_hreflang_hi": 0,
        "no_h1": 0, "multi_h1": 0,
        "no_og_title": 0, "no_og_desc": 0, "no_og_image": 0, "no_twitter": 0,
        "no_jsonld": 0, "no_wanted_schema": 0,
        "noindex_pages": [], "img_no_alt_total": 0, "img_no_alt_pages": [],
        "missing_meta_examples": {},
    }
    title_seen = {}
    dup_titles = 0

    for path in iter_html(ROOT):
        rel = os.path.relpath(path, ROOT).replace(os.sep, "/")
        gaps["total"] += 1
        try:
            with open(path, encoding="utf-8", errors="ignore") as f:
                html = f.read(400000)
        except OSError:
            continue
        head = html[: html.find("</head>") + 7 if "</head>" in html else 60000]

        m = re.search(r"<title[^>]*>([^<]*)</title>", head)
        title = m.group(1).strip() if m else ""
        if not title:
            gaps["no_title"] += 1
        else:
            if len(title) > 65:
                gaps["title_too_long"] += 1
            elif len(title) < 15:
                gaps["title_too_short"] += 1
            if title in title_seen:
                title_seen[title] += 1
                dup_titles += 1
            else:
                title_seen[title] = 1

        m = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', head)
        desc = m.group(1).strip() if m else ""
        if not desc:
            gaps["no_description"] += 1
            gaps["missing_meta_examples"].setdefault("no_desc", []).append(rel)
        elif len(desc) > 165:
            gaps["desc_too_long"] += 1
        elif len(desc) < 50:
            gaps["desc_too_short"] += 1

        if 'rel="canonical"' not in head:
            gaps["no_canonical"] += 1
            gaps["missing_meta_examples"].setdefault("no_canonical", []).append(rel)
        if 'hreflang="en"' not in head:
            gaps["no_hreflang_en"] += 1
        if 'hreflang="hi"' not in head:
            gaps["no_hreflang_hi"] += 1

        h1s = len(re.findall(r"<h1[\s>]", html))
        if h1s == 0:
            gaps["no_h1"] += 1
        elif h1s > 1:
            gaps["multi_h1"] += 1

        if 'property="og:title"' not in head:
            gaps["no_og_title"] += 1
        if 'property="og:description"' not in head:
            gaps["no_og_desc"] += 1
        if 'property="og:image"' not in head:
            gaps["no_og_image"] += 1
        if 'name="twitter:card"' not in head:
            gaps["no_twitter"] += 1

        if "application/ld+json" not in head:
            gaps["no_jsonld"] += 1
        elif not any(w in head for w in WANTED_SCHEMA):
            gaps["no_wanted_schema"] += 1

        if re.search(r'<meta\s+name="robots"\s+content="noindex', head):
            gaps["noindex_pages"].append(rel)

        imgs = re.findall(r"<img\b[^>]*>", html)
        bad = [i for i in imgs if "alt=" not in i]
        if bad:
            gaps["img_no_alt_total"] += len(bad)
            if len(gaps["img_no_alt_pages"]) < 20:
                gaps["img_no_alt_pages"].append({"page": rel, "count": len(bad)})

    gaps["duplicate_title_instances"] = dup_titles
    gaps["duplicate_title_groups"] = sum(1 for v in title_seen.values() if v > 1)
    gaps["noindex_count"] = len(gaps["noindex_pages"])
    del gaps["noindex_pages"]
    for k in list(gaps["missing_meta_examples"]):
        gaps["missing_meta_examples"][k] = gaps["missing_meta_examples"][k][:10]
    return gaps


if __name__ == "__main__":
    g = audit()
    out = json.dumps(g, indent=1)
    print(out)
    if "--json" in sys.argv:
        with open(sys.argv[sys.argv.index("--json") + 1], "w") as f:
            f.write(out)
