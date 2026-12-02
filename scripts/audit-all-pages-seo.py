#!/usr/bin/env python3
"""Read-only SEO inventory audit for every public HTML page and sitemap URL."""
from __future__ import annotations

import collections
import datetime as dt
import html
import json
import os
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://friendlycalculator.in"
SKIP_DIRS = {
    ".git", ".github", "tests", "avnish-ai", "admin", "artifacts",
    "node_modules", "supabase", "scripts", "seo", "schema",
}
SKIP_FILES = {
    "google09d3278d6d57b1a4.html", "seo-meta-tags.html", "404.html", "offline.html"
}

TAG_RE = re.compile(r"<([a-z][a-z0-9:-]*)\b([^>]*)>", re.I | re.S)
ATTR_RE = re.compile(r"""([:\w-]+)\s*=\s*(["'])(.*?)\2""", re.I | re.S)
META_RE = re.compile(r"<meta\b[^>]*>", re.I | re.S)
LINK_RE = re.compile(r"<link\b[^>]*>", re.I | re.S)
SCRIPT_JSONLD_RE = re.compile(
    r"<script\b(?=[^>]*\btype\s*=\s*['\"]application/ld\+json['\"])[^>]*>(.*?)</script>",
    re.I | re.S,
)


def tag_attrs(tag: str) -> dict[str, str]:
    return {m.group(1).lower(): html.unescape(m.group(3)).strip() for m in ATTR_RE.finditer(tag)}


def head_of(document: str) -> str:
    match = re.search(r"<head\b[^>]*>(.*?)</head>", document, re.I | re.S)
    return match.group(1) if match else ""


def meta_values(head: str, name: str, attribute: str = "name") -> list[str]:
    values = []
    for tag in META_RE.findall(head):
        attrs = tag_attrs(tag)
        if attrs.get(attribute, "").strip().lower() == name.lower():
            values.append(attrs.get("content", ""))
    return values


def is_noindex(head: str) -> bool:
    for tag in META_RE.findall(head):
        attrs = tag_attrs(tag)
        name = attrs.get("name", "").lower()
        content = attrs.get("content", "")
        tokens = {t.strip().lower() for t in re.split(r"[,\s]+", content) if t.strip()}
        if name in {"robots", "googlebot"} and ({"noindex", "none"} & tokens):
            return True
    return False


def canonical_values(head: str) -> list[str]:
    values = []
    for tag in LINK_RE.findall(head):
        attrs = tag_attrs(tag)
        rels = {x.lower() for x in attrs.get("rel", "").split()}
        if "canonical" in rels and attrs.get("href"):
            values.append(attrs["href"])
    return values


def hreflang_values(head: str) -> list[tuple[str, str]]:
    values = []
    for tag in LINK_RE.findall(head):
        attrs = tag_attrs(tag)
        rels = {x.lower() for x in attrs.get("rel", "").split()}
        if "alternate" in rels and attrs.get("hreflang") and attrs.get("href"):
            values.append((attrs["hreflang"].lower(), attrs["href"]))
    return values


def jsonld_types(document: str) -> list[str]:
    found: set[str] = set()

    def visit(value):
        if isinstance(value, dict):
            kind = value.get("@type")
            if isinstance(kind, str):
                found.add(kind)
            elif isinstance(kind, list):
                found.update(str(x) for x in kind)
            for child in value.values():
                visit(child)
        elif isinstance(value, list):
            for child in value:
                visit(child)

    for block in SCRIPT_JSONLD_RE.findall(document):
        try:
            visit(json.loads(block))
        except (json.JSONDecodeError, TypeError):
            found.add("INVALID_JSONLD")
    return sorted(found)


def local_file_for_url(url: str) -> Path | None:
    parsed = urlparse(url)
    if parsed.scheme not in {"http", "https"} or parsed.netloc.lower() not in {
        "friendlycalculator.in", "www.friendlycalculator.in"
    }:
        return None
    relative = unquote(parsed.path).lstrip("/")
    if not relative:
        relative = "index.html"
    elif relative.endswith("/"):
        relative += "index.html"
    candidate = (ROOT / relative).resolve()
    try:
        candidate.relative_to(ROOT)
    except ValueError:
        return None
    if candidate.is_dir():
        candidate = candidate / "index.html"
    return candidate if candidate.is_file() else None


def iter_public_html() -> list[Path]:
    found = []
    for directory, dirs, filenames in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS and not d.startswith(".")]
        for filename in filenames:
            if not filename.lower().endswith(".html") or filename in SKIP_FILES:
                continue
            found.append(Path(directory) / filename)
    return sorted(found)


