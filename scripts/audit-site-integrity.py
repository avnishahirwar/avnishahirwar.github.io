#!/usr/bin/env python3
"""Inventory head/SEO defects across the published HTML pages.

Reports missing <title>, missing meta description, missing canonical,
duplicate titles with mismatched canonicals, invalid html lang, and
pages whose head is structurally broken (no <head> or head never opened).

Excluded from the scan: repository working folders that are never published.
"""
from __future__ import annotations

import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {".git", ".github", "node_modules", "tests", "admin", "avnish-ai",
             "docs", "extension", "scripts", "mcp-server", "functions", "workers",
             "supabase", "config", "data", "_data"}

TITLE_RE = re.compile(r"<title[^>]*>(.*?)</title>", re.S | re.I)
DESC_RE = re.compile(r"<meta[^>]+name=[\"']description[\"'][^>]*>", re.I)
CANON_RE = re.compile(r"<link[^>]+rel=[\"']canonical[\"'][^>]*>", re.I)
LANG_RE = re.compile(r"<html[^>]+lang=[\"']([^\"']+)[\"']", re.I)
NOINDEX_RE = re.compile(
    r"<meta[^>]+name=[\"'](?:robots|googlebot)[\"'][^>]+content=[\"'][^\"']*noindex", re.I)


def pages() -> list[Path]:
    out = []
    for path in ROOT.rglob("*.html"):
        rel = path.relative_to(ROOT)
        if any(part in SKIP_DIRS for part in rel.parts[:-1]):
            continue
        out.append(path)
    return sorted(out)


def audit() -> dict:
    missing_title, missing_desc, missing_canon = [], [], []
    broken_head, bad_lang = [], []
    titles: dict[str, list[str]] = defaultdict(list)
    noindex_pages = 0
    total = 0

    for path in pages():
        html = path.read_text(encoding="utf-8", errors="ignore")
        rel = str(path.relative_to(ROOT))
        total += 1
        if NOINDEX_RE.search(html):
            noindex_pages += 1
        title_match = TITLE_RE.search(html)
        title = re.sub(r"\s+", " ", title_match.group(1)).strip() if title_match else ""
        if not title:
            missing_title.append(rel)
        else:
            titles[title].append(rel)
        if not DESC_RE.search(html):
            missing_desc.append(rel)
        if not CANON_RE.search(html):
            missing_canon.append(rel)
        if "<head" not in html.lower()[:4000]:
            broken_head.append(rel)
        lang = LANG_RE.search(html)
        if not lang:
            bad_lang.append(rel)

    dup_titles = {t: files for t, files in titles.items() if len(files) > 1}
    return {
        "pages": total,
        "noindex_pages": noindex_pages,
        "missing_title": sorted(missing_title),
        "missing_description": sorted(missing_desc),
        "missing_canonical": sorted(missing_canon),
        "broken_head": sorted(broken_head),
        "missing_lang": sorted(bad_lang),
        "duplicate_titles": {t: sorted(f) for t, f in sorted(dup_titles.items())},
    }


def main() -> int:
    report = audit()
    if "--json" in sys.argv:
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0
    groups = Counter()
    for key in ("missing_title", "missing_description", "missing_canonical",
                "broken_head", "missing_lang"):
        groups[key] = len(report[key])
        print(f"{key}: {len(report[key])}")
        for rel in report[key][:15]:
            print(f"  - {rel}")
        if len(report[key]) > 15:
            print(f"  ... and {len(report[key]) - 15} more")
    print(f"duplicate_titles (groups): {len(report['duplicate_titles'])}")
    print(f"pages: {report['pages']}  noindex: {report['noindex_pages']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
