#!/usr/bin/env python3
"""Keep untranslated language copies out of Google's index.

Many /<locale>/ pages carry the language code in <html lang> and the title,
but their visible text is still the English page word for word. Search engines
and AdSense reviewers treat such copies as duplicate, low-value content.

For every HTML page under a locale folder whose <html lang> is not English,
this script compares the page's visible text with the English page at the same
path (3-word shingle overlap):

* overlap >= THRESHOLD, or the text still reads as English -> robots becomes "noindex,follow" and the tag is marked
  data-fc-hold="untranslated-locale" (the page stays online for visitors and
  links keep passing value; nothing is deleted).
* a page this script held earlier that is now really translated
  (overlap < THRESHOLD) is released back to "index,follow".

Pages that were already noindex for another reason are never touched, and the
English pages are never changed. Default is a dry run; pass --write to save.
Pass --report FILE to write a JSON summary.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

ROOT = Path(os.environ.get("SITE_ROOT", ".")).resolve()
THRESHOLD = 0.6
MARK = 'data-fc-hold="untranslated-locale"'
HELD_TAG = f'<meta name="robots" content="noindex,follow" {MARK}>'
RELEASED_TAG = '<meta name="robots" content="index,follow,max-image-preview:large">'
SKIP_DIRS = {".git", ".github", "node_modules", "tests", "admin", "avnish-ai", "artifacts", "extension"}
LOCALE_DIR = re.compile(r"^[a-z]{2,3}$")
ROBOTS_META = re.compile(r"""<meta\b[^>]*\bname\s*=\s*["'](?:robots)["'][^>]*>""", re.I)
ANY_ROBOTS_META = re.compile(r"""<meta\b[^>]*\bname\s*=\s*["'](?:robots|googlebot)["'][^>]*>""", re.I)
HTML_LANG = re.compile(r"""<html\b[^>]*\blang\s*=\s*["']([^"']+)""", re.I)
REFRESH = re.compile(r"""http-equiv\s*=\s*["']refresh""", re.I)


def visible_text(html: str) -> str:
    html = re.sub(r"(?is)<(script|style|noscript|svg|template)\b.*?</\1>", " ", html)
    match = re.search(r"(?is)<main\b.*?</main>", html)
    body = match.group(0) if match else html
    for tag in ("nav", "header", "footer", "aside"):
        body = re.sub(rf"(?is)<{tag}\b.*?</{tag}>", " ", body)
    text = re.sub(r"<[^>]+>", " ", body)
    text = re.sub(r"&[#\w]+;", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def shingles(text: str) -> set:
    words = re.findall(r"\w+", text.lower())
    return set(zip(words, words[1:], words[2:]))


ENGLISH_STOPWORDS = frozenset(
    "the and of to is for with your this that are you be by from as it an or can not use when what how which".split()
)
# English function-word share of the visible text. Full translations score
# about 0.00-0.01 and English copies about 0.20-0.30. Hysteresis keeps mixed
# pages stable: hold at HOLD_LIMIT or above, release only below RELEASE_LIMIT.
ENGLISH_HOLD_LIMIT = 0.10
ENGLISH_RELEASE_LIMIT = 0.05


def english_share(text: str) -> float:
    words = re.findall(r"[a-z]+", text.lower())
    total = len(re.findall(r"\w+", text))
    return sum(w in ENGLISH_STOPWORDS for w in words) / total if total else 0.0


def locale_dirs() -> list[str]:
    out = []
    for entry in sorted(os.listdir(ROOT)):
        if LOCALE_DIR.match(entry) and (ROOT / entry).is_dir():
            out.append(entry)
    return out


def check(rel: str):
    path = ROOT / rel
    html = path.read_text(encoding="utf-8", errors="ignore")
    lang = HTML_LANG.search(html)
    lang = (lang.group(1) if lang else "").lower()
    if not lang or lang.split("-")[0] == "en" or REFRESH.search(html):
        return None
    english = ROOT / rel.split("/", 1)[1]
    if not english.is_file():
        return None
    held = MARK in html
    if not held and any("noindex" in m.group(0).lower() for m in ANY_ROBOTS_META.finditer(html)):
        return None  # already noindex for another reason
    mine = shingles(visible_text(html))
    if len(mine) < 20:
        return None
    theirs = shingles(visible_text(english.read_text(encoding="utf-8", errors="ignore")))
    overlap = len(mine & theirs) / len(mine)
    # A stale English copy can drift away from a rewritten English source and
    # look "translated" by overlap alone; it must also not read as English.
    share = english_share(visible_text(html))
    if (overlap >= THRESHOLD or share >= ENGLISH_HOLD_LIMIT) and not held:
        return ("hold", rel, round(overlap, 3))
    if overlap < THRESHOLD and share < ENGLISH_RELEASE_LIMIT and held:
        return ("release", rel, round(overlap, 3))
    return ("keep-held" if held else "keep-indexed", rel, round(overlap, 3))


def apply(action: str, rel: str) -> None:
    path = ROOT / rel
    html = path.read_text(encoding="utf-8", errors="ignore")
    tag = HELD_TAG if action == "hold" else RELEASED_TAG
    first = ROBOTS_META.search(html)
    if first:
        head, tail = html[: first.start()], html[first.end():]
        html = head + tag + ROBOTS_META.sub("", tail)
    else:
        html = re.sub(r"(?i)(<head\b[^>]*>)", lambda m: m.group(1) + "\n" + tag, html, count=1)
    path.write_text(html, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--write", action="store_true")
    parser.add_argument("--report")
    args = parser.parse_args()
    files = []
    for loc in locale_dirs():
        for dirpath, dirnames, filenames in os.walk(ROOT / loc):
            dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
            for name in filenames:
                if name.endswith(".html"):
                    files.append(str(Path(dirpath, name).relative_to(ROOT)).replace(os.sep, "/"))
    with ProcessPoolExecutor() as pool:
        results = [r for r in pool.map(check, files, chunksize=200) if r]
    counts = Counter(r[0] for r in results)
    per_locale = Counter(r[1].split("/")[0] for r in results if r[0] in ("keep-indexed",))
    if args.write:
        for action, rel, _ in results:
            if action in ("hold", "release"):
                apply(action, rel)
    summary = {
        "threshold": THRESHOLD,
        "counts": dict(counts),
        "translated_pages_indexed_per_locale": dict(sorted(per_locale.items())),
        "released": sorted(r[1] for r in results if r[0] == "release"),
    }
    print(json.dumps({k: summary[k] for k in ("counts", "translated_pages_indexed_per_locale")}, ensure_ascii=False, indent=1))
    if args.report:
        Path(args.report).write_text(json.dumps(summary, ensure_ascii=False, indent=1), encoding="utf-8")
    if not args.write and counts.get("hold", 0) + counts.get("release", 0):
        print(f"dry run: {counts.get('hold', 0)} to hold, {counts.get('release', 0)} to release. Use --write.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
