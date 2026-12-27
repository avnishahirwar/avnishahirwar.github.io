#!/usr/bin/env python3
"""AdSense readiness audit for friendlycalculator.in.

Runs against the repository that gets published, so a finding here is a finding
on the live site once Pages finishes deploying.
"""
from __future__ import annotations

import json
import os
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

ESSENTIAL = {
    "Privacy Policy": "calculator/privacy.html",
    "About Us": "calculator/about.html",
    "Contact Us": "calculator/contact.html",
    "Cookie Policy": "calculator/cookies.html",
    "Disclaimer": "calculator/disclaimer.html",
    "Editorial policy": "calculator/editorial-policy.html",
    "Methodology": "calculator/methodology.html",
}

PLACEHOLDER_PATTERNS = [
    (r"\bcoming soon\b", "coming soon"),
    (r"\blorem ipsum\b", "lorem ipsum"),
    (r"\bunder construction\b", "under construction"),
    (r"\bplaceholder text\b", "placeholder text"),
    (r"\bTODO\b", "TODO"),
    (r"\bTBD\b", "TBD"),
    (r"\bundefined\b", "undefined"),
    (r"\bFIXME\b", "FIXME"),
    (r">\s*\?\s*<", "bare question mark"),
]

BANNED_TOPIC = re.compile(
    r"\b(porn|xxx|nude|sex cam|escort|gambling|casino|betting|satta|matka|"
    r"hack(?:ing)? (?:tool|password|account)|crack(?:ed)? (?:software|password)|"
    r"drug(?:s)? (?:buy|store)|cocaine|heroin|weapon|gun (?:buy|sale)|"
    r"pirated|torrent download|streaming free movie)\b",
    re.I,
)

AD_SNIPPET = re.compile(r"pagead2\.googlesyndication\.com|adsbygoogle", re.I)


def read(path: Path) -> str:
    try:
        return path.read_text(encoding="utf-8", errors="replace")
    except Exception:
        return ""


def visible_words(html: str) -> int:
    text = re.sub(r"<script[\s\S]*?</script>", " ", html)
    text = re.sub(r"<style[\s\S]*?</style>", " ", text)
    text = re.sub(r"<[^>]+>", " ", text)
    return len(text.split())


def strip_tags(html: str) -> str:
    text = re.sub(r"<script[\s\S]*?</script>", " ", html)
    text = re.sub(r"<style[\s\S]*?</style>", " ", text)
    return re.sub(r"<[^>]+>", " ", text)


def is_noindex(html: str) -> bool:
    return bool(re.search(r'<meta[^>]*name=["\'](?:robots|googlebot)["\'][^>]*noindex', html, re.I)
                or re.search(r'<meta[^>]*content=["\'][^"\']*noindex[^"\']*["\'][^>]*name=["\'](?:robots|googlebot)["\']', html, re.I))


