#!/usr/bin/env python3
"""Declare BreadcrumbList structured data from the breadcrumb the page shows.

Google renders breadcrumb rich results from JSON-LD, not from the visible nav.
Pages that display a breadcrumb but do not declare one lose that SERP treatment.
The trail is read from the page's own <nav aria-label="Breadcrumb"> markup, so
the structured data can never disagree with what a visitor sees.

Idempotent: a page that already declares BreadcrumbList is skipped.

Usage: python3 scripts/add-breadcrumb-schema.py [--dry-run]
"""

from __future__ import annotations

import argparse
import glob
import html
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIGIN = "https://friendlycalculator.in"

NAV_RE = re.compile(r'<nav[^>]+aria-label=["\']Breadcrumb["\'][^>]*>([\s\S]*?)</nav>', re.I)
LINK_RE = re.compile(r'<a[^>]+href=["\']([^"\']+)["\'][^>]*>([\s\S]*?)</a>', re.I)
CANON_RE = re.compile(r'<link[^>]+rel=["\']canonical["\'][^>]+href=["\']([^"\']+)["\']', re.I)
H1_RE = re.compile(r"<h1[^>]*>([\s\S]*?)</h1>", re.I)
TITLE_RE = re.compile(r"<title[^>]*>([\s\S]*?)</title>", re.I)
HEAD_CLOSE_RE = re.compile(r"</head>", re.I)
NOINDEX_RE = re.compile(r'<meta[^>]+name=["\']robots["\'][^>]*noindex', re.I)
HAS_BREADCRUMB_RE = re.compile(r'"@type"\s*:\s*"BreadcrumbList"')


def text_of(fragment: str) -> str:
    return html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", fragment))).strip()


def absolute(href: str) -> str:
    if href.startswith("http"):
        return href
    if href.startswith("/"):
        return ORIGIN + href
    return ORIGIN + "/" + href


def build(doc: str) -> list[dict] | None:
    nav = NAV_RE.search(doc)
    if not nav:
        return None
    crumbs: list[dict] = []
    for href, label in LINK_RE.findall(nav.group(1)):
        name = text_of(label)
        if not name or href.startswith("#"):
            continue
        crumbs.append({"name": name, "item": absolute(href)})
    if not crumbs:
        return None
    leaf = text_of(H1_RE.search(doc).group(1)) if H1_RE.search(doc) else ""
    if not leaf:
        title = TITLE_RE.search(doc)
        leaf = text_of(title.group(1)).split("|")[0].strip() if title else ""
    canon = CANON_RE.search(doc)
    if not leaf or not canon:
        return None
    crumbs.append({"name": leaf, "item": canon.group(1).strip()})
    # collapse duplicates while keeping order
    seen: set[str] = set()
    ordered: list[dict] = []
    for c in crumbs:
        if c["item"] in seen:
            continue
        seen.add(c["item"])
        ordered.append(c)
    if len(ordered) < 2:
        return None
    return [
        {"@type": "ListItem", "position": i, "name": c["name"], "item": c["item"]}
        for i, c in enumerate(ordered, 1)
    ]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    paths: list[str] = []
    for pattern in ("*.html", "calculators/*.html", "calculator/*.html"):
        paths.extend(sorted(glob.glob(os.path.join(ROOT, pattern))))

    added = skipped_existing = no_nav = 0
    samples: list[str] = []
    for path in paths:
        with open(path, encoding="utf-8", errors="ignore") as fh:
            doc = fh.read()
        if NOINDEX_RE.search(doc):
            continue
        if HAS_BREADCRUMB_RE.search(doc):
            skipped_existing += 1
            continue
        items = build(doc)
        if not items:
            no_nav += 1
            continue
        head = HEAD_CLOSE_RE.search(doc)
        if not head:
            no_nav += 1
            continue
        payload = json.dumps(
            {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": items},
            ensure_ascii=False,
        ).replace("</", "<\\/")
        block = f'<script type="application/ld+json">{payload}</script>\n'
        added += 1
        if len(samples) < 3:
            samples.append(f"  {os.path.relpath(path, ROOT)}: " + " > ".join(i["name"] for i in items))
        if not args.dry_run:
            with open(path, "w", encoding="utf-8") as fh:
                fh.write(doc[: head.start()] + block + doc[head.start():])

    for line in samples:
        print(line)
    verb = "would add" if args.dry_run else "added"
    print(
        f"BreadcrumbList schema {verb} on {added} pages | already declared: {skipped_existing}"
        f" | no visible breadcrumb: {no_nav}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