def sitemap_urls() -> tuple[list[str], list[str]]:
    queue = [ROOT / "sitemap.xml"]
    visited: set[Path] = set()
    pages: list[str] = []
    errors: list[str] = []
    while queue:
        sitemap_file = queue.pop(0).resolve()
        if sitemap_file in visited:
            continue
        visited.add(sitemap_file)
        if not sitemap_file.is_file():
            errors.append("Missing sitemap file: " + str(sitemap_file.relative_to(ROOT)))
            continue
        try:
            tree = ET.parse(sitemap_file)
        except ET.ParseError as exc:
            errors.append(f"Invalid XML in {sitemap_file.relative_to(ROOT)}: {exc}")
            continue
        root = tree.getroot()
        local_name = root.tag.rsplit("}", 1)[-1].lower()
        if local_name == "sitemapindex":
            for node in root.iter():
                if node.tag.rsplit("}", 1)[-1].lower() == "loc" and node.text:
                    child = local_file_for_url(node.text.strip())
                    if child and child.suffix.lower() == ".xml":
                        queue.append(child)
                    else:
                        errors.append("Unresolved sitemap index entry: " + node.text.strip())
        else:
            for node in root:
                if node.tag.rsplit("}", 1)[-1].lower() != "url":
                    continue
                for child in node:
                    if child.tag.rsplit("}", 1)[-1].lower() == "loc" and child.text:
                        pages.append(child.text.strip())
                        break
    return pages, errors


def record(issues: dict[str, list[str]], key: str, value: str, limit: int = 300):
    bucket = issues.setdefault(key, [])
    if len(bucket) < limit:
        bucket.append(value)


