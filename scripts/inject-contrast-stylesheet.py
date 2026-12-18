#!/usr/bin/env python3
"""Inject the global contrast stylesheet into every staged HTML document."""
from __future__ import annotations

import sys
from pathlib import Path

LINK = '<link rel="stylesheet" href="/assets/contrast-fixes.css?v=20261218-contrast">'
MARKER = 'href="/assets/contrast-fixes.css?v=20261218-contrast"'


def main() -> int:
    if len(sys.argv) != 2:
        print(f"usage: {Path(sys.argv[0]).name} STAGED_SITE", file=sys.stderr)
        return 2
    root = Path(sys.argv[1])
    changed = 0
    skipped = 0
    for page in root.rglob("*.html"):
        text = page.read_text(encoding="utf-8", errors="ignore")
        if MARKER in text:
            skipped += 1
            continue
        close = text.lower().find("</head>")
        if close < 0:
            skipped += 1
            continue
        text = text[:close] + "\n" + LINK + "\n" + text[close:]
        page.write_text(text, encoding="utf-8")
        changed += 1
    print(f"contrast stylesheet injected: {changed}; already present or no head: {skipped}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
