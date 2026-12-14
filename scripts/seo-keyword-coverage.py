#!/usr/bin/env python3
"""Map the 1,000-keyword workbook onto the pages the site already publishes.

The workbook lists roughly nine phrasings of each base topic (bare, "online",
"free", "with formula", "how to use", "example with calculation", ...). Those are
query variants for one page, not nine pages: the workbook's own Read Me says to
map related queries to one useful canonical page. This script groups the variants
back into base topics and reports which topics already have a page and which are
genuine gaps.

Usage:
  python3 scripts/seo-keyword-coverage.py <workbook.xlsx> [--out docs/seo]
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Phrases that turn a base topic into a long-tail query variant.
VARIANT_PATTERNS = [
    r"^how to calculate using (.+)$",
    r"^how to use (.+)$",
    r"^how to calculate (.+)$",
    r"^what is (.+)$",
    r"^best (.+?)(?: online| in india)?$",
    r"^(.+?) example with calculation$",
    r"^(.+?) with formula$",
    r"^(.+?) formula$",
    r"^(.+?) online$",
    r"^free (.+)$",
    r"^(.+?) india online$",
    r"^(.+?) india$",
    r"^(.+?) calculator online$",
    r"^(.+?) in india$",
    r"^(.+?) step by step$",
    r"^(.+?) with results$",
    r"^(.+?) with example$",
    r"^(.+?) with examples$",
    r"^(.+?) explained$",
    r"^(.+?) guide$",
    r"^(.+?) tool$",
    r"^(.+?) bangalore$",
    r"^(.+?) for india$",
]

STOP = {"calculator", "calc", "online", "free", "india", "the", "a", "an",
        "in", "of", "for", "and", "with", "how", "to", "use", "best"}


def normalise(text: str) -> str:
    return re.sub(r"\s+", " ", text.strip().lower())


def base_topic(keyword: str) -> str:
    current = normalise(keyword)
    for _ in range(3):
        changed = False
        for pattern in VARIANT_PATTERNS:
            match = re.match(pattern, current)
            if match:
                candidate = normalise(match.group(1))
                if candidate and candidate != current:
                    current, changed = candidate, True
                    break
        if not changed:
            break
    return current


SYNONYMS = {
    "conversion": "convert", "converter": "convert", "converting": "convert",
    "valuation": "value", "valuer": "value", "valued": "value",
    "calculation": "calculate", "calculator": "calculate", "calculated": "calculate",
    "estimate": "calculate", "estimation": "calculate",
}


def stem(word: str) -> str:
    word = SYNONYMS.get(word, word)
    if len(word) > 3 and word.endswith("s") and not word.endswith("ss"):
        word = word[:-1]
    return word


def tokens(text: str) -> set[str]:
    return {stem(t) for t in re.findall(r"[a-z0-9]+", text.lower())
            if t not in STOP and len(t) > 1}


def page_index() -> list[dict]:
    pages = []
    for folder in ("calculators", "calculator", "blog"):
        for path in (ROOT / folder).glob("*.html"):
            html = path.read_text(encoding="utf-8", errors="ignore")[:8000]
            title = re.search(r"<title[^>]*>(.*?)</title>", html, re.S | re.I)
            h1 = re.search(r"<h1[^>]*>(.*?)</h1>", html, re.S | re.I)
            pages.append({
                "path": str(path.relative_to(ROOT)),
                "slug": path.stem.replace("-", " "),
                "title": re.sub(r"\s+", " ", title.group(1)).strip() if title else "",
                "h1": re.sub(r"<[^>]+>", " ", h1.group(1)).strip() if h1 else "",
            })
    return pages


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    try:
        import openpyxl
    except ImportError:
        print("openpyxl is required: pip install openpyxl")
        return 2

    workbook_path = Path(sys.argv[1])
    out_dir = ROOT / (sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else "docs/seo")
    out_dir.mkdir(parents=True, exist_ok=True)

    wb = openpyxl.load_workbook(workbook_path, read_only=True, data_only=True)
    rows = []
    for ws in wb.worksheets:
        header = None
        for row in ws.iter_rows(values_only=True):
            if header is None:
                if row and row[0] == "Keyword":
                    header = list(row)
                continue
            if not row or not row[0]:
                continue
            record = dict(zip(header, row))
            record["_sheet"] = ws.title
            rows.append(record)

    seen_keywords: set[str] = set()
    unique_rows = []
    for record in rows:
        key = normalise(str(record["Keyword"]))
        if key in seen_keywords:
            continue
        seen_keywords.add(key)
        unique_rows.append(record)
    rows = unique_rows

    topics: dict[str, dict] = {}
    for record in rows:
        keyword = normalise(str(record["Keyword"]))
        topic = base_topic(keyword)
        entry = topics.setdefault(topic, {"topic": topic, "cluster": record.get("Topic Cluster"),
                                         "variants": [], "priority": record.get("Priority")})
        entry["variants"].append(str(record["Keyword"]))
        if record.get("Priority") == "High":
            entry["priority"] = "High"

    pages = page_index()
    covered, gaps = [], []
    for topic, entry in topics.items():
        want = tokens(topic)
        best, best_score = None, 0.0
        for page in pages:
            have = tokens(page["slug"] + " " + page["title"] + " " + page["h1"])
            if not want or not have:
                continue
            overlap = len(want & have) / len(want)
            if overlap > best_score:
                best, best_score = page, overlap
        entry["variants_count"] = len(entry["variants"])
        if best and best_score >= 0.75:
            entry["page"] = best["path"]
            entry["score"] = round(best_score, 2)
            covered.append(entry)
        else:
            entry["nearest_page"] = best["path"] if best else None
            entry["score"] = round(best_score, 2)
            gaps.append(entry)

    covered.sort(key=lambda e: (-e["variants_count"], e["topic"]))
    gaps.sort(key=lambda e: (-e["variants_count"], e["topic"]))

    report = {
        "keywords_in_workbook": len(rows),
        "distinct_base_topics": len(topics),
        "topics_with_page": len(covered),
        "topics_missing_page": len(gaps),
        "sheets": {ws.title: ws.max_row - 1 for ws in wb.worksheets},
        "covered": covered,
        "gaps": gaps,
    }
    (out_dir / "keyword-coverage.json").write_text(
        json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")

    lines = [
        "# Keyword coverage",
        "",
        f"- Keywords in workbook: **{len(rows)}**",
        f"- Distinct base topics: **{len(topics)}**",
        f"- Topics that already have a page: **{len(covered)}**",
        f"- Topics with no matching page: **{len(gaps)}**",
        "",
        "## Missing topics (highest variant count first)",
        "",
        "| Topic | Cluster | Variants | Nearest page | Match |",
        "| --- | --- | --- | --- | --- |",
    ]
    for entry in gaps:
        lines.append(f"| {entry['topic']} | {entry['cluster']} | {entry['variants_count']} | "
                     f"{entry.get('nearest_page') or '-'} | {entry['score']} |")
    lines += ["", "## Topics already covered", "",
              "| Topic | Page | Variants | Match |", "| --- | --- | --- | --- |"]
    for entry in covered:
        lines.append(f"| {entry['topic']} | {entry['page']} | {entry['variants_count']} | {entry['score']} |")
    (out_dir / "keyword-coverage.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    print(f"keywords={len(rows)} topics={len(topics)} covered={len(covered)} gaps={len(gaps)}")
    print("sheets:", report["sheets"])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
