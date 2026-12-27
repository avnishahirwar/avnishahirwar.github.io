#!/usr/bin/env python3
"""Remove the title suffix that an automated pass spliced into descriptions.

scripts/optimize-all-pages-seo.py used to pad any description shorter than 70
characters by appending " — <title> on Friendly Calculator." (commit fefefc9c6).
That produced descriptions reading as two spliced fragments, and repeated the
title inside the snippet, on 782 pages:

    Find the per-kilometre pace needed for your 10K goal time.
    — 10K Pace Calculator on Friendly Calculator.

This script removes the injected segment and, when what remains is still under
70 characters, replaces it with the page's own opening paragraph so the snippet
stays useful without inventing anything. The generator itself no longer emits
the suffix, so this repair stays fixed.

Usage: python3 scripts/strip-injected-description-suffix.py [--dry-run]
"""
from __future__ import annotations

import html as html_module
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DESC_RE = re.compile(r'(<meta[^>]+name=["\']description["\'][^>]*content=["\'])([^"\']*)(["\'])', re.I)
INJECTED_RE = re.compile(r"\s*—\s*[^\"<>]{2,120}?\bon Friendly Calculator\.")
PARA_RE = re.compile(r"<p\b[^>]*>([\s\S]*?)</p>", re.I)
MAIN_RE = re.compile(r"<main\b[\s\S]*?</main>", re.I)
MIN_DESC = 25
MAX_DESC = 158
# Every calculator page carries these two sentences; using them as a meta
# description would repeat the same snippet across hundreds of URLs.
BOILERPLATE = (
    "Treat the result as an educational estimate",
    "This page performs one calculation only",
)


def cut(text: str, limit: int) -> str:
    if len(text) <= limit:
        return text
    window = text[: limit + 1]
    space = window.rfind(" ")
    return (window[:space] if space > limit * 0.6 else text[:limit]).rstrip(" ,;:-–—&")


def first_paragraph(html: str, exclude: str) -> str:
    main = MAIN_RE.search(html)
    segment = main.group(0) if main else html
    for raw in PARA_RE.findall(segment):
        text = re.sub(r"<[^>]+>", " ", raw)
        text = html_module.unescape(re.sub(r"\s+", " ", text)).strip()
        if any(marker in text for marker in BOILERPLATE):
            continue
        if len(text) >= 70 and text != exclude:
            return cut(text, MAX_DESC)
    return ""


def pages():
    for pattern in ("calculators/*.html", "calculator/*.html", "*.html"):
        yield from sorted(ROOT.glob(pattern))


def sweep_remaining(html: str) -> tuple[str, int]:
    """Remove leftover copies of the suffix outside the meta description.

    The same padding pass also reached JSON-LD ``description`` values and a few
    body paragraphs, so the meta tag alone is not enough. The pattern only ever
    matches the injected fragment, never the page's own wording.
    """
    if "on Friendly Calculator." not in html:
        return html, 0
    cleaned, hits = INJECTED_RE.subn("", html)
    if not hits:
        return html, 0
    cleaned = re.sub(r"\s+([.,;:])", r"\1", cleaned)
    return cleaned, hits


def main() -> int:
    dry = "--dry-run" in sys.argv
    stripped = 0
    refilled = 0
    swept = 0
    skipped: list[str] = []

    for path in pages():
        html = path.read_text(encoding="utf-8", errors="ignore")
        original = html
        html, hits = sweep_remaining(html)
        if hits:
            swept += 1
            if not dry:
                path.write_text(html, encoding="utf-8")
        match = DESC_RE.search(html)
        if not match:
            continue
        value = match.group(2)
        if "on Friendly Calculator." not in value:
            continue
        cleaned = re.sub(r"\s{2,}", " ", INJECTED_RE.sub("", value)).strip()
        cleaned = re.sub(r"\s+([.,;:])", r"\1", cleaned)

        replacement = cleaned
        if len(cleaned) < MIN_DESC:
            paragraph = first_paragraph(html, cleaned)
            if paragraph:
                replacement = paragraph
                refilled += 1
        if not replacement or len(replacement) > 160:
            skipped.append(str(path.relative_to(ROOT)))
            continue

        stripped += 1
        if not dry:
            path.write_text(
                html[: match.start(2)] + replacement + html[match.end(2):],
                encoding="utf-8",
            )

    verb = "would fix" if dry else "fixed"
    print(f"{verb} {stripped} descriptions ({refilled} refilled from the page's own paragraph)")
    print(f"{verb} leftover suffix in {swept} other documents (JSON-LD / body text)")
    if skipped:
        print(f"needs review: {len(skipped)}")
        for rel in skipped[:10]:
            print("  -", rel)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
