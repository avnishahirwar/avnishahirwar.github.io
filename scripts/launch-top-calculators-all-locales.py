#!/usr/bin/env python3
"""Prepare clearly labelled, noindex English fallback routes for the core calculator set."""
import html as html_mod
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATALOGUE_PATH = os.path.join(ROOT, "config", "language-catalogue.json")

EXTRA_TOP = [
    "basic-calculator.html",
    "percentage-calculator.html",
    "age-calculator.html",
    "bmi-calculator.html",
    "home-loan-emi-calculator.html",
    "car-loan-calculator.html",
    "gst-calculator.html",
    "sip-calculator.html",
    "compound-interest-calculator.html",
    "simple-interest-calculator.html",
    "discount-calculator.html",
    "unit-converter.html",
    "calorie-calculator.html",
    "salary-calculator.html",
    "cpu-performance-calculator.html",
    "uptime-sla-calculator.html",
    "ai-inference-cost-calculator.html",
    "neural-network-parameter-calculator.html",
    "robot-battery-runtime-calculator.html",
    "robot-gear-ratio-calculator.html",
    "ip-address-calculator.html",
    "cidr-subnet-calculator.html",
    "latency-bandwidth-product-calculator.html",
    "api-rate-limit-calculator.html",
]

HTML_TAG_RE = re.compile(r"<html\b[^>]*>", re.I)
TITLE_RE = re.compile(r"(<title[^>]*>)(.*?)(</title>)", re.I | re.S)
DESC_RE = re.compile(
    r'(<meta\b[^>]*\bname=["\']description["\'][^>]*\bcontent=["\'])([^"\']*)(["\'][^>]*>)',
    re.I | re.S,
)
CANON_RE = re.compile(
    r'(<link\b[^>]*\brel=["\']canonical["\'][^>]*\bhref=["\'])([^"\']*)(["\'][^>]*>)',
    re.I | re.S,
)
OG_URL_RE = re.compile(
    r'(<meta\b[^>]*\bproperty=["\']og:url["\'][^>]*\bcontent=["\'])([^"\']*)(["\'][^>]*>)',
    re.I | re.S,
)
OG_TITLE_RE = re.compile(
    r'(<meta\b[^>]*\bproperty=["\']og:title["\'][^>]*\bcontent=["\'])([^"\']*)(["\'][^>]*>)',
    re.I | re.S,
)
OG_DESC_RE = re.compile(
    r'(<meta\b[^>]*\bproperty=["\']og:description["\'][^>]*\bcontent=["\'])([^"\']*)(["\'][^>]*>)',
    re.I | re.S,
)
TW_TITLE_RE = re.compile(
    r'(<meta\b[^>]*\bname=["\']twitter:title["\'][^>]*\bcontent=["\'])([^"\']*)(["\'][^>]*>)',
    re.I | re.S,
)
TW_DESC_RE = re.compile(
    r'(<meta\b[^>]*\bname=["\']twitter:description["\'][^>]*\bcontent=["\'])([^"\']*)(["\'][^>]*>)',
    re.I | re.S,
)
HREFLANG_RE = re.compile(r'\s*<link\b[^>]*\brel=["\']alternate["\'][^>]*\bhreflang=["\'][^"\']+["\'][^>]*>', re.I)
HEAD_CLOSE_RE = re.compile(r"</head>", re.I)


def get_core_calculators() -> list[str]:
    slugs = set(EXTRA_TOP)
    es_dir = os.path.join(ROOT, "es", "calculators")
    if os.path.isdir(es_dir):
        for f in os.listdir(es_dir):
            if f.endswith(".html"):
                slugs.add(f)
    return sorted(slugs)


