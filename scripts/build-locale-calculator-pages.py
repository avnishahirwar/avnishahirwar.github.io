#!/usr/bin/env python3
"""Publish calculator routes inside the translated locale folders.

Every locale that is translated on this site gets a working calculator route for
every calculator the English site offers. Two tiers keep the published artifact
inside the GitHub Pages size budget:

* The first ``fullPagesPerLocale`` calculators from ``priorityOrder`` are copied
  as full locale pages, so the most used calculators keep a locale URL.
* Every remaining calculator route is written as a small redirect page. It
  answers 200 instead of 404 and forwards the visitor to the English calculator,
  which holds the same content. Redirect pages carry ``noindex`` and a canonical
  that points at the English page, so they never compete with it in search.

The config lives in ``config/locale-launch-calculators.json``. The script is
deploy-time only: it writes into the staged artifact directory and never changes
the repository's locale pages.

Usage: python3 scripts/build-locale-calculator-pages.py [_site] [--dry-run]
"""
from __future__ import annotations

import argparse
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIG = ROOT / "config/locale-launch-calculators.json"
CATALOGUE = ROOT / "config/language-catalogue.json"
SITE = "https://friendlycalculator.in"

STUB_TEMPLATE = """<!doctype html>
<html lang="{locale}"{dir_attr}><head><meta charset="utf-8">
<title>{title} | Friendly Calculator</title>
<meta name="robots" content="noindex,follow">
<link rel="canonical" href="{canonical}">
<meta http-equiv="refresh" content="0; url=/calculators/{slug}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{{font:16px/1.6 system-ui,sans-serif;margin:3rem auto;max-width:40rem;padding:0 1rem;color:#172638}}a{{color:#0b5cab}}</style>
</head><body><main>
<h1>{title}</h1>
<p>This calculator is not published in this language yet. It opens in English with the same calculation and the same formula.</p>
<p><a href="/calculators/{slug}">Open the calculator</a></p>
<p><a href="/{locale}/">{native_name}</a></p>
</main></body></html>
"""


def title_from_slug(slug: str) -> str:
    stem = slug[:-5] if slug.endswith(".html") else slug
    return " ".join(part.capitalize() for part in stem.split("-"))


def native_page_names(source: Path) -> set[str]:
    """Locale pages written in the target language by the translation builder."""
    names = set()
    for page in source.glob("*.html"):
        try:
            head = page.read_text(encoding="utf-8", errors="ignore")[:400]
        except OSError:
            continue
        if 'data-fc-locale-content="native"' in head:
            names.add(page.name)
    return names


def load_locale_meta() -> dict:
    catalogue = json.loads(CATALOGUE.read_text(encoding="utf-8"))
    return {
        item["code"]: {
            "nativeName": item.get("nativeName") or item.get("name") or item["code"],
            "direction": item.get("direction") or "ltr",
        }
        for item in catalogue.get("locales", [])
    }


def load_config() -> dict:
    config = json.loads(CONFIG.read_text(encoding="utf-8"))
    if not isinstance(config.get("locales"), list) or not isinstance(config.get("priorityOrder"), list):
        raise SystemExit("config/locale-launch-calculators.json is malformed")
    return config


def build(target: Path, phase: str, dry_run: bool) -> int:
    config = load_config()
    meta = load_locale_meta()
    keep = set(config["priorityOrder"][: int(config.get("fullPagesPerLocale", 0))])
    copied = stubbed = skipped = 0
    copied_bytes = stub_bytes = 0

    for locale in config["locales"]:
        source = ROOT / locale / "calculators"
        if not source.is_dir():
            skipped += 1
            continue
        dest = target / locale / "calculators"
        if not dry_run:
            dest.mkdir(parents=True, exist_ok=True)
        native = native_page_names(source)

        for page in sorted(source.glob("*.html")):
            slug = page.name
            if slug in native or slug in keep:
                if phase in ("all", "full"):
                    copied_bytes += page.stat().st_size
                    if not dry_run:
                        shutil.copyfile(page, dest / slug)
                    copied += 1
                continue
            if phase not in ("all", "stubs"):
                continue
            info = meta.get(locale, {})
            html = STUB_TEMPLATE.format(
                locale=locale,
                dir_attr=' dir="rtl"' if info.get("direction") == "rtl" else "",
                native_name=info.get("nativeName", locale),
                title=title_from_slug(slug),
                canonical=f"{SITE}/calculators/{slug}",
                slug=slug,
            )
            stub_bytes += len(html.encode("utf-8"))
            if not dry_run:
                (dest / slug).write_text(html, encoding="utf-8")
            stubbed += 1

    # Locales that must resolve the whole catalogue get a redirect page for every
    # English calculator they do not carry natively. Only the English calculator
    # directory defines the slug list, so coverage cannot drift when a locale
    # folder is a partial translation.
    completed = 0
    if phase in ("all", "stubs"):
        english = sorted(p.name for p in (ROOT / "calculators").glob("*.html"))
        for locale in config.get("completeRoutesFor", []):
            dest = target / locale / "calculators"
            native = native_page_names(ROOT / locale / "calculators")
            keep_locale = set(config["priorityOrder"][: int(config.get("fullPagesPerLocale", 0))])
            if not dry_run:
                dest.mkdir(parents=True, exist_ok=True)
            info = meta.get(locale, {})
            for slug in english:
                if (dest / slug).exists():
                    continue
                if phase == "stubs" and (slug in native or slug in keep_locale):
                    source_page = ROOT / locale / "calculators" / slug
                    if source_page.is_file():
                        continue
                html = STUB_TEMPLATE.format(
                    locale=locale,
                    dir_attr=' dir="rtl"' if info.get("direction") == "rtl" else "",
                    native_name=info.get("nativeName", locale),
                    title=title_from_slug(slug),
                    canonical=f"{SITE}/calculators/{slug}",
                    slug=slug,
                )
                stub_bytes += len(html.encode("utf-8"))
                if not dry_run:
                    (dest / slug).write_text(html, encoding="utf-8")
                completed += 1

    print(json.dumps({
        "phase": phase,
        "dryRun": dry_run,
        "locales": len(config["locales"]),
        "localesMissingSource": skipped,
        "fullPagesCopied": copied,
        "fullPageMiB": round(copied_bytes / 1048576, 1),
        "redirectPagesWritten": stubbed,
        "catalogueRoutesCompleted": completed,
        "redirectMiB": round(stub_bytes / 1048576, 1),
    }, indent=2))
    return 0


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("target", nargs="?", default="_site")
    parser.add_argument(
        "--phase",
        choices=("all", "full", "stubs"),
        default="all",
        help="full: copy real locale pages before link repair. "
             "stubs: write redirect pages after link repair. "
             "all: do both in one pass.",
    )
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    return build(Path(args.target).resolve(), args.phase, args.dry_run)


if __name__ == "__main__":
    sys.exit(main())
