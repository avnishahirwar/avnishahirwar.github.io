#!/usr/bin/env python3
"""Show a country flag and country name next to every language edition.

The site publishes 50 language editions, and a bare language name such as
"Naijá" or "سنڌي" does not tell most visitors which country it belongs to.
This adds a flag glyph and the English country name to each edition card on
the languages directory and to the shared header language selector, so a
visitor can recognise their country at a glance.

Flags are written as regional-indicator emoji: no extra image requests and no
page-weight increase. The country name is always spelled out next to the flag,
so recognition does not depend on the font rendering the glyph.

Usage:
  python3 scripts/add-language-flags.py --dry-run
  python3 scripts/add-language-flags.py
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAGE = ROOT / "calculator" / "languages.html"
SHELL_JS = ROOT / "assets" / "site-shell.js"
SHELL_CSS = ROOT / "assets" / "site-shell.css"

# locale -> (flag, English country name)
LOCALES: dict[str, tuple[str, str]] = {
    "en": ("🇬🇧", "United Kingdom"),
    "am": ("🇪🇹", "Ethiopia"),
    "ar": ("🇸🇦", "Saudi Arabia"),
    "arz": ("🇪🇬", "Egypt"),
    "bho": ("🇮🇳", "India"),
    "bn": ("🇧🇩", "Bangladesh"),
    "de": ("🇩🇪", "Germany"),
    "es": ("🇪🇸", "Spain"),
    "fa": ("🇮🇷", "Iran"),
    "fil": ("🇵🇭", "Philippines"),
    "fr": ("🇫🇷", "France"),
    "gu": ("🇮🇳", "India"),
    "ha": ("🇳🇬", "Nigeria"),
    "he": ("🇮🇱", "Israel"),
    "hi": ("🇮🇳", "India"),
    "id": ("🇮🇩", "Indonesia"),
    "it": ("🇮🇹", "Italy"),
    "ja": ("🇯🇵", "Japan"),
    "jv": ("🇮🇩", "Indonesia"),
    "kn": ("🇮🇳", "India"),
    "ko": ("🇰🇷", "South Korea"),
    "ml": ("🇮🇳", "India"),
    "mr": ("🇮🇳", "India"),
    "my": ("🇲🇲", "Myanmar"),
    "ne": ("🇳🇵", "Nepal"),
    "nl": ("🇳🇱", "Netherlands"),
    "or": ("🇮🇳", "India"),
    "pa": ("🇮🇳", "India"),
    "pcm": ("🇳🇬", "Nigeria"),
    "pl": ("🇵🇱", "Poland"),
    "ps": ("🇦🇫", "Afghanistan"),
    "pt": ("🇵🇹", "Portugal"),
    "ro": ("🇷🇴", "Romania"),
    "ru": ("🇷🇺", "Russia"),
    "sd": ("🇵🇰", "Pakistan"),
    "si": ("🇱🇰", "Sri Lanka"),
    "so": ("🇸🇴", "Somalia"),
    "sw": ("🇰🇪", "Kenya"),
    "ta": ("🇮🇳", "India"),
    "te": ("🇮🇳", "India"),
    "th": ("🇹🇭", "Thailand"),
    "tr": ("🇹🇷", "Türkiye"),
    "uk": ("🇺🇦", "Ukraine"),
    "ur": ("🇵🇰", "Pakistan"),
    "uz": ("🇺🇿", "Uzbekistan"),
    "vi": ("🇻🇳", "Vietnam"),
    "wuu": ("🇨🇳", "China"),
    "yo": ("🇳🇬", "Nigeria"),
    "yue": ("🇭🇰", "Hong Kong"),
    "zh": ("🇨🇳", "China"),
}

CARD_RE = re.compile(r'<article class="card"><h2>([^<]+)</h2><p>(.*?)</p></article>', re.S)
LINK_RE = re.compile(r'href="/([a-z]{2,3})/index\.html"')

CSS_BLOCK = (
    ".fc-flag{display:inline-block;margin-right:7px;font-size:1.12em;"
    "line-height:1;font-family:\"Apple Color Emoji\",\"Segoe UI Emoji\",\"Noto Color Emoji\",sans-serif}\n"
    ".fc-country-name{color:#4a5a6b}\n"
)


def patch_page(text: str) -> tuple[str, int]:
    changed = 0

    def repl(match: re.Match[str]) -> str:
        nonlocal changed
        name, body = match.group(1), match.group(2)
        link = LINK_RE.search(body)
        code = link.group(1) if link else "en"
        flag, country = LOCALES.get(code, ("", ""))
        if "fc-flag" in name or not flag:
            return match.group(0)
        heading = f'<h2><span class="fc-flag" aria-hidden="true">{flag}</span>{name}</h2>'
        if "fc-country-name" not in body:
            body = f'<span class="fc-country-name">{country}</span> · ' + body
        changed += 1
        return f'<article class="card">{heading}<p>{body}</p></article>'

    return CARD_RE.sub(repl, text), changed


def patch_shell_js(text: str) -> tuple[str, int]:
    """Prefix the shared header language options with their flag."""
    changed = 0
    for code, (flag, _country) in LOCALES.items():
        # option markup inside the no-JS failsafe header
        option_re = re.compile(r'(<option value="%s">)(?!\s*[\U0001F1E6-\U0001F1FF])([^<]*)' % re.escape(code))
        text, n = option_re.subn(lambda m: m.group(1) + flag + " " + m.group(2), text, count=1)
        changed += n

    # the generated header rebuilds its options from the localeNames map
    start = text.find("localeNames={")
    if start != -1:
        end = text.find("}", start)
        block = text[start:end]
        new_block = block
        for code, (flag, _country) in LOCALES.items():
            pair_re = re.compile(r'(\b%s):"(?![\U0001F1E6-\U0001F1FF])([^"]*)"' % re.escape(code))
            new_block = pair_re.sub(lambda m: f'{m.group(1)}:"{flag} {m.group(2)}"', new_block, count=1)
        if new_block != block:
            text = text[:start] + new_block + text[end:]
            changed += 1
    return text, changed


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    page = PAGE.read_text(encoding="utf-8")
    page_new, cards = patch_page(page)
    js = SHELL_JS.read_text(encoding="utf-8")
    js_new, options = patch_shell_js(js)
    css = SHELL_CSS.read_text(encoding="utf-8")

    if not args.dry_run:
        if cards:
            PAGE.write_text(page_new, encoding="utf-8")
        if options:
            SHELL_JS.write_text(js_new, encoding="utf-8")
        if ".fc-flag{" not in css:
            SHELL_CSS.write_text(css.rstrip("\n") + "\n" + CSS_BLOCK, encoding="utf-8")

    verb = "would add" if args.dry_run else "added"
    print(f"{verb} flags to {cards} edition cards and {options} header language options")
    print(f"css rule present: {'.fc-flag{' in css or not args.dry_run}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
