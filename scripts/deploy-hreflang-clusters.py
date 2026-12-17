#!/usr/bin/env python3
"""Build complete, reciprocal hreflang clusters on a staged site.

Every published locale edition of the same calculator must point at all the
other published editions, and each of those must point back. Google drops an
alternate when it is not confirmed by the target page, so a half-filled cluster
is worth nothing. This pass runs on the staged copy after every page rewrite,
so the graph matches exactly what gets published.

What it does, per calculator slug:

* collects the published editions (locale directory + calculators/<slug>.html)
* keeps only editions that are indexable, self-canonical and not redirect stubs
* rewrites the <link rel="alternate" hreflang> block of every kept edition so
  that it lists all kept editions plus an x-default pointing at English
* strips alternates from editions that are left alone in the cluster
* normalises <html lang> and adds dir="rtl" for right-to-left languages

Editions that are noindex, redirect stubs or self-canonical violations are
reported but never used as hreflang targets.

Usage:
    python3 scripts/deploy-hreflang-clusters.py _site [--dry-run] [--verbose]
"""

from __future__ import annotations

import argparse
import os
import re
import sys
from collections import defaultdict

ORIGIN = "https://friendlycalculator.in"

# Two-letter directories that are markets, not languages.
MARKET_DIRS = {"us", "uk", "in", "ae", "au", "ca"}

RTL_LANGS = {"ar", "arz", "fa", "he", "ur", "ps", "sd", "yi", "ug", "ckb", "dv"}

# hreflang wants a regionless code for the generic edition; these are the
# Google Ads codes that need a script/region subtag to be unambiguous.
HREFLANG_ALIAS = {
    "zh": "zh-Hans",
    "zh-cn": "zh-Hans",
    "zh-tw": "zh-Hant",
    "zh-hk": "zh-Hant",
    "he": "he",
    "iw": "he",
    "fil": "fil",
    "no": "no",
}

CALC_RE = re.compile(r"^(?:(?P<locale>[a-z]{2,3}(?:-[a-z0-9]{2,8})?)/)?calculators/(?P<slug>[^/]+\.html)$")
ROBOTS_RE = re.compile(r"<meta\b[^>]*\bname\s*=\s*[\"'](?:robots|googlebot)[\"'][^>]*>", re.I)
ALT_RE = re.compile(r"[ \t]*<link\b(?=[^>]*\brel\s*=\s*[\"']alternate[\"'][^>]*\bhreflang\s*=)[^>]*>[ \t]*\r?\n?", re.I)
# The area directly after the canonical link: any alternates and blank lines in
# it are collapsed to one deterministic block, which keeps the rewrite idempotent.
ALT_REGION = re.compile(
    r"(<link\b[^>]*\brel\s*=\s*[\"']canonical[\"'][^>]*>)[ \t]*(?:\r?\n[ \t]*)*"
    r"(?:<link\b(?=[^>]*\bhreflang\s*=)[^>]*>[ \t]*(?:\r?\n[ \t]*)*)*",
    re.I,
)
CANON_RE = re.compile(r"<link\b[^>]*\brel\s*=\s*[\"']canonical[\"'][^>]*>", re.I)
HTML_RE = re.compile(r"<html\b([^>]*)>", re.I)
REFRESH_RE = re.compile(r"<meta\b[^>]*http-equiv\s*=\s*[\"']refresh[\"']", re.I)


def is_noindex(html: str) -> bool:
    for tag in ROBOTS_RE.findall(html):
        content = re.search(r"content\s*=\s*[\"']([^\"']*)[\"']", tag, re.I)
        if content and "noindex" in content.group(1).lower():
            return True
    return False


def canonical_of(html: str) -> str:
    tag = CANON_RE.search(html)
    if not tag:
        return ""
    href = re.search(r"href\s*=\s*[\"']([^\"']+)[\"']", tag.group(0), re.I)
    return href.group(1).strip() if href else ""