def localize_html(src_html: str, slug: str, loc: dict, all_codes: list[str]) -> str:
    """Create a clearly labelled English fallback route, never a fake translation.

    The target locale is recorded for routing only. The document language remains
    English because all copied visible content is English. The fallback is noindex
    and contains no hreflang claims until a reviewed translation is published.
    """
    code = loc["code"]
    native = loc["nativeName"]
    source_url = f"https://friendlycalculator.in/calculators/{slug}"
    target_url = f"https://friendlycalculator.in/{code}/calculators/{slug}"

    def update_root(match: re.Match) -> str:
        attrs = match.group(1)
        attrs = re.sub(r"\\s+lang\\s*=\\s*([\"'])[^\"']*\\1", "", attrs, flags=re.I)
        attrs = re.sub(r"\\s+dir\\s*=\\s*([\"'])[^\"']*\\1", "", attrs, flags=re.I)
        attrs = re.sub(r"\\s+data-locale-fallback\\s*=\\s*([\"'])[^\"']*\\1", "", attrs, flags=re.I)
        return f'<html{attrs} lang="en" dir="ltr" data-locale-fallback="{html_mod.escape(code, quote=True)}">'

    out = HTML_TAG_RE.sub(update_root, src_html, count=1)

    # Keep a self-canonical URL for the fallback but do not assert it is translated.
    if CANON_RE.search(out):
        out = CANON_RE.sub(lambda m: m.group(1) + target_url + m.group(3), out, count=1)
    if OG_URL_RE.search(out):
        out = OG_URL_RE.sub(lambda m: m.group(1) + target_url + m.group(3), out, count=1)

    # Keep structured-data page URLs in sync while retaining the English language.
    out = out.replace(source_url, target_url)

    # A fallback page is not a member of a translated hreflang cluster.
    out = HREFLANG_RE.sub("", out)
    out = re.sub(r'<meta\\b(?=[^>]*\\bname=["\\'](?:robots|googlebot)["\\'])[^>]*>', "", out, flags=re.I)
    notice = (
        '<aside class="fc-translation-pending" role="note" aria-label="Translation status" '
        'style="margin:12px auto;padding:10px 14px;max-width:1100px;border:1px solid #d8bd82;'
        'border-radius:10px;background:#fff8e8;color:#493a1f;font:14px/1.5 system-ui,sans-serif">'
        f'English content — translation pending for {html_mod.escape(native)}. '
        'This page is not yet a reviewed translation.</aside>'
    )
    body_match = re.search(r"<body\\b[^>]*>", out, re.I)
    if body_match:
        out = out[:body_match.end()] + notice + out[body_match.end():]

    robots = '<meta name="robots" content="noindex,follow" data-locale-publication="fallback">'
    head_match = re.search(r"</head>", out, re.I)
    if head_match:
        out = out[:head_match.start()] + robots + "\\n" + out[head_match.start():]
    return out


def main():
    write = "--write" in sys.argv
    with open(CATALOGUE_PATH, "r", encoding="utf-8") as fh:
        cat = json.load(fh)
    locales = cat["locales"]
    all_codes = [x["code"] for x in locales]
    core_slugs = get_core_calculators()

    created = 0
    skipped = 0
    for slug in core_slugs:
        src_path = os.path.join(ROOT, "calculators", slug)
        if not os.path.exists(src_path):
            continue
        with open(src_path, "r", encoding="utf-8", errors="replace") as fh:
            src_html = fh.read()

        for loc in locales:
            code = loc["code"]
            if code == "en":
                continue
            dest_dir = os.path.join(ROOT, code, "calculators")
            dest_path = os.path.join(dest_dir, slug)
            if os.path.exists(dest_path):
                skipped += 1
                continue
            created += 1
            if write:
                os.makedirs(dest_dir, exist_ok=True)
                localized = localize_html(src_html, slug, loc, all_codes)
                with open(dest_path, "w", encoding="utf-8") as fh:
                    fh.write(localized)

    print(f"Core {len(core_slugs)} calculators across {len(locales)} locales (write={write}): created={created}, already_existed={skipped}")


if __name__ == "__main__":
    main()
