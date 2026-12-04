#!/usr/bin/env python3
"""Read-only structural audit for Friendly Calculator's static site.

This tool never edits site files. It emits a JSON report and exits non-zero only
for critical repository/sitemap structure errors; route-level observations are
reported as warnings for review rather than silently repaired.
"""
from __future__ import annotations

import argparse
import json
import re
from collections import Counter
from pathlib import Path
from urllib.parse import unquote, urlparse
import xml.etree.ElementTree as ET


REQUIRED_PATHS = (
    "index.html",
    "robots.txt",
    "sitemap.xml",
    "sitemap-index.xml",
    "assets/site-shell.js",
    "assets/site-shell.css",
)
EXPECTED_HOST = "friendlycalculator.in"
EXCLUDED_PREFIXES = ("admin/", "tests/")


def _local_name(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def _add(findings: list[dict], severity: str, code: str, message: str,
         source: str | None = None) -> None:
    item = {"severity": severity, "code": code, "message": message}
    if source:
        item["source"] = source
    findings.append(item)


def _resolve_local_html(root: Path, url: str) -> Path | None:
    parsed = urlparse(url)
    if parsed.hostname not in {EXPECTED_HOST, "www." + EXPECTED_HOST}:
        return None
    path = unquote(parsed.path or "/").lstrip("/")
    if not path:
        path = "index.html"
    elif path.endswith("/"):
        path += "index.html"
    elif not Path(path).suffix:
        path += "/index.html"
    candidate = (root / path).resolve()
    try:
        candidate.relative_to(root.resolve())
    except ValueError:
        return None
    return candidate if candidate.suffix.lower() == ".html" else None



def _attribute(tag: str, name: str) -> str:
    match = re.search(r"\b" + re.escape(name) + r"\s*=\s*(['\"])(.*?)\1", tag, re.I | re.S)
    return match.group(2).strip() if match else ""


def _normalize_public_url(url: str) -> str:
    parsed = urlparse(url.strip())
    host = (parsed.hostname or "").lower()
    if host == "www." + EXPECTED_HOST:
        host = EXPECTED_HOST
    if host != EXPECTED_HOST:
        return ""
    path = unquote(parsed.path or "/")
    if path.endswith("/index.html"):
        path = path[:-len("index.html")]
    return "https://" + EXPECTED_HOST + path


def _scan_html_inventory(root: Path, sitemap_urls: set[str]) -> dict:
    """Inventory local HTML metadata. This is source-file QA, not live crawl/index data."""
    ignored_dirs = {".git", "node_modules", ".venv", "venv", "__pycache__"}
    html_files = [
        path for path in root.rglob("*.html")
        if path.is_file() and not any(part in ignored_dirs for part in path.relative_to(root).parts)
    ]
    public_files = 0
    excluded_files = 0
    metrics = Counter()
    title_counts: Counter[str] = Counter()
    canonical_counts: Counter[str] = Counter()
    sitemap_norm = {_normalize_public_url(url) for url in sitemap_urls}
    sitemap_norm.discard("")

    for path in html_files:
        relative = path.relative_to(root).as_posix()
        html = path.read_text(encoding="utf-8", errors="replace")
        meta_tags = re.findall(r"<meta\b[^>]*>", html, re.I)
        link_tags = re.findall(r"<link\b[^>]*>", html, re.I)

        robots_values = [
            _attribute(tag, "content")
            for tag in meta_tags
            if _attribute(tag, "name").lower() == "robots"
        ]
        noindex = any("noindex" in value.lower().split(",") for value in robots_values)
        path_excluded = any(relative.startswith(prefix) for prefix in EXCLUDED_PREFIXES)
        if noindex or path_excluded:
            excluded_files += 1
            continue

        public_files += 1
        title_match = re.search(r"<title\b[^>]*>([\s\S]*?)</title>", html, re.I)
        title = re.sub(r"\s+", " ", title_match.group(1)).strip() if title_match else ""
        description = next((
            _attribute(tag, "content")
            for tag in meta_tags
            if _attribute(tag, "name").lower() == "description"
        ), "")
        canonical = next((
            _attribute(tag, "href")
            for tag in link_tags
            if "canonical" in _attribute(tag, "rel").lower().split()
        ), "")
        h1_count = len(re.findall(r"<h1\b", html, re.I))
        jsonld_count = len(re.findall(
            r"<script\b[^>]*type\s*=\s*(['\"])application/ld\+json\1", html, re.I
        ))
        hreflang_count = sum(
            1 for tag in link_tags
            if "alternate" in _attribute(tag, "rel").lower().split()
            and bool(_attribute(tag, "hreflang"))
        )

        if title:
            metrics["pages_with_title"] += 1
            title_counts[title.casefold()] += 1
        else:
            metrics["pages_missing_title"] += 1
        if description:
            metrics["pages_with_description"] += 1
        else:
            metrics["pages_missing_description"] += 1
        if canonical:
            metrics["pages_with_canonical"] += 1
            normalized = _normalize_public_url(canonical)
            if normalized:
                canonical_counts[normalized] += 1
                if normalized in sitemap_norm:
                    metrics["indexable_pages_in_sitemap"] += 1
                else:
                    metrics["indexable_pages_missing_from_sitemap"] += 1
            else:
                metrics["canonical_host_or_url_mismatch"] += 1
        else:
            metrics["pages_missing_canonical"] += 1
        if h1_count:
            metrics["pages_with_h1"] += 1
        else:
            metrics["pages_missing_h1"] += 1
        if jsonld_count:
            metrics["pages_with_jsonld"] += 1
        if hreflang_count:
            metrics["pages_with_hreflang"] += 1
            metrics["hreflang_alternates"] += hreflang_count

    duplicate_title_groups = sum(1 for count in title_counts.values() if count > 1)
    duplicate_canonical_groups = sum(1 for count in canonical_counts.values() if count > 1)
    return {
        "html_files_scanned": len(html_files),
        "html_files_without_noindex_directive": public_files,
        "html_files_noindex_or_excluded": excluded_files,
        "pages_with_title": metrics["pages_with_title"],
        "pages_missing_title": metrics["pages_missing_title"],
        "pages_with_description": metrics["pages_with_description"],
        "pages_missing_description": metrics["pages_missing_description"],
        "pages_with_canonical": metrics["pages_with_canonical"],
        "pages_missing_canonical": metrics["pages_missing_canonical"],
        "canonical_host_or_url_mismatch": metrics["canonical_host_or_url_mismatch"],
        "pages_with_h1": metrics["pages_with_h1"],
        "pages_missing_h1": metrics["pages_missing_h1"],
        "pages_with_jsonld": metrics["pages_with_jsonld"],
        "pages_with_hreflang": metrics["pages_with_hreflang"],
        "hreflang_alternates": metrics["hreflang_alternates"],
        "candidate_pages_in_sitemap": metrics["indexable_pages_in_sitemap"],
        "candidate_pages_missing_from_sitemap": metrics["indexable_pages_missing_from_sitemap"],
        "duplicate_title_groups": duplicate_title_groups,
        "duplicate_canonical_groups": duplicate_canonical_groups,
    }

def run_audit(root: str | Path) -> dict:
    """Inspect required shell files and sitemap XML without modifying the site."""
    root = Path(root).resolve()
    findings: list[dict] = []
    for relative in REQUIRED_PATHS:
        if not (root / relative).is_file():
            _add(findings, "error", "required_file_missing",
                 f"Required site file is missing: {relative}", relative)

    sitemap_files = sorted(root.glob("sitemap*.xml"))
    if not sitemap_files:
        _add(findings, "error", "sitemap_files_missing",
             "No sitemap*.xml files were found at the repository root.")

    parsed_files = 0
    url_count = 0
    missing_local_pages: list[tuple[str, str]] = []
    duplicate_urls: list[tuple[str, str]] = []
    sitemap_urls: set[str] = set()

    # Follow sitemap indexes recursively. Root-level globbing alone can miss
    # nested locale sitemap files referenced only by an index.
    sitemap_queue = list(sitemap_files)
    visited_sitemaps: set[Path] = set()

    while sitemap_queue:
        sitemap_path = sitemap_queue.pop(0).resolve()
        if sitemap_path in visited_sitemaps:
            continue
        visited_sitemaps.add(sitemap_path)

        try:
            sitemap_path.relative_to(root)
        except ValueError:
            _add(findings, "warning", "sitemap_path_outside_root",
                 f"Referenced sitemap resolves outside the repository: {sitemap_path}")
            continue

        if not sitemap_path.is_file():
            _add(findings, "warning", "sitemap_child_file_missing",
                 f"Referenced sitemap file does not exist: {sitemap_path}")
            continue

        try:
            tree = ET.parse(sitemap_path)
        except (ET.ParseError, OSError) as exc:
            _add(findings, "error", "sitemap_xml_invalid",
                 f"Could not parse sitemap XML: {exc}", str(sitemap_path.relative_to(root)))
            continue

        parsed_files += 1
        root_element = tree.getroot()
        root_tag = _local_name(root_element.tag)

        if root_tag == "sitemapindex":
            for element in root_element:
                if _local_name(element.tag) != "sitemap":
                    continue
                loc = next((child.text.strip() for child in element
                            if _local_name(child.tag) == "loc" and child.text), None)
                if not loc:
                    _add(findings, "warning", "sitemap_child_location_missing",
                         "Sitemap index entry has no loc URL.",
                         str(sitemap_path.relative_to(root)))
                    continue

                parsed = urlparse(loc)
                if parsed.scheme not in {"http", "https"} or not parsed.netloc:
                    _add(findings, "warning", "sitemap_child_url_not_absolute",
                         f"Child sitemap location is not an absolute HTTP(S) URL: {loc}",
                         str(sitemap_path.relative_to(root)))
                    continue
                if parsed.hostname not in {EXPECTED_HOST, "www." + EXPECTED_HOST}:
                    _add(findings, "warning", "sitemap_child_host_mismatch",
                         f"Child sitemap uses an unexpected host: {loc}",
                         str(sitemap_path.relative_to(root)))
                    continue

                relative_path = unquote(parsed.path or "").lstrip("/")
                if not relative_path:
                    _add(findings, "warning", "sitemap_child_path_missing",
                         f"Child sitemap URL has no repository path: {loc}",
                         str(sitemap_path.relative_to(root)))
                    continue
                child_path = (root / relative_path).resolve()
                try:
                    child_path.relative_to(root)
                except ValueError:
                    _add(findings, "warning", "sitemap_path_outside_root",
                         f"Referenced sitemap escapes the repository: {loc}",
                         str(sitemap_path.relative_to(root)))
                    continue
                sitemap_queue.append(child_path)
            continue

        if root_tag != "urlset":
            _add(findings, "warning", "sitemap_root_unsupported",
                 f"Unsupported sitemap root element: {root_tag}",
                 str(sitemap_path.relative_to(root)))
            continue

        urls = []
        for element in root_element:
            if _local_name(element.tag) != "url":
                continue
            loc = next((child.text.strip() for child in element
                        if _local_name(child.tag) == "loc" and child.text), None)
            if loc:
                urls.append(loc)
        url_count += len(urls)
        sitemap_urls.update(urls)

        counts = Counter(urls)
        for url, count in counts.items():
            if count > 1:
                duplicate_urls.append((str(sitemap_path.relative_to(root)), url))
                _add(findings, "warning", "duplicate_sitemap_url",
                     f"URL appears {count} times in one sitemap: {url}",
                     str(sitemap_path.relative_to(root)))

        for url in urls:
            parsed = urlparse(url)
            if parsed.scheme not in {"http", "https"} or not parsed.netloc:
                _add(findings, "warning", "sitemap_url_not_absolute",
                     f"Sitemap location is not an absolute HTTP(S) URL: {url}",
                     str(sitemap_path.relative_to(root)))
                continue
            if parsed.hostname not in {EXPECTED_HOST, "www." + EXPECTED_HOST}:
                _add(findings, "warning", "sitemap_host_mismatch",
                     f"Sitemap URL uses an unexpected host: {url}",
                     str(sitemap_path.relative_to(root)))
                continue
            local_page = _resolve_local_html(root, url)
            if local_page is not None and not local_page.is_file():
                missing_local_pages.append((str(sitemap_path.relative_to(root)), url))
                _add(findings, "warning", "sitemap_page_file_missing",
                     f"HTML URL has no matching repository file: {url}",
                     str(sitemap_path.relative_to(root)))

    html_inventory = _scan_html_inventory(root, sitemap_urls)
    for metric in (
        "pages_missing_title",
        "pages_missing_description",
        "pages_missing_canonical",
        "pages_missing_h1",
        "canonical_host_or_url_mismatch",
        "indexable_pages_missing_from_sitemap",
        "duplicate_title_groups",
        "duplicate_canonical_groups",
    ):
        count = html_inventory.get(metric, 0)
        if count:
            _add(findings, "warning", "html_" + metric,
                 f"HTML metadata inventory found {count} page/group issue(s): {metric}.")
    errors = sum(item["severity"] == "error" for item in findings)
    warnings = sum(item["severity"] == "warning" for item in findings)
    return {
        "audit": "friendly-calculator-python-static-site-audit",
        "version": 1,
        "root": str(root),
        "summary": {
            "sitemap_files_found": len(sitemap_files),
            "sitemap_files_parsed": parsed_files,
            "sitemap_files_discovered": len(visited_sitemaps),
            "page_urls_scanned": url_count,
            "duplicate_urls_within_sitemap": len(duplicate_urls),
            "missing_local_html_routes": len(missing_local_pages),
            "html_inventory": html_inventory,
            "errors": errors,
            "warnings": warnings,
        },
        "findings": findings,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", default=".", help="Repository root (default: current directory)")
    parser.add_argument("--report", help="Optional path for a JSON report")
    args = parser.parse_args()

    result = run_audit(args.root)
    rendered = json.dumps(result, indent=2, ensure_ascii=False)
    print(rendered)
    if args.report:
        report_path = Path(args.report)
        report_path.parent.mkdir(parents=True, exist_ok=True)
        report_path.write_text(rendered + "\n", encoding="utf-8")
    return 1 if result["summary"]["errors"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
