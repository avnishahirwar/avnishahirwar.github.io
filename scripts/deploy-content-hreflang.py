#!/usr/bin/env python3
"""Build reciprocal hreflang clusters for localized content pages.

deploy-hreflang-clusters.py covers /calculators/ slugs and
deploy-locale-home-hreflang.py covers the homepages. Every other page (blog
posts, news, guides, category hubs, static pages) kept hand-maintained
alternates, which drift: a translation can label its English source "en-in"
while that source declares "en", omit its own self-reference, or point
x-default at an unrelated article.

For every English page that has translated editions this pass writes one
reciprocal cluster:

* English page: the same relative path in the English tree; when that path is
  a legacy alias its canonical target is used instead (about.html ->
  /calculator/about.html)
* translated pages: indexable, self-canonical pages under a locale directory
* x-default: the English page, as in the calculator and homepage clusters
* one hreflang value per URL, taken from the page's own <html lang>, so the
  annotation and the content language cannot disagree
* right-to-left editions get dir="rtl"

Localized pages that do not belong to a valid cluster lose alternates that
point anywhere other than themselves.

Usage:
    python3 scripts/deploy-content-hreflang.py _site [--dry-run] [--verbose]
"""

from __future__ import annotations

import argparse
import os
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

ORIGIN = "https://friendlycalculator.in"
ORIGIN_HOST = "friendlycalculator.in"

# Two-letter directories that are markets, not languages. /uk/ is the
# English-GB market hub even though "uk" is also a language code.
MARKET_DIRS = {"us", "uk", "in", "ae", "au", "ca", "sa"}

# Language directories from config/language-catalogue.json, minus English and
# the market hubs above.
LOCALE_DIRS = {
    "am", "ar", "arz", "bho", "bn", "de", "es", "fa", "fil", "fr", "gu", "ha",
    "he", "hi", "id", "it", "ja", "jv", "kn", "ko", "ml", "mr", "my", "ne",
    "nl", "or", "pa", "pcm", "pl", "ps", "pt", "ro", "ru", "sd", "si", "so",
    "sw", "ta", "te", "th", "tr", "ur", "uz", "vi", "wuu", "yo", "yue", "zh",
}

RTL_LANGS = {"ar", "arz", "fa", "he", "ur", "ps", "sd", "yi", "ug", "ckb", "dv"}

HREFLANG_ALIAS = {
    "zh": "zh-Hans",
    "zh-cn": "zh-Hans",
    "zh-hans": "zh-Hans",
    "zh-tw": "zh-Hant",
    "zh-hk": "zh-Hant",
    "zh-hant": "zh-Hant",
    "iw": "he",
    "he": "he",
}

SKIP_FILES = {"404.html", "offline.html", "google09d3278d6d57b1a4.html"}

LINK_RE = re.compile(r"<link\b[^>]*>", re.I)
META_RE = re.compile(r"<meta\b[^>]*>", re.I)
HTML_TAG_RE = re.compile(r"<html\b([^>]*)>", re.I)
HEAD_END_RE = re.compile(r"</head\s*>", re.I)
ATTR_RE = re.compile(
    r"""([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))"""
)
# Same tag shapes the calculator/homepage passes strip, plus href-before-rel.
ALT_RE = re.compile(
    r"""[ \t]*<link\b(?=[^>]*\brel\s*=\s*["']alternate["'])(?=[^>]*\bhreflang\s*=)[^>]*>[ \t]*\r?\n?""",
    re.I,
)
CANON_TAG_RE = re.compile(r"""<link\b(?=[^>]*\brel\s*=\s*["']canonical["'])[^>]*>""", re.I)
DIR_RE = re.compile(r"""\bdir\s*=\s*["']([^"']*)["']""", re.I)
NEWLINE_START_RE = re.compile(r"[ \t]*\r?\n")


def attrs_of(tag: str) -> dict:
    result = {}
    for match in ATTR_RE.finditer(tag):
        value = match.group(2)
        if value is None:
            value = match.group(3)
        if value is None:
            value = match.group(4)
        result.setdefault(match.group(1).lower(), (value or "").strip())
    return result


def route_of_url(url: str) -> str:
    path = urlsplit(url.strip()).path or "/"
    if path.endswith("/index.html"):
        path = path[: -len("index.html")]
    if len(path) > 1 and path.endswith("/"):
        path = path.rstrip("/")
    return path


def expected_route(rel: str) -> str:
    if rel == "index.html":
        return "/"
    if rel.endswith("/index.html"):
        return route_of_url(ORIGIN + "/" + rel[: -len("index.html")])
    return "/" + rel


def same_site_url(url: str) -> bool:
    parts = urlsplit(url.strip())
    return parts.scheme == "https" and parts.netloc == ORIGIN_HOST and not parts.query and not parts.fragment


def locale_of(rel: str) -> str:
    if "/" not in rel:
        return ""
    prefix = rel.split("/", 1)[0]
    return prefix if prefix in LOCALE_DIRS and prefix not in MARKET_DIRS else ""


