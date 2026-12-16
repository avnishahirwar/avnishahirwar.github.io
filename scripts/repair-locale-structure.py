#!/usr/bin/env python3
"""Repair structural damage in machine-translated locale pages.

The locale publishing pipeline dropped pieces of the document skeleton and left
the surviving content in the wrong place, so 578 pages were published (only
"<locale>/calculators" is removed at deploy time) with real damage:

  * missing <style> opener        -> the whole CSS block renders as page text
  * missing doctype/<html>/<head> -> quirks mode plus a page with no <title>
  * missing <body> opener         -> stray </body> in the audit
  * stray close tags              -> extra </section>/</head>/</body>/</h2>/</div>

Each repair below is keyed to an observable, verifiable condition, so the
script is idempotent and refuses to touch a file it does not fully understand.
Run with --dry-run to see the counts, then without it to apply, then re-run
scripts/audit-html-structure.cjs --all to confirm zero.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

VOID = {
    "area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta",
    "param", "source", "track", "wbr",
}
OPTIONAL = {
    "option", "li", "p", "td", "tr", "th", "thead", "tbody", "tfoot", "dt",
    "dd", "colgroup", "rt", "rp",
}
LOCALE_RE = re.compile(r"^[a-z]{2,3}$")
TAG_RE = re.compile(r"<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*?)(\/?)>")
SKIP_RE = re.compile(
    r"<!--[\s\S]*?-->|<script\b[\s\S]*?</script\s*>|<style\b[\s\S]*?</style\s*>",
    re.I,
)
CHARREF_TAG = re.compile(r"<[a-zA-Z!/?][^<>]*>")


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8", errors="ignore")


def write(path: Path, html: str) -> None:
    path.write_text(html, encoding="utf-8")


def locale_of(path: Path) -> str:
    rel = path.relative_to(ROOT)
    return rel.parts[0] if len(rel.parts) > 1 and LOCALE_RE.match(rel.parts[0]) else "en"


# ---------------------------------------------------------------- class B ----
def fix_missing_document_start(html: str, lang: str) -> tuple[str, bool]:
    """A page that starts mid-<head> and carries the real head block in <body>.

    The head opener, doctype and <html> were lost, and charset/viewport/title/
    description/robots/canonical were injected inside <body>. Without a doctype
    the browser renders in quirks mode and the document has no title at all.
    """
    if re.match(r"\s*(<!doctype|<html\b)", html, re.I):
        return html, False
    if "</head>" not in html.lower():
        return html, False
    body = re.search(r"<body\b[^>]*>", html, re.I)
    if not body:
        return html, False
    injected = re.search(
        r'<meta charset="utf-8">[\s\S]*?<link rel="canonical" href="[^"]*">',
        html[body.end():],
        re.I,
    )
    if not injected:
        return html, False

    start = body.end() + injected.start()
    end = body.end() + injected.end()
    block = html[start:end].strip()
    remainder = html[:start] + html[end:]
    rebuilt = f'<!doctype html><html lang="{lang}"><head>{block}' + remainder
    return rebuilt, True


# ---------------------------------------------------------------- class A ----
def fix_missing_style_opener(html: str) -> tuple[str, bool]:
    """One </style> with no opener: the CSS block below it renders as text."""
    opens = len(re.findall(r"<style\b", html, re.I))
    closes = [m for m in re.finditer(r"</style\s*>", html, re.I)]
    if len(closes) != opens + 1:
        return html, False

    for close in closes:
        before = html[: close.start()]
        if re.search(r"<style\b", before, re.I):
            continue
        # CSS never contains "<", so the last tag before the block ends it.
        last_tag = None
        for last_tag in CHARREF_TAG.finditer(before):
            pass
        if last_tag is None:
            return html, False
        cut = last_tag.end()
        css = html[cut : close.start()]
        if "{" not in css or "}" not in css:
            return html, False
        return html[:cut] + "<style>" + html[cut:], True
    return html, False


# ---------------------------------------------------------------- class D ----
def fix_missing_body_opener(html: str) -> tuple[str, bool]:
    if re.search(r"<body\b", html, re.I):
        return html, False
    if not re.search(r"</body\s*>", html, re.I):
        return html, False
    head = re.search(r"</head\s*>", html, re.I)
    if not head:
        return html, False
    return html[: head.end()] + "<body>" + html[head.end():], True


# ------------------------------------------------------------- stray tags ----
def tag_tokens(html: str):
    """Yield (start, end, name, is_close) for real tags, in document order."""
    skip = [(m.start(), m.end()) for m in SKIP_RE.finditer(html)]
    for match in TAG_RE.finditer(html):
        if any(start <= match.start() < end for start, end in skip):
            continue
        yield match.start(), match.end(), match.group(2).lower(), match.group(1) == "/", match.group(4) == "/"


def fix_first_imbalance(html: str) -> tuple[str, bool, str]:
    """Repair one imbalance, preferring a missing closer over a deleted one.

    A stray </section> can mean two very different things, and getting this
    wrong deletes real markup:

      * the <section> is still open higher in the stack -> a nested element was
        never closed, so insert that closer and keep the legitimate </section>;
      * the name appears nowhere in the stack -> the tag really is a duplicate,
        so drop it.

    A deleted </main> or </section> unbalances the whole document, which is why
    the direction is decided from the stack rather than from the tag alone.
    """
    stack: list[str] = []
    for start, end, name, is_close, self_closing in tag_tokens(html):
        if name in VOID or self_closing:
            continue
        if not is_close:
            stack.append(name)
            continue

        if name in stack:
            index = len(stack) - 1 - stack[::-1].index(name)
            intervening = stack[index + 1 :]
            if any(tag not in OPTIONAL for tag in intervening):
                insert = "".join(f"</{tag}>" for tag in reversed(intervening))
                return html[:start] + insert + html[start:], True, "insert:" + ",".join(intervening)
            del stack[index:]
            continue

        if name in OPTIONAL:
            continue
        return html[:start] + html[end:], True, "remove:" + name
    return html, False, ""


def close_trailing_tags(html: str) -> tuple[str, bool]:
    """Append closers for <html>/<body> left open at EOF."""
    stack: list[str] = []
    for start, end, name, is_close, self_closing in tag_tokens(html):
        if name in VOID or self_closing:
            continue
        if not is_close:
            stack.append(name)
            continue
        while stack and stack[-1] != name and stack[-1] in OPTIONAL:
            stack.pop()
        if stack and stack[-1] == name:
            stack.pop()
    missing = [name for name in stack if name not in OPTIONAL]
    if not missing or len(missing) > 12:
        return html, False
    closers = "".join(f"</{name}>" for name in reversed(missing))
    return html.rstrip() + closers, True


def repair(path: Path, apply: bool = True) -> dict[str, int]:
    html = original = read(path)
    applied: dict[str, int] = {}

    def bump(rule: str) -> None:
        applied[rule] = applied.get(rule, 0) + 1

    html, changed = fix_missing_document_start(html, locale_of(path))
    if changed:
        bump("document-start")
    html, changed = fix_missing_style_opener(html)
    if changed:
        bump("style-opener")
    html, changed = fix_missing_body_opener(html)
    if changed:
        bump("body-opener")

    for _ in range(12):
        html, changed, detail = fix_first_imbalance(html)
        if not changed:
            break
        bump(detail)

    html, changed = close_trailing_tags(html)
    if changed:
        bump("trailing-closer")

    if html != original and apply:
        write(path, html)
    return applied


def main() -> int:
    dry = "--dry-run" in sys.argv
    targets: list[Path] = []
    for line in sys.stdin.read().splitlines():
        line = line.strip()
        if not line:
            continue
        rel = line[5:].strip() if line.startswith("FAIL ") else line
        path = ROOT / rel
        if path.is_file():
            targets.append(path)

    totals: dict[str, int] = {}
    touched = 0
    unresolved: list[str] = []
    for path in targets:
        applied = repair(path, apply=not dry)
        if not applied:
            unresolved.append(str(path.relative_to(ROOT)))
        if applied:
            touched += 1
            for rule, count in applied.items():
                totals[rule] = totals.get(rule, 0) + count

    verb = "would repair" if dry else "repaired"
    print(f"{verb} {touched}/{len(targets)} pages")
    for rule, count in sorted(totals.items(), key=lambda kv: -kv[1]):
        print(f"  {count:5d}  {rule}")
    if unresolved:
        print(f"needs manual review: {len(unresolved)}")
        for rel in unresolved[:15]:
            print("  -", rel)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
