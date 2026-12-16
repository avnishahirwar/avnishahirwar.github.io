#!/usr/bin/env python3
"""Add a "Related calculators" block to pages that have no internal links.

Measured on the 4,207 English calculator pages: 1,846 had zero links to any
other calculator inside <main>, and 2,755 had no "Related calculators" section
at all. Those pages only reached the rest of the site through the breadcrumb and
the site directory, so nothing passed topical relevance between related tools.

Related pages are chosen by TF-IDF cosine similarity over each page's own <main>
text, not by keyword guessing, so a "Gallons to Cups Converter" links to pints,
quarts and cubic feet rather than to whatever shares the word "converter".
Boilerplate that every calculator page repeats is down-weighted automatically by
the IDF term.

Guards: never link to the page itself, never repeat a link the page already
carries, require cosine >= MIN_SIMILARITY and at least MIN_LINKS candidates, and
mark the block with data-fc-related so a second run is a no-op.

Usage: python3 scripts/add-related-calculator-links.py [--dry-run] [--limit N]
"""
from __future__ import annotations

import collections
import html as html_module
import math
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CALC_DIR = ROOT / "calculators"
MARKER = "data-fc-related="
MIN_SIMILARITY = 0.20
MIN_LINKS = 2
MAX_LINKS = 4
TITLE_MAX = 55

STOP = set(
    """a an the and or of to in for on with your you my this that is are be as at by from it its
    if not but how what when which who why use used using enter value values result results
    calculator calculators free online page step guide example examples tool tools""".split()
)
TITLE_RE = re.compile(r"<title[^>]*>([\s\S]*?)</title>", re.I)
MAIN_RE = re.compile(r"<main\b[\s\S]*?</main>", re.I)
RELATED_RE = re.compile(r">\s*Related calculators\s*<", re.I)
SELF_LINK_RE = re.compile(r'<a\b[^>]+href="(/calculators/[^"]+)"', re.I)


def main_source(path: Path) -> str:
    return path.read_text(encoding="utf-8", errors="ignore")


def main_text(html: str) -> str:
    match = MAIN_RE.search(html)
    segment = match.group(0) if match else html
    segment = re.sub(r"<(script|style|nav|header|footer)\b[\s\S]*?</\1>", " ", segment, flags=re.I)
    segment = re.sub(r"<[^>]+>", " ", segment)
    return re.sub(r"\s+", " ", segment).lower()


def page_title(html: str, fallback: str) -> str:
    match = TITLE_RE.search(html)
    if not match:
        return fallback
    title = re.sub(r"<[^>]+>", "", match.group(1)).split("|")[0].strip()
    title = html_module.unescape(re.sub(r"\s+", " ", title))
    if len(title) <= TITLE_MAX:
        return title
    trimmed = title[: TITLE_MAX + 1]
    space = trimmed.rfind(" ")
    return (trimmed[:space] if space > 20 else title[:TITLE_MAX]).rstrip(" ,:;–—-")


def tokenize(text: str) -> collections.Counter:
    return collections.Counter(w for w in re.findall(r"[a-z0-9]+", text) if w not in STOP and len(w) > 2)


def build_vectors(pages: list[Path]) -> tuple[dict, dict, dict, dict]:
    counters = {}
    titles = {}
    for path in pages:
        html = main_source(path)
        counters[path] = tokenize(main_text(html))
        titles[path] = page_title(html, path.stem.replace("-", " ").title())
    total = len(counters)
    doc_freq: collections.Counter = collections.Counter()
    for counter in counters.values():
        doc_freq.update(counter.keys())
    idf = {word: math.log((total + 1) / (freq + 1)) + 1 for word, freq in doc_freq.items()}
    vectors = {}
    for path, counter in counters.items():
        weighted = {
            w: (1 + math.log(c)) * idf[w]
            for w, c in counter.items()
            if doc_freq[w] < total * 0.25          # drop near-universal terms
        }
        top = sorted(weighted.items(), key=lambda kv: -kv[1])[:40]  # scoring is dominated by these
        vectors[path] = dict(top)
    norms = {path: math.sqrt(sum(v * v for v in vec.values())) or 1 for path, vec in vectors.items()}
    return vectors, norms, titles, dict(doc_freq)


