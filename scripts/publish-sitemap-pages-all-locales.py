#!/usr/bin/env python3
"""Publish missing sitemap webpage routes across the configured 50 locales.

This is a route-publication step: it never overwrites existing locale pages. The source
HTML remains the site's calculator/runtime implementation; locale-specific lang, direction,
canonical, social URLs, title prefix, description prefix and reciprocal hreflang are applied.
Review visible copy before treating a route as a fully translated SEO page.
"""
from __future__ import annotations

import argparse
import html
import json
import os
import re
from pathlib import Path
from typing import Iterable

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
CATALOGUE = ROOT / "config/language-catalogue.json"
DEFAULT_WORKBOOK = Path("/home/ubuntu/upload/friendlycalculator_sitemap_webpages.xlsx")
HTML_TAG_RE = re.compile(r"<html\b[^>]*>", re.I)
TITLE_RE = re.compile(r"(<title[^>]*>)(.*?)(</title>)", re.I | re.S)
DESC_RE = re.compile(r'(<meta\b[^>]*\bname=["\']description["\'][^>]*\bcontent=["\'])([^"\']*)(["\'][^>]*>)', re.I | re.S)
CANON_RE = re.compile(r'(<link\b[^>]*\brel=["\']canonical["\'][^>]*\bhref=["\'])([^"\']*)(["\'][^>]*>)', re.I | re.S)
OG_URL_RE = re.compile(r'(<meta\b[^>]*\bproperty=["\']og:url["\'][^>]*\bcontent=["\'])([^"\']*)(["\'][^>]*>)', re.I | re.S)
OG_TITLE_RE = re.compile(r'(<meta\b[^>]*\bproperty=["\']og:title["\'][^>]*\bcontent=["\'])([^"\']*)(["\'][^>]*>)', re.I | re.S)
OG_DESC_RE = re.compile(r'(<meta\b[^>]*\bproperty=["\']og:description["\'][^>]*\bcontent=["\'])([^"\']*)(["\'][^>]*>)', re.I | re.S)
TW_TITLE_RE = re.compile(r'(<meta\b[^>]*\bname=["\']twitter:title["\'][^>]*\bcontent=["\'])([^"\']*)(["\'][^>]*>)', re.I | re.S)
TW_DESC_RE = re.compile(r'(<meta\b[^>]*\bname=["\']twitter:description["\'][^>]*\bcontent=["\'])([^"\']*)(["\'][^>]*>)', re.I | re.S)
HREFLANG_RE = re.compile(r'\s*<link\b[^>]*\brel=["\']alternate["\'][^>]*\bhreflang=["\'][^"\']+["\'][^>]*>', re.I)
HEAD_CLOSE_RE = re.compile(r"</head>", re.I)


def load_sources(workbook: Path, locale_codes: set[str]) -> list[str]:
    ws = load_workbook(workbook, read_only=True, data_only=True)["Webpages"]
    sources: set[str] = set()
    for row in ws.iter_rows(min_row=2, values_only=True):
        raw = row[2]
        if not raw:
            continue
        rel = str(raw).lstrip("/") or "index.html"
        if rel.split("/", 1)[0] in locale_codes:
            continue
        if rel.endswith(".html") and (ROOT / rel).is_file():
            sources.add(rel)
    return sorted(sources)


def hreflang_block(source: str, all_codes: list[str]) -> str:
    source_url = source[:-10] + "/" if source.endswith("/index.html") else "/" + source
    lines = [f'<link rel="alternate" hreflang="en" href="https://friendlycalculator.in{source_url}">']
    lines.append(f'<link rel="alternate" hreflang="x-default" href="https://friendlycalculator.in{source_url}">')
    for code in all_codes:
        if code == "en":
            continue
        target = f"/{code}/{source}" if source != "index.html" else f"/{code}/index.html"
        lines.append(f'<link rel="alternate" hreflang="{code}" href="https://friendlycalculator.in{target}">')
    return "\n" + "\n".join(lines) + "\n"


