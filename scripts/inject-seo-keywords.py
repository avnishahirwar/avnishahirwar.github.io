#!/usr/bin/env python3
"""Add restrained, route-specific keyword metadata to indexable public HTML.

The keywords are derived from the page's existing title, H1, description and
calculator slug. No page is opened to indexing by this script, and noindex or
refresh-redirect pages are left unchanged. This metadata supports site audits
and discoverability tooling; it is not a substitute for useful page content.
"""
from __future__ import annotations

import html
import re
import sys
from pathlib import Path

STOP = {
    "a", "an", "and", "as", "at", "by", "for", "from", "how", "in", "is",
    "of", "on", "or", "the", "to", "with", "your", "this", "that", "free",
    "online", "friendly", "calculator", "calculators", "india", "worldwide",
}
SPECIAL = {
    "emi": "EMI calculator",
    "gst": "GST calculator",
    "sip": "SIP calculator",
    "ppf": "PPF calculator",
    "bmi": "BMI calculator",
    "hra": "HRA calculator",
    "fd": "FD calculator",
    "rd": "RD calculator",
    "tax": "tax calculator",
    "salary": "salary calculator",
    "mortgage": "mortgage calculator",
    "loan": "loan calculator",
    "interest": "interest calculator",
    "percentage": "percentage calculator",
    "age": "age calculator",
}


def text(value: str) -> str:
    value = re.sub(r"<[^>]+>", " ", value)
    value = html.unescape(value)
    return re.sub(r"\s+", " ", value).strip()


def tag_value(source: str, pattern: str) -> str:
    match = re.search(pattern, source, re.I | re.S)
    return text(match.group(1)) if match else ""


def is_indexable(source: str) -> bool:
    return not (
        re.search(r'<meta\b[^>]*name=["\'](?:robots|googlebot)["\'][^>]*content=["\'][^"\']*noindex', source, re.I)
        or re.search(r'<meta\b[^>]*content=["\'][^"\']*noindex[^"\']*["\'][^>]*name=["\'](?:robots|googlebot)', source, re.I)
        or re.search(r'<meta\b[^>]*http-equiv=["\']refresh["\']', source, re.I)
    )


def keywords_for(path: Path, source: str) -> list[str]:
    title = tag_value(source, r"<title\b[^>]*>(.*?)</title>")
    h1 = tag_value(source, r"<h1\b[^>]*>(.*?)</h1>")
    description = tag_value(source, r'<meta\b[^>]*name=["\']description["\'][^>]*content=["\']([^"\']+)')
    slug = path.stem.replace("-", " ")
    combined = f"{title} {h1} {slug}".lower()
    words = re.findall(r"[a-z0-9]+(?:-[a-z0-9]+)?", combined)
    result: list[str] = []

    def add(value: str) -> None:
        value = re.sub(r"\s+", " ", value.strip(" -|·—–"))
        if not value or len(value) < 3 or len(value) > 70:
            return
        key = value.casefold()
        if key not in {item.casefold() for item in result}:
            result.append(value)

    for key, phrase in SPECIAL.items():
        if re.search(rf"\b{re.escape(key)}\b", combined):
            add(phrase)
    if path.parent.name == "calculators":
        if "emi" in combined and "loan" in combined:
            add("loan EMI calculator")
        else:
            add("online calculator")
    title_core = re.split(r"\s+[|–—-]\s+", title, maxsplit=1)[0]
    add(title_core)
    if h1 and h1.casefold() != title_core.casefold():
        add(h1)
    description_words = [word for word in re.findall(r"[a-z0-9]+", description.lower()) if word not in STOP and len(word) > 2]
    if description_words:
        phrase = " ".join(description_words[:4])
        if not any(existing.casefold() == phrase.casefold() for existing in result):
            add(phrase)
    return result[:8]


def process(root: Path, dry_run: bool) -> tuple[int, int]:
    scanned = changed = 0
    for path in root.rglob("*.html"):
        if any(part in {".git", "node_modules", "tests", "docs", "admin"} for part in path.parts):
            continue
        source = path.read_text(encoding="utf-8", errors="ignore")
        scanned += 1
        if not is_indexable(source) or not re.search(r'<link\b[^>]*rel=["\']canonical', source, re.I):
            continue
        keywords = keywords_for(path, source)
        if len(keywords) < 3:
            continue
        value = html.escape(", ".join(keywords), quote=True)
        replacement = f'<meta name="keywords" content="{value}">'
        if re.search(r'<meta\b[^>]*name=["\']keywords["\']', source, re.I):
            updated = re.sub(r'<meta\b[^>]*name=["\']keywords["\'][^>]*>', replacement, source, count=1, flags=re.I)
        else:
            updated = re.sub(r'(</title\s*>)', r'\1\n' + replacement, source, count=1, flags=re.I)
        if updated != source:
            changed += 1
            if not dry_run:
                path.write_text(updated, encoding="utf-8")
    print(f"scanned={scanned} keyword_metadata_changed={changed} dry_run={dry_run}")
    return scanned, changed


if __name__ == "__main__":
    root = Path(sys.argv[1]) if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else Path(".")
    process(root.resolve(), "--dry-run" in sys.argv)
