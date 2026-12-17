#!/usr/bin/env python3
"""Give every indexable page a self-referencing canonical tag.

A page with no canonical lets crawlers (and the sitemap generator's
fallback) guess the URL. Google then has to pick one of the duplicates
itself. This adds the missing tag to Hindi pages whose canonical is absent,
skipping pages that are explicitly noindex.

Idempotent: a second run reports zero changes.

Usage:
  python3 scripts/add-self-canonical.py --dry-run
  python3 scripts/add-self-canonical.py
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://friendlycalculator.in"
SCOPE = ("hi",)

CANON_RE = re.compile(r"<link\b[^>]*\brel\s*=\s*[\"']canonical[\"'][^>]*>", re.I)
NOINDEX_RE = re.compile(r"<meta\b[^>]*\bname\s*=\s*[\"'](?:robots|googlebot)[\"'][^>]*\bnoindex\b", re.I)
NOINDEX_RE2 = re.compile(r"<meta\b[^>]*\bcontent\s*=\s*[\"'][^\"']*\bnoindex\b[^\"']*[\"'][^>]*\bname\s*=\s*[\"'](?:robots|googlebot)[\"']", re.I)


def url_for(path: Path) -> str:
    rel = path.relative_to(ROOT).as_posix()
    if rel.endswith("/index.html"):
        rel = rel[: -len("index.html")]
    return f"{SITE}/{rel}"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    added = checked = 0
    for scope in SCOPE:
        for path in sorted((ROOT / scope).rglob("*.html")):
            checked += 1
            text = path.read_text(encoding="utf-8", errors="strict")
            if CANON_RE.search(text):
                continue
            if NOINDEX_RE.search(text) or NOINDEX_RE2.search(text):
                continue
            tag = f'<link href="{url_for(path)}" rel="canonical">'
            head_end = text.lower().find("</head>")
            if head_end == -1:
                continue
            new = text[:head_end] + tag + "\n" + text[head_end:]
            added += 1
            if not args.dry_run:
                path.write_text(new, encoding="utf-8")
            print(f"  {path.relative_to(ROOT)}: canonical → {url_for(path)}")

    verb = "would add" if args.dry_run else "added"
    print(f"{verb} {added} canonical tag(s); {checked} pages checked")
    return 0


if __name__ == "__main__":
    sys.exit(main())
