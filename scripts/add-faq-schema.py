#!/usr/bin/env python3
"""Add FAQPage structured data to calculator pages that already show a FAQ.

Only pages that display a real <details><summary> question / answer block are
touched, so the markup always mirrors visible content (Google requirement).
Idempotent: a page that already declares FAQPage is skipped.
"""

from __future__ import annotations

import argparse
import glob
import html
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

DETAILS_RE = re.compile(r"<details\b[^>]*>\s*<summary[^>]*>([\s\S]*?)</summary>([\s\S]*?)</details>", re.I)
TAG_RE = re.compile(r"<[^>]+>")
NOINDEX_RE = re.compile(r'<meta[^>]+name=["\']robots["\'][^>]*noindex', re.I)
FAQ_SCHEMA_RE = re.compile(r'"@type"\s*:\s*"FAQPage"')
HEAD_CLOSE_RE = re.compile(r"</head>", re.I)
MIN_Q, MIN_A = 8, 20
MAX_FAQ = 10


def text_of(fragment: str) -> str:
    txt = TAG_RE.sub(" ", fragment)
    txt = html.unescape(txt)
    return re.sub(r"\s+", " ", txt).strip()


def extract_faq(doc: str) -> list[dict]:
    out: list[dict] = []
    for q_raw, a_raw in DETAILS_RE.findall(doc):
        q, a = text_of(q_raw), text_of(a_raw)
        if len(q) < MIN_Q or len(a) < MIN_A:
            continue
        if not q.endswith("?") and len(q) < 15:
            continue
        out.append({"q": q, "a": a})
        if len(out) >= MAX_FAQ:
            break
    return out


def build_jsonld(pairs: list[dict]) -> str:
    payload = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {
                "@type": "Question",
                "name": p["q"],
                "acceptedAnswer": {"@type": "Answer", "text": p["a"]},
            }
            for p in pairs
        ],
    }
    body = json.dumps(payload, ensure_ascii=False, indent=1)
    # keep the inline script from being terminated early by content
    body = body.replace("</", "<\\/")
    return '<script type="application/ld+json">\n' + body + "\n</script>\n"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    changed = 0
    skipped_existing = 0
    skipped_thin = 0
    for path in sorted(glob.glob(os.path.join(ROOT, "calculators", "*.html"))):
        with open(path, encoding="utf-8", errors="ignore") as fh:
            doc = fh.read()
        if NOINDEX_RE.search(doc):
            continue
        if FAQ_SCHEMA_RE.search(doc):
            skipped_existing += 1
            continue
        pairs = extract_faq(doc)
        if len(pairs) < 2:
            skipped_thin += 1
            continue
        m = HEAD_CLOSE_RE.search(doc)
        if not m:
            continue
        new = doc[: m.start()] + build_jsonld(pairs) + doc[m.start():]
        changed += 1
        if not args.dry_run:
            with open(path, "w", encoding="utf-8") as fh:
                fh.write(new)
        if changed <= 3:
            print(f"  {os.path.relpath(path, ROOT)}: {len(pairs)} Q&A")
    verb = "would add" if args.dry_run else "added"
    print(
        f"FAQPage schema {verb} on {changed} pages | already had it: {skipped_existing}"
        f" | fewer than 2 usable Q&A: {skipped_thin}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