def base_name(rel: str) -> str:
    name = rel.rsplit("/", 1)[-1]
    if name == "index.html":
        parts = rel.split("/")
        return parts[-2] if len(parts) > 1 else ""
    return name


def parse_page(rel: str, path: Path, html: str):
    end = HEAD_END_RE.search(html)
    if not end:
        return None
    head = html[: end.start()]
    info = {
        "rel": rel,
        "path": path,
        "html": html,
        "noindex": False,
        "refresh": False,
        "canonical": "",
        "alternates": [],
        "lang": "",
        "dir": "",
    }
    for tag in META_RE.findall(head):
        attrs = attrs_of(tag)
        name = attrs.get("name", "").lower()
        if name in ("robots", "googlebot") and "noindex" in attrs.get("content", "").lower():
            info["noindex"] = True
        if attrs.get("http-equiv", "").lower() == "refresh":
            info["refresh"] = True
    for tag in LINK_RE.findall(head):
        attrs = attrs_of(tag)
        rels = attrs.get("rel", "").lower().split()
        if "canonical" in rels and attrs.get("href") and not info["canonical"]:
            info["canonical"] = attrs["href"]
        if "alternate" in rels and attrs.get("hreflang") and attrs.get("href"):
            info["alternates"].append((attrs["hreflang"], attrs["href"]))
    tag = HTML_TAG_RE.search(html)
    if tag:
        attrs = attrs_of(tag.group(1))
        info["lang"] = attrs.get("lang", "")
        info["dir"] = attrs.get("dir", "")
    return info


def is_self_canonical(info: dict) -> bool:
    canonical = info["canonical"]
    return bool(canonical) and same_site_url(canonical) and route_of_url(canonical) == expected_route(info["rel"])


def is_published(info: dict) -> bool:
    return not info["noindex"] and not info["refresh"] and is_self_canonical(info)


def hreflang_code(info: dict, locale: str) -> str:
    raw = (info["lang"] or locale or "en").strip().lower()
    return HREFLANG_ALIAS.get(raw, raw)


def replace_alternates(html: str, block: str) -> str:
    stripped = ALT_RE.sub("", html)
    if not block:
        return stripped
    match = CANON_TAG_RE.search(stripped)
    if match:
        prefix = stripped[: match.end()]
        tail = stripped[match.end():]
        # Keep the block on its own lines even when the canonical tag shares a
        # line with minified markup; otherwise a second run rewrites the file.
        if NEWLINE_START_RE.match(tail):
            return prefix + "\n" + block + tail
        return prefix + "\n" + block + "\n" + tail
    end = HEAD_END_RE.search(stripped)
    if not end:
        return html
    return stripped[: end.start()] + block + "\n" + stripped[end.start():]


def apply_direction(info: dict) -> str:
    html = info["html"]
    tag = HTML_TAG_RE.search(html)
    if not tag:
        return html
    attrs = tag.group(1)
    rtl = (info["lang"] or "").lower().split("-")[0] in RTL_LANGS
    match = DIR_RE.search(attrs)
    if rtl and (not match or match.group(1).lower() != "rtl"):
        if match:
            attrs = attrs[: match.start()] + 'dir="rtl"' + attrs[match.end():]
        else:
            attrs = attrs + ' dir="rtl"'
    elif not rtl and match and match.group(1).lower() == "rtl":
        attrs = attrs[: match.start()] + attrs[match.end():]
    else:
        return html
    return html[: tag.start(1)] + attrs + html[tag.end(1):]


