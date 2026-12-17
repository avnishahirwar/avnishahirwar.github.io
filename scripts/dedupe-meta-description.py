#!/usr/bin/env python3
"""Keep exactly one meta description per page.

The Hindi catalogue was built in several passes, and some pages ended up with
two `name="description"` tags: the original, full description and a short
generated one. Crawlers only read the first, so the weaker text could win.

This script keeps the longest description (the most specific one) and removes
the rest. Ties keep the first tag, which is the authored one in every sampled
page. Re-running reports zero changes.

Usage:
  python3 scripts/dedupe-meta-description.py --dry-run
  python3 scripts/dedupe-meta-description.py
"""

from __future__ import annotations

import argparse
import html
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCOPE = ("hi",)

TAG_RE = re.compile(r"<meta\b[^>]*\bname\s*=\s*[\"']description[\"'][^>]*>", re.I)
CONTENT_RE = re.compile(r"\bcontent\s*=\s*\"([^\"]*)\"|\bcontent\s*=\s*'([^']*)'", re.I)


def content_of(tag: str) -> str:
    m = CONTENT_RE.search(tag)
    if not m:
        return ""
    return html.unescape(m.group(1) if m.group(1) is not None else m.group(2))


def dedupe(text: str) -> tuple[str, int]:
    tags = list(TAG_RE.finditer(text))
    if len(tags) < 2:
        return text, 0

    keep = 0
    best = len(content_of(tags[0].group(0)).strip())
    for i in range(1, len(tags)):
        length = len(content_of(tags[i].group(0)).strip())
        if length > best:
            best = length
            keep = i

    out = []
    cursor = 0
    removed = 0
    for i, m in enumerate(tags):
        if i == keep:
            continue
        # drop the whole line when the tag sits alone on it
        start, end = m.span()
        line_start = text.rfind("\n", cursor, start) + 1
        line_end = text.find("\n", end)
        if line_end == -1:
            line_end = len(text)
        newline = text[line_end:line_end + 1] == "\n"
        out.append(text[cursor:line_start if newline else start])
        cursor = line_end + 1 if newline else end
        removed += 1
    out.append(text[cursor:])
    return "".join(out), removed


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    changed = pages = 0
    for scope in SCOPE:
        for path in sorted((ROOT / scope).rglob("*.html")):
            text = path.read_text(encoding="utf-8", errors="strict")
            new, removed = dedupe(text)
            if not removed:
                continue
            pages += 1
            changed += removed
            if not args.dry_run:
                path.write_text(new, encoding="utf-8")
            print(f"  {path.relative_to(ROOT)}: removed {removed} duplicate description tag(s)")

    verb = "would remove" if args.dry_run else "removed"
    print(f"{verb} {changed} duplicate meta description tag(s) across {pages} pages")
    return 0


if __name__ == "__main__":
    sys.exit(main())
