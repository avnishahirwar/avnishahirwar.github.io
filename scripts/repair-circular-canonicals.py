#!/usr/bin/env python3
"""Point self-canonicals back at pages whose canonical target cannot hold them.

Some calculator pages declare ``rel=canonical`` to a URL that is only a
"this page has moved" stub, or that does not exist at all. The stub is noindex
and forwards elsewhere, so the real content page ends up claiming a URL that can
never be indexed — the calculator disappears from search entirely.

This script repairs only that circular case: the canonical target is missing or
is a redirect stub. Deliberate consolidation onto a real, live page is left
untouched.

Usage: python3 scripts/repair-circular-canonicals.py [--dry-run]
"""

from __future__ import annotations

import argparse
import glob
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIGIN = "https://friendlycalculator.in/"

CANON_RE = re.compile(r'(<link[^>]+rel=["\']canonical["\'][^>]+href=["\'])([^"\']+)(["\'])', re.I)
NOINDEX_RE = re.compile(r'<meta[^>]+name=["\']robots["\'][^>]*noindex', re.I)
STUB_HINTS = ("has moved to", "page moved", "This tool has been retired")


def local_path(url: str) -> str:
    return url.replace(ORIGIN, "", 1).lstrip("/")


def is_stub(text: str) -> bool:
    head = text[:4000]
    return any(hint in head for hint in STUB_HINTS)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    paths: list[str] = []
    for pattern in ("calculators/*.html", "calculator/*.html", "*.html"):
        paths.extend(sorted(glob.glob(os.path.join(ROOT, pattern))))

    repaired = 0
    for path in paths:
        rel = os.path.relpath(path, ROOT).replace(os.sep, "/")
        with open(path, encoding="utf-8", errors="ignore") as fh:
            doc = fh.read()
        if NOINDEX_RE.search(doc) or is_stub(doc):
            continue
        match = CANON_RE.search(doc)
        if not match:
            continue
        own = ORIGIN + (rel[: -len("index.html")] if rel.endswith("index.html") else rel)
        target = match.group(2).strip()
        # "/" and "/index.html" are the same page; never rewrite that pair.
        def norm(url: str) -> str:
            url = url.rstrip("/")
            return url[: -len("/index.html")] if url.endswith("/index.html") else url

        if norm(target) == norm(own):
            continue
        target_file = os.path.join(ROOT, local_path(target))
        if local_path(target) in ("", "index.html"):
            continue
        reason = ""
        if not os.path.isfile(target_file):
            reason = "target missing"
        else:
            with open(target_file, encoding="utf-8", errors="ignore") as fh:
                if is_stub(fh.read()):
                    reason = "target is a redirect stub"
        if not reason:
            continue
        # The canonical target may itself point back here; keep the real page.
        repaired += 1
        print(f"  {rel}: {target} -> {own}  ({reason})")
        if not args.dry_run:
            with open(path, "w", encoding="utf-8") as fh:
                fh.write(doc[: match.start(2)] + own + doc[match.end(2):])

    verb = "would repair" if args.dry_run else "repaired"
    print(f"{verb} {repaired} canonical declarations that pointed at a stub or missing page")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
