#!/usr/bin/env python3
"""Complete the social/news image metadata on four news articles.

The articles ship og:image and twitter:card but never the alt text, the Twitter
image tags, or the NewsArticle "image" property, so the news lint fails and both
Google News and social previews fall back to an image-less card. Add the site's
own brand image that og:image already references; nothing is invented beyond the
URL the page already declares.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NEWS = ROOT / "news"
OG_IMAGE = "https://friendlycalculator.in/og-friendly-calculator.png"
ALT = "Friendly Calculator — free online calculators for India and worldwide"

LDJSON = re.compile(r'(<script[^>]*type="application/ld\+json"[^>]*>)([\s\S]*?)(</script>)', re.I)


def main() -> int:
    dry = "--dry-run" in sys.argv
    changed = []
    for path in sorted(NEWS.glob("*.html")):
        html = path.read_text(encoding="utf-8")
        if "NewsArticle" not in html:
            continue
        original = html
        head_open = re.search(r"<head[^>]*>", html, re.I)
        if not head_open:
            continue
        additions = []
        if 'property="og:image:alt"' not in html:
            additions.append(f'<meta property="og:image:alt" content="{ALT}">')
        if 'property="og:image"' not in html:
            additions.append(f'<meta property="og:image" content="{OG_IMAGE}">')
        if 'name="twitter:image"' not in html:
            additions.append(f'<meta name="twitter:image" content="{OG_IMAGE}">')
        if 'name="twitter:image:alt"' not in html:
            additions.append(f'<meta name="twitter:image:alt" content="{ALT}">')
        if additions:
            html = html[: head_open.end()] + "\n" + "".join(additions) + html[head_open.end():]

        def add_image(match: re.Match) -> str:
            head, body, tail = match.group(1), match.group(2), match.group(3)
            try:
                value = json.loads(body)
            except json.JSONDecodeError:
                return match.group(0)
            if not isinstance(value, dict) or value.get("@type") != "NewsArticle":
                return match.group(0)
            if value.get("image"):
                return match.group(0)
            value["image"] = [OG_IMAGE]
            return head + json.dumps(value, ensure_ascii=False, separators=(",", ":")) + tail

        html = LDJSON.sub(add_image, html)
        if html != original:
            changed.append(str(path.relative_to(ROOT)))
            if not dry:
                path.write_text(html, encoding="utf-8")

    print(("would update " if dry else "updated ") + f"{len(changed)} news articles")
    for c in changed:
        print("  -", c)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
