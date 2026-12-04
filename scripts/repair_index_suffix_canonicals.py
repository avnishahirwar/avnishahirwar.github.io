#!/usr/bin/env python3
"""Repair calculator locale URLs whose physical filename ends in -index.html.

The three affected calculator families were published with canonical and
hreflang URLs that omit the literal index.html suffix. This script preserves
all page files and content, updates only exact same-origin URL references, and
is safe to run repeatedly.
"""
from __future__ import annotations

import argparse
import json
import os
import re
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

ORIGIN = "https://friendlycalculator.in"
TARGET_FILES = {
    "ahi-calculator-apnea-hypopnea-index.html",
    "bai-calculator-body-adiposity-index.html",
    "ffmi-calculator-fat-free-mass-index.html",
}
SKIP_DIRS = {".git", ".github", "node_modules", "tests", "admin", "avnish-ai", "artifacts", "extension"}
JSON_FILES = (
    "assets/calculator-search-index.json",
    "assets/calculator-search-index-additions.json",
)


def html_files(root: Path):
    for current, dirs, files in os.walk(root):
        dirs[:] = [name for name in dirs if name not in SKIP_DIRS and not name.startswith(".")]
        for name in files:
            if name.lower().endswith(".html"):
                path = Path(current) / name
                yield path.relative_to(root).as_posix(), path


def url_mapping(root: Path) -> dict[str, str]:
    """Map each malformed extensionless path to its actual committed HTML file."""
    mapping: dict[str, str] = {}
    for relative, _ in html_files(root):
        name = relative.rsplit("/", 1)[-1]
        if name not in TARGET_FILES:
            continue
        old_path = "/" + relative[:-len("index.html")]
        new_path = "/" + relative
        mapping[old_path] = new_path
    return mapping


def rewrite_url(value: str, mapping: dict[str, str]) -> str:
    value = value.strip()
    if not value:
        return value
    parts = urlsplit(value)
    if value.startswith("//"):
        return value
    if parts.scheme or parts.netloc:
        host = parts.netloc.lower()
        if parts.scheme.lower() not in {"http", "https"} or host not in {"friendlycalculator.in", "www.friendlycalculator.in"}:
            return value
        replacement = mapping.get(parts.path)
        if not replacement:
            return value
        return urlunsplit(("https", "friendlycalculator.in", replacement, parts.query, parts.fragment))
    if value.startswith("/"):
        replacement = mapping.get(parts.path)
        if not replacement:
            return value
        return urlunsplit(("", "", replacement, parts.query, parts.fragment))
    return value


_HREF_RE = re.compile(r'(\bhref\s*=\s*)(["\'])(.*?)\2', re.IGNORECASE)
_META_RE = re.compile(r"<meta\b[^>]*>", re.IGNORECASE)
_META_PROPERTY_RE = re.compile(r'\bproperty\s*=\s*(["\'])og:url\1', re.IGNORECASE)
_CONTENT_RE = re.compile(r'(\bcontent\s*=\s*)(["\'])(.*?)\2', re.IGNORECASE)
_JSONLD_RE = re.compile(
    r'(<script\b[^>]*type\s*=\s*["\']application/ld\+json["\'][^>]*>)([\s\S]*?)(</script>)',
    re.IGNORECASE,
)


def rewrite_json_value(value, mapping: dict[str, str]):
    if isinstance(value, str):
        return rewrite_url(value, mapping)
    if isinstance(value, list):
        return [rewrite_json_value(item, mapping) for item in value]
    if isinstance(value, dict):
        return {key: rewrite_json_value(item, mapping) for key, item in value.items()}
    return value


def rewrite_html(content: str, mapping: dict[str, str]) -> str:
    def rewrite_tag(match: re.Match) -> str:
        tag = match.group(0)
        tag = _HREF_RE.sub(
            lambda m: m.group(1) + m.group(2) + rewrite_url(m.group(3), mapping) + m.group(2),
            tag,
        )
        if _META_PROPERTY_RE.search(tag):
            tag = _CONTENT_RE.sub(
                lambda m: m.group(1) + m.group(2) + rewrite_url(m.group(3), mapping) + m.group(2),
                tag,
                count=1,
            )
        return tag

    updated = _META_RE.sub(rewrite_tag, content)
    # Anchor/navigation hrefs are not meta tags; update those separately.
    updated = _HREF_RE.sub(
        lambda m: m.group(1) + m.group(2) + rewrite_url(m.group(3), mapping) + m.group(2),
        updated,
    )

    def rewrite_jsonld(match: re.Match) -> str:
        raw = match.group(2)
        try:
            data = json.loads(raw)
        except json.JSONDecodeError:
            return match.group(0)
        revised = rewrite_json_value(data, mapping)
        if revised == data:
            return match.group(0)
        return match.group(1) + json.dumps(revised, ensure_ascii=False, separators=(",", ":")) + match.group(3)

    return _JSONLD_RE.sub(rewrite_jsonld, updated)


def rewrite_repository(root: Path, write: bool = False) -> dict:
    mapping = url_mapping(root)
    changed_html = []
    for relative, path in html_files(root):
        original = path.read_text(encoding="utf-8")
        # Fast-path most of the repository; only affected route stems can match.
        if not any(stem[:-len("index.html")] in original for stem in TARGET_FILES):
            continue
        revised = rewrite_html(original, mapping)
        if revised != original:
            changed_html.append(relative)
            if write:
                path.write_text(revised, encoding="utf-8")

    changed_json = []
    for relative in JSON_FILES:
        path = root / relative
        if not path.is_file():
            continue
        original = path.read_text(encoding="utf-8")
        try:
            data = json.loads(original)
        except json.JSONDecodeError as exc:
            raise RuntimeError(f"Could not parse {relative}: {exc}") from exc
        revised = rewrite_json_value(data, mapping)
        if revised != data:
            changed_json.append(relative)
            if write:
                path.write_text(json.dumps(revised, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    return {
        "mapped_routes": len(mapping),
        "changed_html": changed_html,
        "changed_json": changed_json,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="apply the repairs in-place")
    parser.add_argument("--check", action="store_true", help="fail if any repair is still needed")
    args = parser.parse_args()
    root = Path.cwd()
    result = rewrite_repository(root, write=args.write)
    html_count = len(result["changed_html"])
    json_count = len(result["changed_json"])
    print(
        f"Mapped {result['mapped_routes']} malformed locale routes; "
        f"{html_count} HTML and {json_count} JSON files "
        f"{'updated' if args.write else 'need repair'}."
    )
    if result["changed_html"]:
        print("HTML sample: " + ", ".join(result["changed_html"][:8]))
    if args.check and (html_count or json_count):
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
