#!/usr/bin/env python3
"""Read-only structural audit for Friendly Calculator's static site.

This tool never edits site files. It emits a JSON report and exits non-zero only
for critical repository/sitemap structure errors; route-level observations are
reported as warnings for review rather than silently repaired.
"""
from __future__ import annotations

import argparse
import json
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
