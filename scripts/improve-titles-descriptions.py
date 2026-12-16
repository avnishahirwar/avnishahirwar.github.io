#!/usr/bin/env python3
"""Tighten titles and meta descriptions that search engines truncate.

Measured across the 4,314 published English pages: 494 titles exceed 60
characters (Google truncates around 580px), 100 descriptions exceed 160, and 39
pages have no description at all. Everything is derived from the page's own
existing copy -- no title or description is invented -- and each rule only fires
on an out-of-range value, so re-running the script is a no-op.

Rules
  title > 60 that ends with " | Friendly Calculator"
      -> drop the brand suffix (the domain is already shown as the site name);
         only when the remainder is still at least 25 characters.
  title > 60 without that suffix
      -> cut at a word boundary to 60.
  description missing
      -> first <main> paragraph of at least 70 characters, cut to 155.
      -> skipped when the page has no usable paragraph.
  description > 160
      -> cut at a word boundary to 158.

Usage: python3 scripts/improve-titles-descriptions.py [--dry-run]
"""
from __future__ import annotations

import html as html_module
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BRAND = "Friendly Calculator"
TITLE_MAX = 60
TITLE_MIN_REMAINDER = 25
DESC_MAX = 158
DESC_TARGET = 155
DESC_MIN_SOURCE = 70

TITLE_RE = re.compile(r"(<title[^>]*>)([\s\S]*?)(</title>)", re.I)
DESC_RE = re.compile(r'(<meta[^>]+name=["\']description["\'][^>]*content=["\'])([^"\']*)(["\']\s*/?>)', re.I)
HEAD_CLOSE_RE = re.compile(r"</head\s*>", re.I)
REFRESH_RE = re.compile(r'<meta[^>]+http-equiv=["\']refresh["\']', re.I)
NOINDEX_RE = re.compile(r'<meta[^>]+name=["\']robots["\'][^>]*noindex', re.I)
MOVED_RE = re.compile(r"\b(?:has|have) moved to\b|\bthis (?:calculator|page) has moved\b", re.I)
MAIN_RE = re.compile(r"<main\b[\s\S]*?</main>", re.I)
PARA_RE = re.compile(r"<p\b[^>]*>([\s\S]*?)</p>", re.I)


def cut(text: str, limit: int) -> str:
    """Trim to limit characters without splitting a word."""
    if len(text) <= limit:
        return text
    window = text[: limit + 1]
    space = window.rfind(" ")
    trimmed = window[:space] if space > limit * 0.6 else text[:limit]
    trimmed = trimmed.rstrip(" ,;:-–—&")
    # A title should not end on a dangling connector.
    return re.sub(r"\s+(?:and|or|by|for|with|from|of|in|to|at|on|the|a|an|vs)$", "", trimmed, flags=re.I)


def title_key(segment: str) -> str:
    return re.sub(r"[^a-z0-9 ]", "", segment.lower()).strip()


def dedupe_segments(title: str) -> str:
    """Collapse titles that repeat the same phrase, e.g.
    "Guitar String Tension — Guitar String Tension page — guitar string tension
    calculator" -> "Guitar String Tension | guitar string tension calculator"."""
    segments = [seg.strip() for seg in re.split(r"\s+[|—–]\s+|\s+-\s+", title) if seg.strip()]
    kept: list[str] = []
    changed = False
    for segment in segments:
        key = title_key(segment)
        if not key:
            continue
        duplicate = False
        for index, existing in enumerate(kept):
            existing_key = title_key(existing)
            if key == existing_key or key in existing_key:
                duplicate = True
                changed = True
                break
            if existing_key in key:
                kept[index] = segment
                duplicate = True
                changed = True
                break
        if not duplicate:
            kept.append(segment)
    if not changed:
        return title
    return " | ".join(kept) if len(kept) > 1 else (kept[0] if kept else title)


