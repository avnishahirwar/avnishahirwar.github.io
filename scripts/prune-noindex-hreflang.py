#!/usr/bin/env python3
"""Remove hreflang tags from noindex pages and tags targeting noindex pages.

Default mode is a dry run. Pass --write to update HTML files. This script never
changes robots directives, canonicals, page content, routes, or calculator logic.
"""
from __future__ import annotations

import argparse
import json
import os
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit

ORIGIN_HOST = "friendlycalculator.in"
SKIP_DIRS = {
    ".git", ".github", "node_modules", "tests", "artifacts", "docs",
    "vendor", "_site", "admin", "avnish-ai",
}
HTML_FILE = re.compile(r"\.html$", re.IGNORECASE)
META_TAG = re.compile(r"<meta\b[^>]*>", re.IGNORECASE)
LINK_TAG = re.compile(r"<link\b[^>]*>", re.IGNORECASE)
ATTRIBUTE = re.compile(r"""([^\s=/>]+)\s*=\s*(["'])(.*?)\2""", re.DOTALL)


def attributes(tag: str) -> dict[str, str]:
    return {match.group(1).lower(): match.group(3) for match in ATTRIBUTE.finditer(tag)}


def has_noindex(html: str) -> bool:
    for match in META_TAG.finditer(html):
        attrs = attributes(match.group(0))
        directive = attrs.get("name", "").strip().lower()
        content = attrs.get("content", "")
        if directive in {"robots", "googlebot"} and re.search(r"\bnoindex\b", content, re.IGNORECASE):
            return True
    return False


def alternate_hreflang(tag: str) -> bool:
    attrs = attributes(tag)
    rel_tokens = set(attrs.get("rel", "").lower().split())
    return "alternate" in rel_tokens and bool(attrs.get("hreflang")) and bool(attrs.get("href"))


def target_file(root: Path, href: str) -> Path | None:
    parsed = urlsplit(href.strip())
    if parsed.scheme or parsed.netloc:
        if parsed.scheme.lower() not in {"http", "https"} or parsed.hostname is None:
            return None
        if parsed.hostname.lower() != ORIGIN_HOST:
            return None
        if parsed.port not in (None, 80, 443):
            return None
    elif not parsed.path.startswith("/"):
        return None

    pathname = unquote(parsed.path or "/")
    if not pathname.startswith("/"):
        return None
    relative = pathname.lstrip("/") or "index.html"
    candidate = (root / relative).resolve()
    root_resolved = root.resolve()
    if candidate != root_resolved and root_resolved not in candidate.parents:
        return None
    if candidate.is_dir():
        candidate = candidate / "index.html"
    elif pathname.endswith("/"):
        candidate = candidate / "index.html"
    if not candidate.is_file():
        return None
    return candidate


def html_files(root: Path) -> list[Path]:
    result: list[Path] = []
    for directory, subdirs, filenames in os.walk(root, followlinks=False):
        subdirs[:] = [
            name for name in subdirs
            if name not in SKIP_DIRS and not name.startswith(".")
        ]
        current = Path(directory)
        for filename in filenames:
            if HTML_FILE.search(filename):
                result.append(current / filename)
    return result


def repair(root: Path, write: bool = False) -> dict[str, int | bool]:
    files = html_files(root)
    cache = {
        path: path.read_text(encoding="utf-8", errors="replace")
        for path in files
    }
    noindex_files = {path for path, html in cache.items() if has_noindex(html)}
    changed_pages = 0
    removed_total = 0
    removed_from_noindex_sources = 0
    removed_for_noindex_targets = 0

    for path, html in cache.items():
        if "<link" not in html.lower() or "hreflang" not in html.lower():
            continue

        is_noindex_source = path in noindex_files

        def remove_invalid(tag_match: re.Match[str]) -> str:
            nonlocal removed_total, removed_from_noindex_sources, removed_for_noindex_targets
            tag = tag_match.group(0)
            if not alternate_hreflang(tag):
                return tag
            if is_noindex_source:
                removed_total += 1
                removed_from_noindex_sources += 1
                return ""
            href = attributes(tag).get("href", "")
            target = target_file(root, href)
            if target is not None and target in noindex_files:
                removed_total += 1
                removed_for_noindex_targets += 1
                return ""
            return tag

        updated = LINK_TAG.sub(remove_invalid, html)
        if updated != html:
            changed_pages += 1
            if write:
                path.write_text(updated, encoding="utf-8")

    return {
        "html_pages_scanned": len(files),
        "noindex_pages_found": len(noindex_files),
        "pages_changed": changed_pages,
        "hreflang_tags_removed": removed_total,
        "removed_from_noindex_sources": removed_from_noindex_sources,
        "removed_for_noindex_targets": removed_for_noindex_targets,
        "write_mode": write,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="write the verified metadata cleanup (default: dry run)")
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1],
                        help="repository root (used by tests; defaults to this repository)")
    args = parser.parse_args()
    summary = repair(args.root.resolve(), write=args.write)
    print("HREFLANG_CLEANUP_SUMMARY: " + json.dumps(summary, sort_keys=True))
    if not args.write:
        print("Dry run only. No files were changed.")


if __name__ == "__main__":
    main()
