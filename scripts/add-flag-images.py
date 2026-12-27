#!/usr/bin/env python3
"""Replace language-card flag emoji with real flag images.

Windows and several desktop browsers do not render regional-indicator emoji as
country flags, so the emoji alone is invisible there. This script downloads a
small PNG per country into assets/flags/ and rewrites the card markup to use an
<img> while keeping the country name next to it.

Idempotent: a second run finds no emoji spans and downloads nothing new.
"""
from __future__ import annotations

import argparse
import pathlib
import re
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = ROOT / "calculator" / "languages.html"
FLAG_DIR = ROOT / "assets" / "flags"
CDN = "https://flagcdn.com/w40/{code}.png"

SPAN_RE = re.compile(
    r'<span class="fc-flag" aria-hidden="true">([\U0001F1E6-\U0001F1FF]{2})</span>'
)

BASE = 0x1F1E6  # REGIONAL INDICATOR SYMBOL LETTER A


def iso2(emoji: str) -> str:
    return "".join(chr(ord(ch) - BASE + ord("a")) for ch in emoji)


def fetch(code: str, dry: bool) -> str:
    target = FLAG_DIR / f"flag-{code}.png"
    if target.exists() and target.stat().st_size > 0:
        return "cached"
    if dry:
        return "would-download"
    FLAG_DIR.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(CDN.format(code=code), headers={"User-Agent": "friendlycalculator-flagging/1.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = resp.read()
    if len(data) < 60 or not data.startswith(b"\x89PNG"):
        raise RuntimeError(f"unexpected payload for {code}")
    target.write_bytes(data)
    return f"downloaded({len(data)}B)"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    if not PAGE.exists():
        print(f"missing {PAGE}", file=sys.stderr)
        return 2
    html = PAGE.read_text(encoding="utf-8")
    found = SPAN_RE.findall(html)
    print(f"emoji flag spans found: {len(found)}")

    codes = sorted({iso2(e) for e in found})
    stats = {}
    for code in codes:
        try:
            stats[code] = fetch(code, args.dry_run)
        except Exception as exc:  # noqa: BLE001
            stats[code] = f"FAILED: {exc}"
            print(f"  {code}: {stats[code]}", file=sys.stderr)

    ok = {c for c, s in stats.items() if not s.startswith("FAILED")}
    print(f"countries: {len(codes)}, usable: {len(ok)}")

    replaced = 0

    def sub(m: re.Match[str]) -> str:
        nonlocal replaced
        code = iso2(m.group(1))
        if code not in ok:
            return m.group(0)  # keep emoji when no image is available
        replaced += 1
        return (
            f'<img class="fc-flag" src="/assets/flags/flag-{code}.png" alt="" '
            f'width="20" height="14" loading="lazy" decoding="async">'
        )

    new_html = SPAN_RE.sub(sub, html)
    print(f"spans rewritten: {replaced}")
    if replaced and not args.dry_run:
        PAGE.write_text(new_html, encoding="utf-8")
        print("page updated")
    elif replaced:
        print("dry-run: page not written")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
