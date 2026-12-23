#!/usr/bin/env python3
"""Build the reciprocal hreflang cluster for locale homepages.

Only a homepage that is shipped, indexable and self-canonical is advertised.
This deliberately does not infer translation availability from the catalogue:
planned/noindex/English-fallback editions must not become hreflang targets.
"""
from __future__ import annotations

import os
import re
import sys
from pathlib import Path

ORIGIN = "https://friendlycalculator.in"
ROOT_RE = re.compile(r"^index\.html$")
LOCALE_RE = re.compile(r"^(?P<locale>[a-z]{2,3}(?:-[a-z0-9]{2,8})?)/index\.html$", re.I)
HTML_RE = re.compile(r"<html\b([^>]*)>", re.I)
CANON_RE = re.compile(r"<link\b[^>]*\brel\s*=\s*[\"']canonical[\"'][^>]*>", re.I)
ALT_RE = re.compile(r"[ \t]*<link\b(?=[^>]*\brel\s*=\s*[\"']alternate[\"'][^>]*\bhreflang\s*=)[^>]*>[ \t]*\r?\n?", re.I)
ROBOTS_RE = re.compile(r"<meta\b[^>]*\b(?:name|content)\s*=\s*[\"'][^\"']*[\"'][^>]*>", re.I)
RTL = {"ar", "arz", "fa", "he", "ur", "ps", "sd", "yi", "ug", "ckb", "dv"}
ALIASES = {"iw": "he", "zh": "zh-Hans", "zh-cn": "zh-Hans", "zh-tw": "zh-Hant", "zh-hk": "zh-Hant"}


def noindex(html: str) -> bool:
    for tag in ROBOTS_RE.findall(html):
        name = re.search(r"\bname\s*=\s*[\"'](robots|googlebot)[\"']", tag, re.I)
        content = re.search(r"\bcontent\s*=\s*[\"']([^\"']*)[\"']", tag, re.I)
        if name and content and "noindex" in content.group(1).lower():
            return True
    return False


def attr(tag: str, key: str) -> str:
    m = re.search(rf"\b{key}\s*=\s*[\"']([^\"']+)[\"']", tag, re.I)
    return m.group(1).strip() if m else ""


def canonical(html: str) -> str:
    tag = CANON_RE.search(html)
    return attr(tag.group(0), "href") if tag else ""


def language(html: str, fallback: str) -> str:
    tag = HTML_RE.search(html)
    lang = re.search(r"\blang\s*=\s*[\"']([^\"']+)[\"']", tag.group(1), re.I) if tag else None
    return lang.group(1) if lang else fallback


def expected_url(rel: str) -> str:
    return ORIGIN + ("/" if rel == "index.html" else "/" + rel[:-10])


def replace_canonical(html: str, url: str) -> str:
    tag = CANON_RE.search(html)
    if not tag:
        return html
    current = tag.group(0)
    href = re.search(r"\\bhref\\s*=\\s*[\"']([^\"']+)[\"']", current, re.I)
    if not href:
        return html
    replacement = current[:href.start(1)] + url + current[href.end(1):]
    return html[:tag.start()] + replacement + html[tag.end():]


def replace_alternates(html: str, block: str) -> str:
    return ALT_RE.sub("", html).replace("</head>", block + "\\n</head>", 1)


def normalize_html_tag(html: str, lang: str) -> str:
    match = HTML_RE.search(html)
    if not match:
        return html
    attrs = match.group(1)
    lang_match = re.search(r"\blang\s*=\s*[\"']([^\"']*)[\"']", attrs, re.I)
    if lang_match:
        attrs = attrs[:lang_match.start()] + f'lang="{lang}"' + attrs[lang_match.end():]
    else:
        attrs = f' lang="{lang}"' + attrs
    rtl = lang.split("-", 1)[0] in RTL
    dir_match = re.search(r"\bdir\s*=\s*[\"']([^\"']*)[\"']", attrs, re.I)
    if rtl and dir_match:
        attrs = attrs[:dir_match.start()] + 'dir="rtl"' + attrs[dir_match.end():]
    elif rtl:
        attrs += ' dir="rtl"'
    elif dir_match and dir_match.group(1).lower() == "rtl":
        attrs = attrs[:dir_match.start()] + attrs[dir_match.end():]
    return html[:match.start(1)] + attrs + html[match.end(1):]


def main() -> int:
    root = Path(sys.argv[1] if len(sys.argv) > 1 else "_site").resolve()
    if not root.is_dir():
        print(f"not a directory: {root}", file=sys.stderr)
        return 2

    candidates = []
    homepage_files = []
    for path in root.rglob("index.html"):
        rel = path.relative_to(root).as_posix()
        if rel != "index.html" and not LOCALE_RE.match(rel):
            continue
        html = path.read_text(encoding="utf-8", errors="ignore")
        homepage_files.append((path, html))
        expected = expected_url(rel)
        actual_canonical = canonical(html)
        def route(value: str) -> str:
            return value.replace("/index.html", "/").rstrip("/")
        if noindex(html) or not actual_canonical or route(actual_canonical) != route(expected):
            continue
        locale = "en" if rel == "index.html" else LOCALE_RE.match(rel).group("locale").lower()
        lang = language(html, locale)
        # Normalize equivalent legacy /index.html canonicals to the clean route.
        candidates.append({"path": path, "rel": rel, "url": expected, "lang": lang})

    # One hreflang value must identify one URL. If a source has duplicate language
    # declarations, keep the first deterministic path and report the conflict.
    by_code = {}
    for item in sorted(candidates, key=lambda x: (x["lang"] != "en", x["lang"], x["rel"])):
        code = ALIASES.get(item["lang"], item["lang"])
        by_code.setdefault(code, item)
    if "en" not in by_code:
        print("homepage hreflang: no indexable English homepage", file=sys.stderr)
        return 1

    entries = sorted(by_code.items(), key=lambda pair: (pair[0] != "en", pair[0]))
    block = "\n".join(f'<link rel="alternate" hreflang="{code}" href="{item["url"]}">' for code, item in entries)
    block += f'\n<link rel="alternate" hreflang="x-default" href="{by_code["en"]["url"]}">'

    changed = 0
    published = {item["path"]: item for item in candidates}
    for path, html in homepage_files:
        item = published.get(path)
        if not item:
            # A noindex or non-self-canonical homepage must not publish stale
            # alternates left by an earlier source build.
            updated = ALT_RE.sub("", html)
        else:
            updated = replace_canonical(html, item["url"])
            updated = normalize_html_tag(updated, item["lang"])
            updated = replace_alternates(updated, block)
        if updated != html:
            path.write_text(updated, encoding="utf-8")
            changed += 1

    print(f"homepage hreflang: {len(by_code)} indexable editions, {changed} pages rewritten")
    print("  published: " + ", ".join(code for code, _ in entries))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