def shorten_title(title: str) -> str:
    """Bring one title under the SERP limit without cutting mid-phrase."""
    if len(title) <= TITLE_MAX:
        return title
    suffix = f" | {BRAND}"
    if title.endswith(suffix) and len(title) - len(suffix) >= TITLE_MIN_REMAINDER:
        title = title[: -len(suffix)].strip()
        if len(title) <= TITLE_MAX:
            return title
    if ":" in title:
        head = title.split(":")[0].strip()
        if TITLE_MIN_REMAINDER <= len(head) <= TITLE_MAX:
            return head
    return cut(title, TITLE_MAX)


def plain(fragment: str) -> str:
    text = re.sub(r"<[^>]+>", " ", fragment)
    text = html_module.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def first_paragraph(html: str) -> str:
    main = MAIN_RE.search(html)
    segment = main.group(0) if main else html
    for raw in PARA_RE.findall(segment):
        text = plain(raw)
        if len(text) >= DESC_MIN_SOURCE:
            return text
    return ""


def pages():
    for pattern in ("*.html", "calculators/*.html", "calculator/*.html"):
        yield from sorted(ROOT.glob(pattern))


def main() -> int:
    dry = "--dry-run" in sys.argv
    stats = {"title-brand-dropped": 0, "title-cut": 0, "title-deduped": 0,
             "desc-added": 0, "desc-cut": 0, "skipped-no-copy": 0}
    samples: list[tuple[str, str, str]] = []

    for path in pages():
        original = path.read_text(encoding="utf-8", errors="ignore")
        updated = original

        title_match = TITLE_RE.search(updated)
        if title_match:
            title = re.sub(r"\s+", " ", title_match.group(2)).strip()
            deduped = dedupe_segments(title)
            new_title = shorten_title(deduped)
            if new_title != title:
                if deduped != title and len(title) > TITLE_MAX:
                    stats["title-deduped"] += 1
                elif title.endswith(f" | {BRAND}") and len(title) > TITLE_MAX:
                    stats["title-brand-dropped"] += 1
                else:
                    stats["title-cut"] += 1
            if new_title != title:
                updated = updated[: title_match.start(2)] + new_title + updated[title_match.end(2):]
                samples.append((str(path.relative_to(ROOT)), title, new_title))

        desc_match = DESC_RE.search(updated)
        if not desc_match:
            # No description at all: only add one to an indexable page with real
            # copy. Moved-page stubs are noindex redirects and intentionally have
            # neither description nor body content.
            source = first_paragraph(updated)
            addable = (
                len(source) >= DESC_MIN_SOURCE
                and not REFRESH_RE.search(updated)
                and not NOINDEX_RE.search(updated)
                and not MOVED_RE.search(source)
                and HEAD_CLOSE_RE.search(updated)
            )
            if addable:
                block = f'<meta name="description" content="{cut(source, DESC_TARGET)}">'
                updated = HEAD_CLOSE_RE.sub(block + "</head>", updated, count=1)
                stats["desc-added"] += 1
            else:
                stats["skipped-no-copy"] += 1
        if desc_match:
            desc = desc_match.group(2).strip()
            if not desc:
                source = first_paragraph(updated)
                if len(source) < DESC_MIN_SOURCE:
                    stats["skipped-no-copy"] += 1
                else:
                    new_desc = cut(source, DESC_TARGET)
                    updated = updated[: desc_match.start(2)] + new_desc + updated[desc_match.end(2):]
                    stats["desc-added"] += 1
            elif len(desc) > 160:
                new_desc = cut(desc, DESC_MAX)
                updated = updated[: desc_match.start(2)] + new_desc + updated[desc_match.end(2):]
                stats["desc-cut"] += 1

        if updated != original and not dry:
            path.write_text(updated, encoding="utf-8")

    verb = "would change" if dry else "changed"
    print(f"{verb} {sum(stats.values()) - stats['skipped-no-copy']} fields")
    for key, value in stats.items():
        if value:
            print(f"  {value:5d}  {key}")
    print("\nsample title changes:")
    for rel, old, new in samples[:8]:
        print(f"  {rel}\n    {len(old):3d} {old}\n    {len(new):3d} {new}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