def main() -> int:
    parser = argparse.ArgumentParser(description="Build reciprocal hreflang clusters for localized content pages.")
    parser.add_argument("site", help="site directory (for example _site)")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--verbose", action="store_true")
    args = parser.parse_args()

    root = Path(args.site).resolve()
    if not root.is_dir():
        print(f"not a directory: {root}", file=sys.stderr)
        return 2

    all_files = set()
    localized_paths = []
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if not d.startswith(".") and d != "node_modules")
        for name in sorted(filenames):
            if not name.lower().endswith(".html"):
                continue
            full = Path(dirpath) / name
            rel = full.relative_to(root).as_posix()
            all_files.add(rel)
            locale = locale_of(rel)
            if not locale or name in SKIP_FILES:
                continue
            rest = rel.split("/", 1)[1]
            if rest == "index.html" or rest.startswith("calculators/"):
                continue
            localized_paths.append((rel, full))

    localized = {}
    for rel, full in localized_paths:
        html = full.read_text(encoding="utf-8", errors="ignore")
        info = parse_page(rel, full, html)
        if info is not None:
            localized[rel] = info

    english_cache = {}

    def load_english(rel: str):
        if rel in english_cache:
            return english_cache[rel]
        info = None
        if rel in all_files:
            full = root / rel
            info = parse_page(rel, full, full.read_text(encoding="utf-8", errors="ignore"))
        english_cache[rel] = info
        return info

    def valid_english(info) -> bool:
        return bool(info) and is_published(info) and (info["lang"] or "en").lower().split("-")[0] == "en"

    def rel_for_route(route: str):
        stripped = route.lstrip("/")
        candidates = ["index.html"] if not stripped else [stripped, stripped + "/index.html"]
        for candidate in candidates:
            if candidate in all_files and expected_route(candidate) == route:
                return candidate
        return None

    def resolve_english(rel: str):
        info = load_english(rel)
        if valid_english(info):
            return info
        if info and info["canonical"] and same_site_url(info["canonical"]):
            route = route_of_url(info["canonical"])
            if route != expected_route(rel):
                target_rel = rel_for_route(route)
                if target_rel:
                    target = load_english(target_rel)
                    if valid_english(target):
                        return target
        return None

    def english_for(info: dict):
        rest = info["rel"].split("/", 1)[1]
        target = resolve_english(rest)
        if target:
            return target
        # Repair hint: an existing English/x-default alternate, but only when it
        # names a published page with the same page name (methodology.html ->
        # /calculator/methodology.html). This keeps a wrong slug link from ever
        # being promoted into a cluster.
        for code, href in info["alternates"]:
            lowered = code.lower()
            if lowered != "x-default" and not lowered.startswith("en"):
                continue
            if not same_site_url(href) or route_of_url(href) == expected_route(info["rel"]):
                continue
            target_rel = rel_for_route(route_of_url(href))
            if not target_rel:
                continue
            candidate = load_english(target_rel)
            if valid_english(candidate) and base_name(candidate["rel"]) == base_name(info["rel"]):
                return candidate
        return None

    clusters = {}
    orphans = []
    for rel in sorted(localized):
        info = localized[rel]
        if not is_published(info):
            continue
        english = english_for(info)
        if english is None:
            orphans.append(info)
            continue
        key = route_of_url(english["canonical"])
        clusters.setdefault(key, {"en": english, "locals": []})["locals"].append(info)

    stats = {"clusters": 0, "members": 0, "rewritten": 0, "stripped": 0, "conflicts": 0, "rtl": 0, "orphans": len(orphans)}
    kept = set()

    for key in sorted(clusters):
        entry = clusters[key]
        english = entry["en"]
        english_rest = english["rel"]
        # Prefer the edition that mirrors the English path; a legacy duplicate
        # path in the same language stays outside the cluster.
        locals_sorted = sorted(
            entry["locals"],
            key=lambda item: (item["rel"].split("/", 1)[1] != english_rest, len(item["rel"]), item["rel"]),
        )
        members = []
        seen_codes = {}
        for member in [english] + locals_sorted:
            code = hreflang_code(member, locale_of(member["rel"]))
            if code in seen_codes:
                stats["conflicts"] += 1
                if args.verbose:
                    print(f"  conflicting {code}: keeping {seen_codes[code]['rel']}, skipping {member['rel']}")
                continue
            seen_codes[code] = member
            members.append((code, member))
        if len(members) < 2:
            continue
        stats["clusters"] += 1
        entries = sorted(members, key=lambda pair: (pair[0] != "en", pair[0]))
        lines = [
            f'<link rel="alternate" hreflang="{code}" href="{member["canonical"]}">'
            for code, member in entries
        ]
        lines.append(f'<link rel="alternate" hreflang="x-default" href="{english["canonical"]}">')
        block = "\n".join(lines)
        for code, member in entries:
            kept.add(member["rel"])
            stats["members"] += 1
            updated = member["html"]
            if (member["lang"] or "").lower().split("-")[0] in RTL_LANGS:
                updated = apply_direction(dict(member, html=updated))
                if updated != member["html"]:
                    stats["rtl"] += 1
            updated = replace_alternates(updated, block)
            if updated != member["html"]:
                stats["rewritten"] += 1
                if args.verbose:
                    print(f"  cluster {key}: {', '.join(c for c, _ in entries)} -> {member['rel']}")
                if not args.dry_run:
                    member["path"].write_text(updated, encoding="utf-8")
                member["html"] = updated

    for rel in sorted(localized):
        if rel in kept:
            continue
        info = localized[rel]
        html = info["html"]
        if "hreflang=" not in html.lower():
            continue
        own_code = hreflang_code(info, locale_of(rel)).lower()
        stale = False
        for code, href in info["alternates"]:
            lowered = code.lower()
            if lowered == "x-default" or lowered != own_code:
                stale = True
                break
            if not same_site_url(href) or route_of_url(href) != expected_route(rel):
                stale = True
                break
        if not stale:
            continue
        cleaned = ALT_RE.sub("", html)
        if cleaned != html:
            stats["stripped"] += 1
            if args.verbose:
                print(f"  stripped stale alternates: {rel}")
            if not args.dry_run:
                info["path"].write_text(cleaned, encoding="utf-8")

    print(
        "content hreflang: {clusters} clusters, {members} published editions, {rewritten} pages rewritten, "
        "{stripped} stripped, {conflicts} conflicting editions skipped, {orphans} editions without an English source, "
        "rtl normalized {rtl}".format(**stats)
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
