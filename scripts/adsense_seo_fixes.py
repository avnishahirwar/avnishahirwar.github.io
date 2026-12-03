#!/usr/bin/env python3
"""One-time site-wide SEO/AdSense fixes for Friendly Calculator.

1. Adds <meta name="google-adsense-account" content="ca-pub-7201974268016404">
   to every HTML page that is missing it (required for AdSense site review).
2. Adds data-fc-enable-auto-ads="true" to the <html> tag of pages that load
   /assets/adsense-domain-gate.js, so the gate can inject the AdSense loader
   after approval (the gate itself still restricts serving to the real domain).
3. (Run separately with --noindex-untranslated) Marks locale pages whose
   <title> is identical to the English source page as noindex,follow, to
   reduce scaled thin/duplicate content across the 50 language editions.

Usage: python3 scripts/adsense_seo_fixes.py [--noindex-untranslated]
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = "ca-pub-7201974268016404"
META = f'<meta name="google-adsense-account" content="{PUB}">'

stat = {"adsense_meta_added": 0, "autoads_flag_added": 0, "noindex_added": 0, "scanned": 0}


def iter_html(root):
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d != ".git"]
        for name in filenames:
            if name.endswith(".html"):
                yield os.path.join(dirpath, name)


def main():
    noindex_untranslated = "--noindex-untranslated" in sys.argv
    for path in iter_html(ROOT):
        stat["scanned"] += 1
        try:
            with open(path, encoding="utf-8", errors="ignore") as f:
                html = f.read()
        except OSError:
            continue
        orig = html

        # 1. AdSense publisher meta tag.
        if "google-adsense-account" not in html:
            m = re.search(r"<head[^>]*>", html)
            if not m:
                continue
            html = html[: m.end()] + "\n" + META + html[m.end():]
            stat["adsense_meta_added"] += 1

        # 2. Auto-ads opt-in flag for pages that already load the gate script.
        if "adsense-domain-gate" in html and 'data-fc-enable-auto-ads' not in html:
            html, n = re.subn(
                r"<html(\s[^>]*?)?>",
                lambda m: '<html%s data-fc-enable-auto-ads="true">' % m.group(1) if m.group(1) is not None else '<html data-fc-enable-auto-ads="true">',
                html,
                count=1,
            )
            if n:
                stat["autoads_flag_added"] += 1

        if html != orig:
            with open(path, "w", encoding="utf-8") as f:
                f.write(html)

    print("scanned:", stat["scanned"])
    print("adsense meta added:", stat["adsense_meta_added"])
    print("autoads flag added:", stat["autoads_flag_added"])

    if noindex_untranslated:
        # Map: for every non-en locale page whose <title> equals the title of the
        # corresponding page at the repo root (English source), set noindex,follow.
        en_titles = {}
        for path in iter_html(ROOT):
            rel = os.path.relpath(path, ROOT)
            if rel.startswith("calculators/") or "/" not in rel:
                with open(path, encoding="utf-8", errors="ignore") as f:
                    m = re.search(r"<title>([^<]*)</title>", f.read(20000))
                if m:
                    en_titles[rel] = m.group(1)
        for path in iter_html(ROOT):
            rel = os.path.relpath(path, ROOT)
            if rel == "index.html" or "/" not in rel:
                continue
            locale = rel.split("/", 1)[0]
            if locale in ("calculators", "assets", "sw", "blog", "news", "international",
                          "india-tools", "calculator", "embed", "extension", "us", "au",
                          "ae", "in", "ca", "uk", "api", "admin", "scripts", "data",
                          "docs", "tests", "guides") or "." in locale:
                continue
            sub = rel.split("/", 1)[1]
            if sub not in en_titles:
                continue
            with open(path, encoding="utf-8", errors="ignore") as f:
                head = f.read(20000)
            m = re.search(r"<title>([^<]*)</title>", head)
            if not m or m.group(1) != en_titles[sub]:
                continue
            with open(path, encoding="utf-8", errors="ignore") as f:
                html = f.read()
            if 'name="robots"' in html:
                html2 = re.sub(r'<meta name="robots" content="[^"]*">',
                               '<meta name="robots" content="noindex,follow">', html, count=1)
            else:
                m2 = re.search(r"<head[^>]*>", html)
                if not m2:
                    continue
                html2 = html[: m2.end()] + '\n<meta name="robots" content="noindex,follow">' + html[m2.end():]
            if html2 != html:
                with open(path, "w", encoding="utf-8") as f:
                    f.write(html2)
                stat["noindex_added"] += 1
        print("noindex added to untranslated locale pages:", stat["noindex_added"])


if __name__ == "__main__":
    main()
