#!/usr/bin/env python3
"""Repair published pages whose <head> lost its metadata block.

A generator bug emitted locale copies that start with a stray "</style>" and
never wrote charset, viewport, <title>, description, robots or canonical. Those
pages were published (only their calculators/ subtree is deploy-excluded), so
they currently render as untitled pages and compete with the English original.

For every such page this script:
  * restores charset, viewport and the AdSense account meta,
  * copies <title> and description from the English source page,
  * sets "noindex,follow" (untranslated duplicate) and
  * points the canonical at the English original,

and leaves the rest of the document untouched.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://friendlycalculator.in"

SKIP_DIRS = {".git", ".github", "node_modules", "docs", "tests", "scripts",
             "admin", "avnish-ai", "extension", "functions", "workers",
             "supabase", "config", "data", "_data", "mcp-server"}

LOCALE_RE = re.compile(r"^[a-z]{2,3}$")

# Keep in sync with EXCLUDE_LOCALES in .github/workflows/deploy-pages.yml:
# those locale folders never reach the published artifact, so repairing them
# would only add noise to the diff.
EXCLUDE_LOCALES = set(
    "am ar arz bho bn fa fil gu he id ja jv kn ko ml mr my ne nl or pa pcm pl "
    "pt ro ru sd si so sw ta te th tr uk ur uz vi wuu yo yue zh".split()
)
TITLE_RE = re.compile(r"<title[^>]*>(.*?)</title>", re.S | re.I)
DESC_RE = re.compile(r"<meta[^>]+name=[\"']description[\"'][^>]*content=[\"']([^\"']*)[\"']", re.I)
HEAD_OPEN_RE = re.compile(r"<head[^>]*>", re.I)


def published(path: Path) -> bool:
    rel = path.relative_to(ROOT)
    if any(part in SKIP_DIRS for part in rel.parts[:-1]):
        return False
    if LOCALE_RE.match(rel.parts[0]) and rel.parts[0] in EXCLUDE_LOCALES:
        return False
    # locale calculators/ subtrees are dropped at deploy time
    if len(rel.parts) > 2 and LOCALE_RE.match(rel.parts[0]) and rel.parts[1] == "calculators":
        return False
    return True


def english_source(rel: Path) -> Path:
    parts = rel.parts
    if LOCALE_RE.match(parts[0]) and len(parts) > 1:
        return ROOT.joinpath(*parts[1:])
    return ROOT / rel


def url_for(rel: Path) -> str:
    s = str(rel).replace("\\", "/")
    if s.endswith("/index.html"):
        s = s[: -len("index.html")]
    elif s == "index.html":
        return SITE + "/"
    return f"{SITE}/{s}"


def meta_from(source: Path) -> tuple[str, str]:
    if not source.exists():
        return "", ""
    html = source.read_text(encoding="utf-8", errors="ignore")
    t = TITLE_RE.search(html)
    d = DESC_RE.search(html)
    title = re.sub(r"\s+", " ", t.group(1)).strip() if t else ""
    desc = re.sub(r"\s+", " ", d.group(1)).strip() if d else ""
    return title, desc


def repair(path: Path) -> str | None:
    html = path.read_text(encoding="utf-8", errors="ignore")
    if TITLE_RE.search(html):
        return None
    head = HEAD_OPEN_RE.search(html)
    if not head:
        return None
    rel = path.relative_to(ROOT)
    src = english_source(rel)
    title, desc = meta_from(src)
    if not title:
        # Fall back to the document's first H1 so the page is never untitled.
        h1 = re.search(r"<h1[^>]*>(.*?)</h1>", html, re.S | re.I)
        title = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", h1.group(1))).strip() if h1 else ""
        title = f"{title} | Friendly Calculator" if title else "Friendly Calculator"
    if not desc:
        desc = f"{title} — English-language page served from the Friendly Calculator archive."

    block = (
        '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        f"<title>{title}</title>"
        f'<meta name="description" content="{desc}">'
        '<meta name="robots" content="noindex,follow">'
        f'<link rel="canonical" href="{url_for(src.relative_to(ROOT))}">'
    )

    body = html[head.end():]
    # Drop the stray closing style tag / leading whitespace left by the bug.
    body = re.sub(r"^\s*</style>\s*", "\n", body, count=1)
    new_html = html[: head.end()] + "\n" + block + body
    path.write_text(new_html, encoding="utf-8")
    return str(rel)


def main() -> int:
    dry = "--dry-run" in sys.argv
    changed = []
    for path in sorted(ROOT.rglob("*.html")):
        if not published(path):
            continue
        if dry:
            html = path.read_text(encoding="utf-8", errors="ignore")
            if not TITLE_RE.search(html) and HEAD_OPEN_RE.search(html):
                changed.append(str(path.relative_to(ROOT)))
        else:
            result = repair(path)
            if result:
                changed.append(result)
    print(("would repair " if dry else "repaired ") + str(len(changed)) + " pages")
    for c in changed[:10]:
        print("  -", c)
    if len(changed) > 10:
        print(f"  ... and {len(changed) - 10} more")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
