#!/usr/bin/env python3
"""Fail if sitemap.xml does not list every indexable English canonical page.

The sitemap generator reads ~61k files. If it runs while Git is rewriting the
working tree — a pull, rebase or branch switch — some files are momentarily
empty, so their canonical cannot be read and they silently drop out of the
sitemap. That is how 209 live calculator pages left sitemap.xml unnoticed.

This check recomputes the expected set from the current tree and compares it
with sitemap.xml. Exit code 1 means the sitemap must be regenerated on a stable
tree before it is published.

Usage: python3 scripts/verify-sitemap-coverage.py [--verbose]
"""

from __future__ import annotations

import collections
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIGIN = "https://friendlycalculator.in"

# Mirrors scripts/generate-sitemaps.cjs so both agree on what belongs in the
# English/canonical sitemap.
LANGUAGE_PREFIXES = {
    "zh", "hi", "es", "ar", "fr", "bn", "pt", "id", "ur", "ru", "de", "ja",
    "pcm", "arz", "mr", "vi", "te", "sw", "ha", "tr", "pa", "fil", "ta", "yue",
    "wuu", "fa", "ko", "am", "th", "jv", "it", "gu", "kn", "yo", "bho", "nl",
    "pl", "ml", "or", "ne", "si", "uz", "ps", "so", "he", "my", "ro", "sd",
}
EXCLUDED_DIRS = {".git", ".github", "node_modules", "tests", "admin", "avnish-ai", "docs", "extension"}
EXCLUDED_FILES = {"404.html", "offline.html"}
EXCLUDED_PATHS = {
    "calculator/admin.html",
    "google09d3278d6d57b1a4.html",
    "map.html",
    "maps.html",
    "schema/_homepage.html",
    "hi/schema/_homepage.html",
    "calculators/psi-converter.html",
    "seo-meta-tags.html",
}

CANONICAL_TAG_RE = re.compile(r"<link\b[^>]*\brel\s*=\s*[\"']canonical[\"'][^>]*>", re.I)
HREF_RE = re.compile(r"\bhref\s*=\s*[\"']([^\"']+)[\"']", re.I)
NOINDEX_RE = re.compile(
    r"<meta\b[^>]*\bname\s*=\s*[\"'](?:robots|googlebot)[\"'][^>]*\bcontent\s*=\s*[\"'][^\"']*\bnoindex\b"
    r"|<meta\b[^>]*\bcontent\s*=\s*[\"'][^\"']*\bnoindex\b[^\"']*[\"'][^>]*\bname\s*=\s*[\"'](?:robots|googlebot)[\"']",
    re.I,
)
LOC_RE = re.compile(r"<loc>\s*([^<\s]+)\s*</loc>")


def normalize(url: str) -> str:
    """Fold the URL forms GitHub Pages serves for one page into a single key."""
    url = url.rstrip("/")
    return url[: -len("/index.html")] if url.endswith("/index.html") else url


def expected_urls() -> tuple[set[str], collections.Counter]:
    urls: set[str] = set()
    stats: collections.Counter = collections.Counter()
    for root, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if not d.startswith(".") and d not in EXCLUDED_DIRS]
        for name in files:
            if not name.endswith(".html") or name.lower() in EXCLUDED_FILES:
                continue
            rel = os.path.relpath(os.path.join(root, name), ROOT).replace(os.sep, "/")
            if rel in EXCLUDED_PATHS or name == "google09d3278d6d57b1a4.html":
                continue
            stats["files"] += 1
            with open(os.path.join(root, name), encoding="utf-8", errors="ignore") as fh:
                doc = fh.read()
            if NOINDEX_RE.search(doc):
                stats["noindex"] += 1
                continue
            fallback = "/" + (rel[: -len("index.html")] if rel.endswith("index.html") else rel)
            tag = CANONICAL_TAG_RE.search(doc)
            declared = HREF_RE.search(tag.group(0)) if tag else None
            loc = normalize(declared.group(1) if declared else ORIGIN + fallback)
            if loc != normalize(ORIGIN + fallback):
                stats["canonicalised elsewhere"] += 1
                continue
            if rel.split("/")[0] in LANGUAGE_PREFIXES:
                stats["localized"] += 1
                continue
            urls.add(loc)
    return urls, stats


def main() -> int:
    verbose = "--verbose" in sys.argv
    sitemap_path = os.path.join(ROOT, "sitemap.xml")
    if not os.path.exists(sitemap_path):
        print("sitemap.xml is missing")
        return 1
    with open(sitemap_path, encoding="utf-8") as fh:
        listed = {normalize(u) for u in LOC_RE.findall(fh.read())}

    expected, stats = expected_urls()
    missing = sorted(expected - listed)
    extra = sorted(listed - expected)

    print(
        f"sitemap.xml lists {len(listed)} URLs | expected {len(expected)} indexable English canonicals"
        f" | missing {len(missing)} | extra {len(extra)}"
    )
    if verbose or missing:
        for url in missing[:25]:
            print("  missing:", url)
        if len(missing) > 25:
            print(f"  ... and {len(missing) - 25} more")
    if verbose:
        for url in extra[:25]:
            print("  extra:", url)
    if missing:
        print("Run `node scripts/generate-sitemaps.cjs` on a clean tree, then re-check.")
        return 1
    print("Sitemap coverage check passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