def localize(source_html: str, source: str, locale: dict, all_codes: list[str]) -> str:
    code = locale["code"]
    native = locale["nativeName"]
    target_path = f"/{code}/{source}" if source != "index.html" else f"/{code}/index.html"
    target_url = "https://friendlycalculator.in" + target_path
    out = source_html
    direction = locale.get("direction", "ltr")
    out = HTML_TAG_RE.sub(f'<html lang="{code}"' + (f' dir="{direction}"' if direction == "rtl" else "") + '>', out, count=1)

    tm = TITLE_RE.search(out)
    new_title = ""
    if tm:
        base = re.sub(r"\s+", " ", html.unescape(tm.group(2))).strip()
        short = base.split("|")[0].strip()
        new_title = f"{short} ({native}) | Friendly Calculator"
        if len(new_title) > 68:
            new_title = f"{short} ({native}) | Friendly Calc"
        out = out[:tm.start(2)] + html.escape(new_title, quote=True) + out[tm.end(2):]

    dm = DESC_RE.search(out)
    new_desc = ""
    if dm:
        base = re.sub(r"\s+", " ", html.unescape(dm.group(2))).strip()
        candidate = f"[{native}] {base}"
        if len(candidate) > 160:
            candidate = candidate[:157].rsplit(" ", 1)[0].rstrip(" ,;:-") + "."
        new_desc = html.escape(candidate, quote=True)
        out = out[:dm.start(2)] + new_desc + out[dm.end(2):]

    out = CANON_RE.sub(rf"\g<1>{target_url}\g<3>", out, count=1)
    out = OG_URL_RE.sub(rf"\g<1>{target_url}\g<3>", out, count=1)
    if new_title:
        out = OG_TITLE_RE.sub(rf"\g<1>{html.escape(new_title, quote=True)}\g<3>", out, count=1)
        out = TW_TITLE_RE.sub(rf"\g<1>{html.escape(new_title, quote=True)}\g<3>", out, count=1)
    if new_desc:
        out = OG_DESC_RE.sub(rf"\g<1>{new_desc}\g<3>", out, count=1)
        out = TW_DESC_RE.sub(rf"\g<1>{new_desc}\g<3>", out, count=1)

    # Remove stale alternates and add a complete reciprocal set for this route.
    out = HREFLANG_RE.sub("", out)
    marker = '<meta name="fc-locale-route" content="published-from-sitemap-source">'
    fallback_robots = '<meta name="robots" content="noindex,follow" data-locale-publication="fallback">'
    if marker not in out:
        out = out.replace("</head>", fallback_robots + "\n" + marker + "\n" + hreflang_block(source, all_codes) + "</head>", 1)
    return out


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--workbook", type=Path, default=DEFAULT_WORKBOOK)
    parser.add_argument("--locale", help="Comma-separated locale codes; default is all non-English locales")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    catalogue = json.loads(CATALOGUE.read_text(encoding="utf-8"))
    locales = catalogue["locales"]
    codes = {x["code"] for x in locales}
    selected_codes = set(args.locale.split(",")) if args.locale else codes - {catalogue["defaultLocale"]}
    unknown = selected_codes - codes
    if unknown:
        raise SystemExit(f"Unknown locale codes: {', '.join(sorted(unknown))}")
    selected = [x for x in locales if x["code"] in selected_codes]
    sources = load_sources(args.workbook, codes)
    created = 0
    skipped = 0
    missing_sources = 0
    for source in sources:
        source_path = ROOT / source
        if not source_path.is_file():
            missing_sources += 1
            continue
        source_html = source_path.read_text(encoding="utf-8", errors="replace")
        for locale in selected:
            target = ROOT / locale["code"] / source
            if target.exists():
                skipped += 1
                continue
            created += 1
            if not args.dry_run:
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text(localize(source_html, source, locale, [x["code"] for x in locales]), encoding="utf-8")
    print(f"Sitemap sources: {len(sources)}; locales: {len(selected)}; created: {created}; already present: {skipped}; missing sources: {missing_sources}; write={not args.dry_run}")


if __name__ == "__main__":
    main()
