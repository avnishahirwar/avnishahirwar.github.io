#!/usr/bin/env python3
"""Hold thin localized pages out of the index, per the site's own policy.

config/worldwide-launch-policy.json states nativeContentRequiredForIndexing and
a machineTranslatedFallback of "noindex,follow", and the English catalogue is
already gated at 300 visible <main> words. Localized pages were never held to
that rule: a measurement of all 13,682 live locale pages found 73 indexable
pages carrying 24-64 words of <main> copy.

This script applies exactly the same rule to the locale trees:

  indexable AND fewer than 300 <main> words AND not an untranslated duplicate
    -> noindex,follow (still followed, so link equity and discovery survive)
    -> canonical pointed at the English original

Untranslated duplicates are skipped here because they are already noindex and
are handled by the translation pipeline, not by a robots edit. Pages at or above
the threshold, and pages already noindex, are left untouched, which makes
re-running the script a no-op.

Usage: python3 scripts/noindex-thin-locale-pages.py [--dry-run]
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://friendlycalculator.in"
THRESHOLD = 300
SKIP_DIRS = {".git", ".github", "node_modules", "docs", "tests", "scripts", "assets",
             "admin", "avnish-ai", "extension", "functions", "workers", "supabase",
             "config", "data", "_data", "mcp-server", "calculators"}
LOCALE_RE = re.compile(r"^[a-z]{2,3}$")
ROBOTS_RE = re.compile(r'<meta[^>]+name=["\']robots["\'][^>]*>', re.I)
CANONICAL_RE = re.compile(r'<link[^>]+rel=["\']canonical["\'][^>]*>', re.I)
HEAD_CLOSE_RE = re.compile(r"</head\s*>", re.I)
NOINDEX = '<meta name="robots" content="noindex,follow">'


def main_words(html: str) -> int:
    match = re.search(r"<main\b[\s\S]*?</main>", html, re.I)
    segment = match.group(0) if match else html
    segment = re.sub(r"<(script|style)\b[\s\S]*?</\1>", " ", segment, flags=re.I)
    segment = re.sub(r"<[^>]+>", " ", segment)
    return len(segment.split())


def shingles(text: str, size: int = 5) -> set[str]:
    words = text.split()
    return {" ".join(words[i:i + size]) for i in range(max(0, len(words) - size + 1))} or set(words)


def main_text(html: str) -> str:
    match = re.search(r"<main\b[\s\S]*?</main>", html, re.I)
    segment = match.group(0) if match else html
    segment = re.sub(r"<(script|style)\b[\s\S]*?</\1>", " ", segment, flags=re.I)
    segment = re.sub(r"<[^>]+>", " ", segment)
    return re.sub(r"\s+", " ", segment).strip()


def english_source(path: Path) -> Path:
    rel = path.relative_to(ROOT)
    return ROOT.joinpath(*rel.parts[1:])


def url_for(path: Path) -> str:
    rel = str(path.relative_to(ROOT)).replace("\\", "/")
    return f"{SITE}/{rel}"


def is_untranslated(path: Path, html: str) -> bool:
    source = english_source(path)
    if not source.is_file():
        return False
    english = main_text(source.read_text(encoding="utf-8", errors="ignore"))
    local = main_text(html)
    if not local:
        return False
    overlap = len(shingles(local) & shingles(english)) / max(1, len(shingles(local)))
    return overlap >= 0.8


def candidates():
    for path in sorted(ROOT.glob("*/**/*.html")):
        rel = path.relative_to(ROOT)
        if not rel.parts or not LOCALE_RE.match(rel.parts[0]):
            continue
        if any(part in SKIP_DIRS for part in rel.parts[:-1]):
            continue
        if path.name.startswith("google"):
            continue
        yield path


def main() -> int:
    dry = "--dry-run" in sys.argv
    changed: list[tuple[str, str]] = []
    for path in candidates():
        html = path.read_text(encoding="utf-8", errors="ignore")
        robots = ROBOTS_RE.search(html)
        if robots and "noindex" in robots.group(0).lower():
            continue
        if main_words(html) >= THRESHOLD:
            continue
        if is_untranslated(path, html):
            continue

        new_html = ROBOTS_RE.sub("", html)
        if not HEAD_CLOSE_RE.search(new_html):
            continue
        canonical = CANONICAL_RE.search(new_html)
        block = NOINDEX
        if not canonical:
            source = english_source(path)
            if source.is_file():
                block += f'<link rel="canonical" href="{url_for(source)}">'
        new_html = HEAD_CLOSE_RE.sub(block + "</head>", new_html, count=1)
        reason = "thin-" + ("keep-canonical" if canonical else "add-canonical")
        changed.append((str(path.relative_to(ROOT)), reason))
        if not dry:
            path.write_text(new_html, encoding="utf-8")

    verb = "would noindex" if dry else "noindexed"
    print(f"{verb} {len(changed)} thin localized pages (threshold {THRESHOLD} main words)")
    for rel, reason in changed[:15]:
        print(f"  - {rel}  [{reason}]")
    if len(changed) > 15:
        print(f"  ... and {len(changed) - 15} more")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
