#!/usr/bin/env python3
"""Inject the approved Prime visual layer and contrast fixes into every staged HTML page."""
from __future__ import annotations

import re
import sys
from pathlib import Path

PRIME_LINK = '<link rel="stylesheet" href="/assets/prime-theme.css?v=20261218-prime-v1">'
PRIME_MARKER = 'href="/assets/prime-theme.css?v=20261218-prime-v1"'
CONTRAST_LINK = '<link rel="stylesheet" href="/assets/contrast-fixes.css?v=20261218-contrast">'
CONTRAST_MARKER = 'href="/assets/contrast-fixes.css?v=20261218-contrast"'

PRIME_HREF = re.compile(
    r'<link\\b(?=[^>]*\\bhref=["\\']/assets/prime-theme\\.css(?:\\?[^"\\']*)?["\\'])[^>]*>\\s*',
    re.IGNORECASE,
)
CONTRAST_HREF = re.compile(
    r'<link\\b(?=[^>]*\\bhref=["\\']/assets/contrast-fixes\\.css(?:\\?[^"\\']*)?["\\'])[^>]*>\\s*',
    re.IGNORECASE,
)


def normalize_head(document: str) -> tuple[str, bool]:
    close = document.lower().find("</head>")
    if close < 0:
        return document, False

    head, tail = document[:close], document[close:]
    prime_links = PRIME_HREF.findall(head)
    contrast_links = CONTRAST_HREF.findall(head)
    prime_pos = head.find(PRIME_MARKER)
    contrast_pos = head.find(CONTRAST_MARKER)

    if (
        len(prime_links) == 1
        and len(contrast_links) == 1
        and prime_pos >= 0
        and contrast_pos > prime_pos
    ):
        return document, False

    # Normalize only these two stylesheet links. All other head content remains untouched.
    head = PRIME_HREF.sub("", head)
    head = CONTRAST_HREF.sub("", head)
    head = head.rstrip() + "\\n" + PRIME_LINK + "\\n" + CONTRAST_LINK + "\\n"
    return head + tail, True


def main() -> int:
    if len(sys.argv) != 2:
        print(f"usage: {Path(sys.argv[0]).name} STAGED_SITE", file=sys.stderr)
        return 2

    root = Path(sys.argv[1])
    if not root.is_dir():
        print(f"staged site directory does not exist: {root}", file=sys.stderr)
        return 2

    changed = 0
    already_current = 0
    skipped = 0

    for page in root.rglob("*.html"):
        document = page.read_text(encoding="utf-8", errors="ignore")
        updated, did_change = normalize_head(document)
        if did_change:
            page.write_text(updated, encoding="utf-8")
            changed += 1
        elif "</head>" in document.lower():
            already_current += 1
        else:
            skipped += 1

    print(
        "Prime theme + contrast stylesheets: "
        f"normalized {changed}; already current {already_current}; no head {skipped}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