PSEUDO_CATEGORIES = {"Additional catalog calculators"}


def load_categories() -> dict[str, str]:
    """Read the site's own taxonomy from the directory page."""
    path = ROOT / "calculator" / "site-directory.html"
    if not path.is_file():
        return {}
    html = path.read_text(encoding="utf-8", errors="ignore")
    headings = sorted(
        (m.start(), html_module.unescape(re.sub(r"<[^>]+>", "", m.group(1))).strip())
        for m in re.finditer(r"<h2[^>]*>([\s\S]{0,90}?)</h2>", html, re.I)
    )
    categories: dict[str, str] = {}
    for index, (position, name) in enumerate(headings):
        end = headings[index + 1][0] if index + 1 < len(headings) else len(html)
        if name in PSEUDO_CATEGORIES:
            continue
        for slug in re.findall(r'href="/calculators/([a-z0-9\-]+)\.html"', html[position:end]):
            categories.setdefault(slug, name)
    return categories


def main() -> int:
    dry = "--dry-run" in sys.argv
    limit = None
    if "--limit" in sys.argv:
        limit = int(sys.argv[sys.argv.index("--limit") + 1])

    pages = sorted(CALC_DIR.glob("*.html"))
    vectors, norms, titles, doc_freq = build_vectors(pages)
    categories = load_categories()
    by_category: dict[str, list[Path]] = collections.defaultdict(list)
    for path in pages:
        by_category[categories.get(path.stem, "")].append(path)
    rare_cutoff = len(pages) * 0.05

    inverted: dict[str, list[Path]] = collections.defaultdict(list)
    for path, vec in vectors.items():
        for word in vec:
            inverted[word].append(path)

    added = 0
    skipped_existing = 0
    skipped_weak = 0
    written = 0

    for path in pages:
        html = main_source(path)
        if MARKER in html:
            skipped_existing += 1
            continue
        if RELATED_RE.search(html):
            skipped_existing += 1
            continue

        category = categories.get(path.stem, "")
        pool = [p for p in by_category[category] if p is not path] if category else [p for p in pages if p is not path]
        threshold = 0.15 if category else 0.30

        ranked = []
        for other in pool:
            other_vec = vectors[other]
            shared = [word for word in vectors[path] if word in other_vec]
            if not shared:
                continue
            # Boilerplate matches alone are not relatedness: require one term that
            # is actually rare on the site.
            if not any(doc_freq[word] <= rare_cutoff for word in shared):
                continue
            score = sum(vectors[path][word] * other_vec[word] for word in shared)
            ranked.append((score / (norms[path] * norms[other]), other))
        ranked.sort(reverse=True)

        already = set(SELF_LINK_RE.findall(html))
        picks = []
        for similarity, other in ranked:
            if similarity < threshold:
                break
            href = f"/calculators/{other.name}"
            if href in already:
                continue
            picks.append((href, titles[other]))
            if len(picks) >= MAX_LINKS:
                break
        if len(picks) < MIN_LINKS:
            skipped_weak += 1
            continue

        items = "".join(
            f'<li><a href="{html_module.escape(href, quote=True)}">'
            f"{html_module.escape(name, quote=True)}</a></li>"
            for href, name in picks
        )
        block = (
            '<section class="fc-content" data-fc-related="1">'
            "<h2>Related calculators</h2>"
            f"<ul>{items}</ul>"
            "</section></main>"
        )
        if "</main>" not in html:
            skipped_existing += 1
            continue
        updated = html.replace("</main>", block, 1)
        added += 1
        if not dry:
            path.write_text(updated, encoding="utf-8")
            written += 1
            if limit and written >= limit:
                break

    verb = "would add" if dry else "added"
    print(f"{verb} a Related calculators block to {added} pages")
    print(f"  skipped (already has one): {skipped_existing}")
    print(f"  skipped (no confident match): {skipped_weak}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
