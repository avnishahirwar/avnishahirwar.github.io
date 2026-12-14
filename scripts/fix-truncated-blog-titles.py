#!/usr/bin/env python3
"""Fix titles that were cut off mid-phrase, then re-sync locale copies.

The blog generator truncated long headlines (e.g. "BMI Calculation: What the
Number Can and") instead of using the full headline that the same page already
publishes in <h1>, og:title and JSON-LD "headline". Search results therefore
show a broken, unfinished title on every affected page.

Usage:
  python3 scripts/fix-truncated-blog-titles.py [--dry-run]

Part 1 repairs the English source pages from their own og:title / <h1>.
Part 2 re-copies title + description into the locale pages repaired by
scripts/repair-broken-locale-heads.py, so both stay in sync.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://friendlycalculator.in"
BRAND = " | Friendly Calculator"

SKIP_DIRS = {".git", ".github", "node_modules", "docs", "tests", "scripts",
             "admin", "avnish-ai", "extension", "functions", "workers",
             "supabase", "config", "data", "_data", "mcp-server"}
EXCLUDE_LOCALES = set(
    "am ar arz bho bn fa fil gu he id ja jv kn ko ml mr my ne nl or pa pcm pl "
    "pt ro ru sd si so sw ta te th tr uk ur uz vi wuu yo yue zh".split()
)
# A title is treated as cut off when its last word is a connector that cannot
# end a sentence.
DANGLING = {
    "and", "or", "the", "a", "an", "of", "to", "for", "in", "on", "at", "by",
    "from", "with", "how", "what", "why", "when", "where", "vs", "your", "is",
}

TITLE_RE = re.compile(r"<title[^>]*>(.*?)</title>", re.S | re.I)
DESC_RE = re.compile(
    r'(<meta[^>]+name=["\']description["\'][^>]*content=["\'])([^"\']*)(["\'])', re.I)
OGTITLE_RE = re.compile(
    r'<meta[^>]+property=["\']og:title["\'][^>]*content=["\']([^"\']*)["\']', re.I)
H1_RE = re.compile(r"<h1[^>]*>(.*?)</h1>", re.S | re.I)
TWITTER_RE = re.compile(
    r'(<meta[^>]+name=["\']twitter:title["\'][^>]*content=["\'])([^"\']*)(["\'])', re.I)
# Signature written by repair-broken-locale-heads.py
REPAIRED_RE = re.compile(
    r'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    r'<title>(?P<t>.*?)</title><meta name="description" content="(?P<d>[^"]*)">'
    r'<meta name="robots" content="noindex,follow"><link rel="canonical" href="(?P<c>[^"]+)">',
    re.S)


def clean(value: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", value)).strip()


def is_published(rel: Path) -> bool:
    if any(part in SKIP_DIRS for part in rel.parts[:-1]):
        return False
    if len(rel.parts) > 1 and rel.parts[0] in EXCLUDE_LOCALES:
        return False
    if len(rel.parts) > 2 and rel.parts[1] == "calculators":
        return False
    return True


def is_locale_path(rel: Path) -> bool:
    return len(rel.parts) > 1 and re.fullmatch(r"[a-z]{2,3}", rel.parts[0]) is not None


def pick_title(current: str, page: str) -> str | None:
    """Return a longer, complete title for a truncated one, else None."""
    for pattern in (OGTITLE_RE, H1_RE):
        match = pattern.search(page)
        if not match:
            continue
        full = clean(match.group(1))
        if not full or full.startswith(current) is False and current.startswith(full):
            continue
        if len(full) <= len(current):
            continue
        return full + BRAND if len(full) + len(BRAND) <= 68 else full
    return None


def main() -> int:
    dry = "--dry-run" in sys.argv
    fixed: list[tuple[str, str, str]] = []
    synced = 0

    # Part 1 - English source pages
    for path in sorted(ROOT.rglob("*.html")):
        rel = path.relative_to(ROOT)
        if not is_published(rel) or is_locale_path(rel):
            continue
        page = path.read_text(encoding="utf-8", errors="ignore")
        match = TITLE_RE.search(page)
        if not match:
            continue
        raw = clean(match.group(1))
        core = re.split(r"\s*\|\s*", raw)[0].strip().rstrip(".")
        words = core.split()
        if not words or words[-1].lower().strip(":,") not in DANGLING:
            continue
        better = pick_title(core, page)
        if not better:
            continue
        fixed.append((str(rel), raw, better))
        if dry:
            continue
        page = TITLE_RE.sub(f"<title>{better}</title>", page, count=1)
        page = TWITTER_RE.sub(lambda m: m.group(1) + better + m.group(3), page, count=1)
        path.write_text(page, encoding="utf-8")

    # Part 2 - re-sync locale copies from their English canonical target
    for path in sorted(ROOT.rglob("*.html")):
        rel = path.relative_to(ROOT)
        if not is_published(rel) or not is_locale_path(rel):
            continue
        page = path.read_text(encoding="utf-8", errors="ignore")
        sign = REPAIRED_RE.search(page)
        if not sign:
            continue
        canonical = sign.group("c")
        if not canonical.startswith(SITE + "/"):
            continue
        source = ROOT / canonical[len(SITE) + 1:].split("?")[0].split("#")[0]
        if source.suffix != ".html" or not source.exists():
            continue
        src = source.read_text(encoding="utf-8", errors="ignore")
        tm, dm = TITLE_RE.search(src), DESC_RE.search(src)
        if not tm:
            continue
        want_t = clean(tm.group(1))
        want_d = clean(dm.group(2)) if dm else sign.group("d")
        if want_t == sign.group("t") and want_d == sign.group("d"):
            continue
        synced += 1
        if dry:
            continue
        replacement = (
            '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f"<title>{want_t}</title><meta name=\"description\" content=\"{want_d}\">"
            f'<meta name="robots" content="noindex,follow"><link rel="canonical" href="{canonical}">'
        )
        page = REPAIRED_RE.sub(lambda _m: replacement, page, count=1)
        path.write_text(page, encoding="utf-8")

    verb = "would fix" if dry else "fixed"
    print(f"{verb} {len(fixed)} English titles; synced {synced} locale copies")
    for rel, old, new in fixed[:12]:
        print(f"  {rel}\n    - {old}\n    + {new}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