def lang_of(html: str, locale: str) -> str:
    tag = HTML_RE.search(html)
    if tag:
        lang = re.search(r"\blang\s*=\s*[\"']([^\"']+)[\"']", tag.group(1), re.I)
        if lang:
            return lang.group(1).strip().lower()
    return (locale or "en").lower()


def hreflang_code(lang: str) -> str:
    key = lang.lower()
    return HREFLANG_ALIAS.get(key, key)


def normalize_html_tag(html: str, lang: str, rtl: bool, dry: bool):
    """Return (html, changed) with a correct lang and dir attribute."""
    tag = HTML_RE.search(html)
    if not tag:
        return html, False
    attrs = tag.group(1)
    new_attrs = attrs
    changed = False

    lang_match = re.search(r"\blang\s*=\s*[\"']([^\"']*)[\"']", new_attrs, re.I)
    if lang_match:
        if lang_match.group(1).strip().lower() != lang:
            new_attrs = new_attrs[: lang_match.start()] + f'lang="{lang}"' + new_attrs[lang_match.end():]
            changed = True
    else:
        new_attrs = f' lang="{lang}"' + new_attrs
        changed = True

    dir_match = re.search(r"\bdir\s*=\s*[\"']([^\"']*)[\"']", new_attrs, re.I)
    if rtl and (not dir_match or dir_match.group(1).strip().lower() != "rtl"):
        if dir_match:
            new_attrs = new_attrs[: dir_match.start()] + 'dir="rtl"' + new_attrs[dir_match.end():]
        else:
            new_attrs += ' dir="rtl"'
        changed = True
    elif not rtl and dir_match and dir_match.group(1).strip().lower() == "rtl":
        new_attrs = new_attrs[: dir_match.start()] + new_attrs[dir_match.end():]
        changed = True

    if not changed:
        return html, False
    if dry:
        return html, True
    return html[: tag.start(1)] + new_attrs + html[tag.end(1):], True


def write_canonical(html: str, url: str, dry: bool):
    """Point the canonical at this page. Returns (html, changed)."""
    canon = CANON_RE.search(html)
    if not canon:
        return html, False
    if canonical_of(html) == url:
        return html, False
    tag = canon.group(0)
    href = re.search(r"href\s*=\s*[\"']([^\"']+)[\"']", tag, re.I)
    if not href:
        return html, False
    new_tag = tag[: href.start(1)] + url + tag[href.end(1):]
    if dry:
        return html, True
    return html[: canon.start()] + new_tag + html[canon.end():], True


def write_alternates(html: str, block: str, dry: bool):
    """Replace the alternate block. Returns (html, changed)."""
    stripped = ALT_RE.sub("", html)
    if block:
        region = ALT_REGION.search(stripped)
        if region:
            new = stripped[: region.start()] + region.group(1) + "\n" + block + "\n" + stripped[region.end():]
        else:
            head = re.search(r"<head\b[^>]*>", stripped, re.I)
            if not head:
                # No canonical and no <head>: leave the document untouched rather
                # than prepending markup to an unexpected structure.
                return html, False
            pos = head.end()
            new = stripped[:pos] + "\n" + block + stripped[pos:]
    else:
        region = ALT_REGION.search(stripped)
        if region:
            new = stripped[: region.start()] + region.group(1) + stripped[region.end():]
        else:
            new = stripped
    return new, new != html