def main():
    files = iter_public_html()
    file_records: dict[Path, dict] = {}
    canonical_to_file: dict[str, Path] = {}
    canonical_owner: dict[str, list[str]] = collections.defaultdict(list)
    title_owner: dict[str, list[str]] = collections.defaultdict(list)
    desc_owner: dict[str, list[str]] = collections.defaultdict(list)
    issues: dict[str, list[str]] = {}

    for path in files:
        try:
            document = path.read_text(encoding="utf-8", errors="replace")
        except OSError as exc:
            record(issues, "unreadable_html", f"{path.relative_to(ROOT)}: {exc}")
            continue
        head = head_of(document)
        relative = path.relative_to(ROOT).as_posix()
        title_match = re.search(r"<title\b[^>]*>(.*?)</title>", head, re.I | re.S)
        title = re.sub(r"\s+", " ", html.unescape(title_match.group(1))).strip() if title_match else ""
        descriptions = meta_values(head, "description")
        description = descriptions[0].strip() if descriptions else ""
        canonicals = canonical_values(head)
        canonical = canonicals[0] if canonicals else ""
        noindex = is_noindex(head)
        h1_count = len(re.findall(r"<h1\b", document, re.I))
        words_text = re.sub(r"<(script|style|template)\b[^>]*>.*?</\1>", " ", document, flags=re.I | re.S)
        words_text = re.sub(r"<[^>]+>", " ", words_text)
        word_count = len(re.findall(r"\b[\w'-]+\b", html.unescape(words_text), re.UNICODE))
        schemas = jsonld_types(document)
        if relative == "index.html":
            default_url = ORIGIN + "/"
        elif relative.endswith("/index.html"):
            default_url = ORIGIN + "/" + relative[:-len("index.html")]
        else:
            default_url = ORIGIN + "/" + relative
        canonical_to_file[canonical or default_url] = path
        canonical_owner[canonical or default_url].append(relative)
        if not noindex and title:
            title_owner[title.casefold()].append(relative)
        if not noindex and description:
            desc_owner[description.casefold()].append(relative)

        file_records[path] = {
            "path": relative,
            "default_url": default_url,
            "canonical": canonical,
            "title": title,
            "description": description,
            "title_length": len(title),
            "description_length": len(description),
            "noindex": noindex,
            "h1_count": h1_count,
            "word_count": word_count,
            "jsonld_types": schemas,
            "og_title": bool(meta_values(head, "og:title", "property")),
            "og_description": bool(meta_values(head, "og:description", "property")),
            "og_image": bool(meta_values(head, "og:image", "property")),
            "twitter_card": bool(meta_values(head, "twitter:card")),
            "hreflang": hreflang_values(head),
        }

        label = relative
        if not title:
            record(issues, "missing_title", label)
        elif len(title) < 30 or len(title) > 60:
            record(issues, "title_length_outside_30_60", f"{label} ({len(title)}): {title[:100]}")
        if len(descriptions) == 0:
            record(issues, "missing_meta_description", label)
        elif len(descriptions) > 1:
            record(issues, "multiple_meta_descriptions", f"{label} ({len(descriptions)})")
        elif len(description) < 70 or len(description) > 160:
            record(issues, "description_length_outside_70_160", f"{label} ({len(description)}): {description[:120]}")
        if not canonical:
            record(issues, "missing_canonical", label)
        elif len(canonicals) > 1:
            record(issues, "multiple_canonicals", f"{label} ({len(canonicals)})")
        elif canonical != default_url:
            record(issues, "non_self_canonical", f"{label} -> {canonical}")
        if h1_count != 1:
            record(issues, "h1_count_not_one", f"{label} ({h1_count})")
        if word_count < 100 and not noindex:
            record(issues, "short_visible_text_under_100_words", f"{label} ({word_count} words)")
        if not schemas:
            record(issues, "missing_jsonld", label)
        if schemas == ["INVALID_JSONLD"]:
            record(issues, "invalid_jsonld", label)
        if not file_records[path]["og_title"] or not file_records[path]["og_description"] or not file_records[path]["og_image"]:
            record(issues, "incomplete_open_graph", label)
        if not file_records[path]["twitter_card"]:
            record(issues, "missing_twitter_card", label)
        if not re.search(r"<html\b[^>]*\blang\s*=", head, re.I):
            record(issues, "missing_html_lang", label)

    sitemap, sitemap_errors = sitemap_urls()
    sitemap_set = set(sitemap)
    noindex_in_sitemap = []
    sitemap_missing_files = []
    sitemap_missing_canonical = []
    unlisted_indexable = []
    href_issues = []

    for url in sitemap:
        path = local_file_for_url(url)
        if not path:
            sitemap_missing_files.append(url)
            continue
        rec = file_records.get(path)
        if rec is None:
            sitemap_missing_files.append(url)
            continue
        if rec["noindex"]:
            noindex_in_sitemap.append(url)
        if not rec["canonical"]:
            sitemap_missing_canonical.append(url)

    for path, rec in file_records.items():
        canonical = rec["canonical"] or rec["default_url"]
        if not rec["noindex"] and canonical not in sitemap_set:
            unlisted_indexable.append(rec["path"])
        if rec["noindex"] and rec["hreflang"]:
            record(issues, "noindex_pages_with_hreflang", rec["path"])
        for lang, target_url in rec["hreflang"]:
            target_path = local_file_for_url(target_url)
            if target_path is None:
                href_issues.append(f"{rec['path']} [{lang}] -> unresolved/off-domain {target_url}")
                continue
            target_rec = file_records.get(target_path)
            if target_rec is None:
                href_issues.append(f"{rec['path']} [{lang}] -> missing HTML record {target_url}")
            elif target_rec["noindex"]:
                href_issues.append(f"{rec['path']} [{lang}] -> noindex target {target_url}")

    duplicate_titles = {k: v for k, v in title_owner.items() if len(v) > 1}
    duplicate_descriptions = {k: v for k, v in desc_owner.items() if len(v) > 1}
    duplicate_canonicals = {k: v for k, v in canonical_owner.items() if len(v) > 1}

    summary = {
        "generated_at_utc": dt.datetime.now(dt.timezone.utc).isoformat(),
        "public_html_files_scanned": len(file_records),
        "sitemap_urls": len(sitemap),
        "unique_sitemap_urls": len(set(sitemap)),
        "sitemap_xml_errors": len(sitemap_errors),
        "sitemap_targets_missing_local_file": len(sitemap_missing_files),
        "noindex_urls_in_sitemap": len(noindex_in_sitemap),
        "indexable_html_not_in_sitemap": len(unlisted_indexable),
        "duplicate_indexable_titles": len(duplicate_titles),
        "duplicate_indexable_meta_descriptions": len(duplicate_descriptions),
        "duplicate_canonical_targets": len(duplicate_canonicals),
        "issue_counts": {key: len(value) for key, value in sorted(issues.items())},
    }
    report = {
        "summary": summary,
        "sitemap_errors": sitemap_errors[:300],
        "sitemap_targets_missing_local_file": sitemap_missing_files[:300],
        "noindex_urls_in_sitemap": noindex_in_sitemap[:300],
        "indexable_html_not_in_sitemap": unlisted_indexable[:300],
        "duplicate_indexable_titles": duplicate_titles,
        "duplicate_indexable_meta_descriptions": duplicate_descriptions,
        "duplicate_canonical_targets": duplicate_canonicals,
        "issues": issues,
        "pages": list(file_records.values()),
    }

    out_dir = ROOT / "artifacts"
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "all-pages-seo-audit.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    lines = [
        "# Friendly Calculator — All-page SEO audit",
        "",
        f"Generated: {summary['generated_at_utc']}",
        "",
        "| Measure | Count |",
        "|---|---:|",
    ]
    for key, value in summary.items():
        if key in {"generated_at_utc", "issue_counts"}:
            continue
        lines.append(f"| {key.replace('_', ' ')} | {value} |")
    lines.extend(["", "## Issue counts", "", "| Issue | Count |", "|---|---:|"])
    for key, value in summary["issue_counts"].items():
        lines.append(f"| {key.replace('_', ' ')} | {value} |")
    lines.extend([
        "",
        "This is a repository/source audit. HTTP response codes, live redirects, Google indexing state and field Core Web Vitals require separate live/Google evidence.",
        "Title and description character ranges are editorial QA indicators, not search-engine guarantees.",
    ])
    (out_dir / "all-pages-seo-audit.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    print(json.dumps(summary, ensure_ascii=False))
    if sitemap_errors or sitemap_missing_files or noindex_in_sitemap or href_issues:
        print(json.dumps({
            "sitemap_errors": sitemap_errors[:30],
            "sitemap_targets_missing_local_file": sitemap_missing_files[:30],
            "noindex_urls_in_sitemap": noindex_in_sitemap[:30],
            "hreflang_target_issues": href_issues[:30],
        }, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