def main() -> None:
    report: dict[str, object] = {}

    # 1. essential pages
    essential = []
    for label, rel in ESSENTIAL.items():
        p = ROOT / rel
        exists = p.is_file()
        html = read(p) if exists else ""
        essential.append({
            "label": label, "path": "/" + rel, "exists": exists,
            "words": visible_words(html) if exists else 0,
            "has_title": bool(re.search(r"<title>[^<]{5,}", html)),
            "indexable": exists and not is_noindex(html),
        })
    report["essential"] = essential

    # contact form target
    contact = read(ROOT / "calculator/contact.html")
    report["contact_form"] = {
        "has_form": "<form" in contact,
        "hubspot_portal": bool(re.search(r"246395822|hsforms", contact)),
        "mailto": bool(re.search(r'mailto:[^"\']+', contact)),
        "emails": sorted(set(re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", strip_tags(contact)))) [:5],
    }

    # 2. content rules
    calc_files = sorted((ROOT / "calculators").glob("*.html"))
    thin_indexable = []
    thin_noindex = 0
    ad_on_thin = []
    placeholders = Counter()
    placeholder_pages = []
    banned = []
    for path in calc_files:
        html = read(path)
        words = visible_words(html)
        noindex = is_noindex(html)
        if words < 400:
            if noindex:
                thin_noindex += 1
            else:
                thin_indexable.append((path.name, words))
        if words < 400 and AD_SNIPPET.search(html) and not noindex:
            ad_on_thin.append((path.name, words))
        for pattern, label in PLACEHOLDER_PATTERNS:
            if re.search(pattern, strip_tags(html), re.I):
                placeholders[label] += 1
                if len(placeholder_pages) < 12:
                    placeholder_pages.append(f"{path.name}:{label}")
        m = BANNED_TOPIC.search(re.sub(r"<[^>]+>", " ", html[:6000]))
        if m:
            banned.append((path.name, m.group(0)))

    report["content"] = {
        "calculator_pages": len(calc_files),
        "thin_but_noindex": thin_noindex,
        "thin_but_indexable": thin_indexable[:15],
        "thin_indexable_count": len(thin_indexable),
        "ad_on_thin_indexable": ad_on_thin[:10],
        "placeholders": dict(placeholders),
        "placeholder_pages": placeholder_pages,
        "banned_topics": banned[:10],
    }

    # copyright: images hotlinked from other domains
    offsite = Counter()
    for path in [ROOT / "index.html", ROOT / "calculator/about.html"] + calc_files[:400]:
        html = read(path)
        for src in re.findall(r'<img[^>]+src=["\']([^"\']+)', html):
            if src.startswith("http") and "friendlycalculator.in" not in src:
                offsite[re.sub(r"^(https?://[^/]+).*", r"\1", src)] += 1
    report["offsite_images"] = dict(offsite)

    # 3. site readiness
    nav_pages = [ROOT / "index.html", ROOT / "calculator/site-directory.html", ROOT / "sitemap.html"]
    broken = []
    checked = set()
    for path in nav_pages:
        html = read(path)
        for href in re.findall(r'href=["\']([^"\'#?]*)["\']', html):
            # Only validate repository-root-relative links. Protocol-relative
            # and absolute external URLs are not local filesystem paths.
            if not href.startswith('/') or href.startswith('//'):
                continue
            if href in checked:
                continue
            checked.add(href)
            target = ROOT / href.lstrip("/")
            if href.endswith("/"):
                target = target / "index.html"
            if not target.exists():
                broken.append(href)
    report["navigation"] = {
        "links_checked": len(checked),
        "broken": sorted(broken)[:20],
        "broken_count": len(broken),
    }

    # login walls / gated content: look for password gates on public calculators
    gated = [p.name for p in calc_files[:800] if re.search(r"type=[\"']password[\"']", read(p))]
    report["login_walls"] = gated[:10]

    # 4. ad rules
    ad_pages = 0
    hidden_ad = []
    clickbait = []
    opted_in = 0
    for path in [ROOT / "index.html"] + calc_files:
        html = read(path)
        if re.search(r'data-fc-enable-auto-ads\s*=\s*["\']true["\']', html, re.I):
            opted_in += 1
        if not AD_SNIPPET.search(html):
            continue
        ad_pages += 1
        for m in re.finditer(r"<ins[^>]*class=[\"'][^\"']*adsbygoogle[^\"']*[\"'][^>]*>", html, re.I):
            tag = m.group(0)
            if re.search(r'display\s*:\s*none|visibility\s*:\s*hidden', tag, re.I):
                hidden_ad.append(path.name)
        if len(clickbait) < 10 and re.search(r">\s*(?:click here|tap here)\s*<", strip_tags(html), re.I):
            clickbait.append(path.name)
    report["ads"] = {"pages_with_ad_code": ad_pages, "hidden_ad_tags": hidden_ad[:10],
                     "click_here_labels": clickbait,
                     "pages_opted_in_auto_ads": opted_in}

    # age statement
    privacy = read(ROOT / "calculator/privacy.html")
    report["age"] = {
        "children_statement": bool(re.search(r"under 13|children", privacy, re.I)),
        "adult_gate": bool(re.search(r"18\+|eighteen|age gate", privacy, re.I)),
    }

    out = ROOT / "docs" / "adsense-readiness-audit.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(report, indent=1)[:20000])
    print(json.dumps(report, indent=1)[:6000])


if __name__ == "__main__":
    main()