def collect(root: str):
    clusters: dict[str, list[dict]] = defaultdict(list)
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if not d.startswith(".") and d not in {"node_modules"}]
        for name in filenames:
            if not name.endswith(".html"):
                continue
            full = os.path.join(dirpath, name)
            rel = os.path.relpath(full, root).replace(os.sep, "/")
            match = CALC_RE.match(rel)
            if not match:
                continue
            locale = match.group("locale") or ""
            if locale in MARKET_DIRS:
                continue
            clusters[match.group("slug")].append({"rel": rel, "full": full, "locale": locale})
    return clusters


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("site", help="staged site directory (for example _site)")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--verbose", action="store_true")
    parser.add_argument(
        "--indexable-only",
        action="store_true",
        help="leave noindex pages untouched (used when running on the repo source)",
    )
    args = parser.parse_args()

    root = os.path.abspath(args.site)
    if not os.path.isdir(root):
        print(f"not a directory: {root}", file=sys.stderr)
        return 2

    clusters = collect(root)
    stats = {
        "clusters": 0,
        "multi": 0,
        "members": 0,
        "rewritten": 0,
        "rtl": 0,
        "skipped_noindex": 0,
        "canonical_fixed": 0,
        "skipped_stub": 0,
        "skipped_canonical": 0,
        "stripped": 0,
    }

    for slug in sorted(clusters):
        editions = clusters[slug]
        stats["clusters"] += 1
        kept = []
        for edition in editions:
            with open(edition["full"], encoding="utf-8", errors="ignore") as handle:
                html = handle.read()
            edition["html"] = html
            if REFRESH_RE.search(html):
                stats["skipped_stub"] += 1
                edition["skip"] = "stub"
                continue
            if is_noindex(html):
                stats["skipped_noindex"] += 1
                edition["skip"] = "noindex"
                # A noindex page must not canonicalise to a different URL: the
                # two signals contradict each other. Redirect stubs are the only
                # exception, because their canonical names the redirect target.
                if args.indexable_only:
                    continue
                fixed, changed = write_canonical(html, f"{ORIGIN}/" + edition["rel"], args.dry_run)
                if changed:
                    stats["canonical_fixed"] += 1
                    if not args.dry_run:
                        with open(edition["full"], "w", encoding="utf-8") as handle:
                            handle.write(fixed)
                continue
            expected = f"{ORIGIN}/" + edition["rel"]
            if canonical_of(html) != expected:
                stats["skipped_canonical"] += 1
                edition["skip"] = "canonical"
                continue
            edition["lang"] = lang_of(html, edition["locale"])
            edition["url"] = expected
            kept.append(edition)

        if len(kept) >= 2:
            stats["multi"] += 1
        kept.sort(key=lambda item: (item["lang"] != "en", item["lang"]))
        stats["members"] += len(kept)

        if len(kept) < 2:
            for edition in editions:
                if edition.get("skip"):
                    continue
                new_html, changed = write_alternates(edition["html"], "", args.dry_run)
                if changed:
                    stats["stripped"] += 1
                    if not args.dry_run:
                        with open(edition["full"], "w", encoding="utf-8") as handle:
                            handle.write(new_html)
            continue

        lines = [
            f'<link rel="alternate" hreflang="{hreflang_code(item["lang"])}" href="{item["url"]}">'
            for item in kept
        ]
        default = kept[0]["url"] if kept[0]["lang"] == "en" else next(
            (item["url"] for item in kept if item["lang"] == "en"), kept[0]["url"]
        )
        lines.append(f'<link rel="alternate" hreflang="x-default" href="{default}">')
        block = "\n".join(lines)

        for edition in kept:
            rtl = edition["lang"].split("-")[0] in RTL_LANGS
            html = edition["html"]
            html, tag_changed = normalize_html_tag(html, edition["lang"], rtl, args.dry_run)
            if rtl and tag_changed:
                stats["rtl"] += 1
            new_html, changed = write_alternates(html, block, args.dry_run)
            if not (changed or tag_changed):
                continue
            stats["rewritten"] += 1
            if args.dry_run:
                continue
            with open(edition["full"], "w", encoding="utf-8") as handle:
                handle.write(new_html)

    print(
        "hreflang clusters: {clusters} slugs, {multi} with 2+ editions, {members} published editions, "
        "{rewritten} pages rewritten, {stripped} stripped, {canonical_fixed} canonicals "
        "repointed, rtl fixed {rtl}".format(**stats)
    )
    print(
        "  skipped: {skipped_noindex} noindex, {skipped_stub} redirect stubs, "
        "{skipped_canonical} wrong canonical".format(**stats)
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
