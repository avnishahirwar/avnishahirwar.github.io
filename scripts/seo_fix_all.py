#!/usr/bin/env python3
"""Site-wide SEO fixer for Friendly Calculator (static HTML).

Fixes, per page, only what is missing or over-length, generated from the
page's own content (never duplicated):
  - missing <title> / over-long titles (trimmed, uniqueness preserved)
  - missing / over-long meta description
  - missing canonical (utility/verification files skipped)
  - missing Open Graph + Twitter tags
  - missing JSON-LD (WebApplication + BreadcrumbList)
  - multiple H1 (extras demoted to H2)
  - reciprocal hreflang en/hi/x-default added only when the counterpart file exists
Verification-token files (google*.html) and .git are never touched.
"""
import html as htmlmod
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://friendlycalculator.in"
SKIP_DIRS = {".git", "node_modules"}
LOCALES = {"hi"}  # locales we can pair reciprocally

stat = {k: 0 for k in (
    "title_added", "title_trimmed", "desc_added", "desc_trimmed",
    "canonical_added", "og_added", "twitter_added", "jsonld_added",
    "h1_demoted", "hreflang_added", "files_touched", "scanned")}
titles_seen = set()


def page_url(rel):
    rel = rel.replace(os.sep, "/")
    if rel == "index.html":
        return BASE + "/"
    if rel.endswith("/index.html"):
        return BASE + "/" + rel[:-len("index.html")]
    return BASE + "/" + rel


def url_to_path(u):
    p = u[len(BASE):]
    if p in ("", "/"):
        return "index.html"
    if p.endswith("/"):
        return p + "index.html"
    return p


def strip_tags(s):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s)).strip()


def trim(text, limit):
    if len(text) <= limit:
        return text
    cut = text[: limit - 1]
    sp = cut.rfind(" ")
    if sp > limit * 0.6:
        cut = cut[:sp]
    return cut.rstrip(" ,;:-") + "…"


def iter_html(root):
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for name in filenames:
            if name.endswith(".html") and not name.startswith("google"):
                yield os.path.join(dirpath, name)


def head_close(html):
    i = html.find("</head>")
    return i if i != -1 else html.find("<body")


def process(path):
    rel = os.path.normpath(os.path.relpath(path, ROOT)).replace(os.sep, "/")
    with open(path, encoding="utf-8", errors="ignore") as f:
        html = f.read()
    orig = html
    url = page_url(rel)
    hc = head_close(html)

    # ---------- title ----------
    m = re.search(r"<title[^>]*>([^<]*)</title>", html[:hc + 7])
    title = htmlmod.unescape(m.group(1)).strip() if m else ""
    if not title:
        h1 = re.search(r"<h1[^>]*>(.*?)</h1>", html, re.S)
        guess = strip_tags(h1.group(1)) if h1 else re.sub(r"[-_]", " ", os.path.splitext(os.path.basename(rel))[0]).title()
        title = trim(guess + " | Friendly Calculator", 65)
        html = html[:hc] + f"\n<title>{htmlmod.escape(title)}</title>\n" + html[hc:]
        hc = head_close(html)
        stat["title_added"] += 1
    elif len(title) > 65:
        cand = title.replace(" | Friendly Calculator", "").replace(" | FriendlyCalculator", "").strip()
        cand = trim(cand, 65)
        if cand not in titles_seen and cand != title:
            html = html.replace(m.group(0), f"<title>{htmlmod.escape(cand)}</title>", 1)
            title = cand
            stat["title_trimmed"] += 1
    titles_seen.add(title)

    # ---------- meta description ----------
    m = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', html)
    desc = m.group(1).strip() if m else ""
    if not desc:
        h1 = re.search(r"<h1[^>]*>(.*?)</h1>", html, re.S)
        p = re.search(r"<p[^>]*>(.*?)</p>", html, re.S)
        base = strip_tags(h1.group(1)) if h1 else title.split("|")[0].strip()
        extra = strip_tags(p.group(1)) if p else ""
        desc = trim((base + ". " + extra).strip(". ")[:300], 155)
        hc = head_close(html)
        html = html[:hc] + f'\n<meta name="description" content="{htmlmod.escape(desc)}">\n' + html[hc:]
        stat["desc_added"] += 1
    elif len(desc) > 165:
        nd = trim(htmlmod.unescape(desc), 160)
        if nd != desc:
            html = html.replace(m.group(0), f'<meta name="description" content="{htmlmod.escape(nd)}"', 1)
            desc = nd
            stat["desc_trimmed"] += 1

    # ---------- canonical ----------
    if 'rel="canonical"' not in html[:head_close(html) + 7]:
        hc = head_close(html)
        html = html[:hc] + f'\n<link rel="canonical" href="{url}">\n' + html[hc:]
        stat["canonical_added"] += 1

    # ---------- Open Graph / Twitter ----------
    hc = head_close(html)
    og = []
    if 'property="og:title"' not in html:
        og.append(f'<meta property="og:title" content="{htmlmod.escape(title)}">')
    if 'property="og:description"' not in html:
        og.append(f'<meta property="og:description" content="{htmlmod.escape(desc)}">')
    if 'property="og:url"' not in html:
        og.append(f'<meta property="og:url" content="{url}">')
    if 'property="og:type"' not in html:
        og.append('<meta property="og:type" content="website">')
    if 'property="og:site_name"' not in html:
        og.append('<meta property="og:site_name" content="Friendly Calculator">')
    if 'property="og:image"' not in html:
        og.append(f'<meta property="og:image" content="{BASE}/og-friendly-calculator.png">')
    if og:
        html = html[:hc] + "\n" + "\n".join(og) + "\n" + html[hc:]
        stat["og_added"] += 1
    if 'name="twitter:card"' not in html:
        hc = head_close(html)
        html = html[:hc] + '\n<meta name="twitter:card" content="summary_large_image">\n' + html[hc:]
        stat["twitter_added"] += 1

    # ---------- JSON-LD ----------
    if "application/ld+json" not in html:
        name = htmlmod.unescape(re.search(r"<title[^>]*>([^<]*)</title>", html).group(1))
        ld = json.dumps({
            "@context": "https://schema.org",
            "@graph": [
                {"@type": "WebApplication", "name": name, "url": url,
                 "applicationCategory": "UtilitiesApplication",
                 "operatingSystem": "Any", "browserRequirements": "Requires JavaScript"},
                {"@type": "BreadcrumbList", "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Home", "item": BASE + "/"},
                    {"@type": "ListItem", "position": 2, "name": name, "item": url}]},
            ]}, ensure_ascii=False)
        hc = head_close(html)
        html = html[:hc] + f'\n<script type="application/ld+json">{ld}</script>\n' + html[hc:]
        stat["jsonld_added"] += 1

    # ---------- multiple H1 ----------
    parts = re.split(r"(<h1[\s>])", html)
    if sum(1 for i, p in enumerate(parts) if p.startswith("<h1")) > 1:
        seen = 0
        out = []
        for p in parts:
            if p.startswith("<h1"):
                seen += 1
                out.append(p if seen == 1 else p.replace("<h1", "<h2", 1))
            else:
                out.append(p)
        html = "".join(out)
        html = html.replace("</h1>", "</h2>") if seen > 1 else html
        stat["h1_demoted"] += 1

    # ---------- reciprocal hreflang (en/hi) only when counterpart exists ----------
    headpart = html[:head_close(html) + 7]
    if 'hreflang="en"' not in headpart:
        cands = []
        if rel.startswith("hi/"):
            en_rel = rel[3:]
            if os.path.exists(os.path.join(ROOT, en_rel)):
                cands = [("en", page_url(en_rel)), ("hi", url), ("x-default", page_url(en_rel))]
        elif rel.startswith("calculators/") or "/" not in rel:
            hi_rel = "hi/" + rel
            if os.path.exists(os.path.join(ROOT, hi_rel)):
                cands = [("en", url), ("hi", page_url(hi_rel)), ("x-default", url)]
        if cands:
            hc = head_close(html)
            html = html[:hc] + "\n" + "\n".join(
                f'<link rel="alternate" hreflang="{l}" href="{u}">' for l, u in cands) + "\n" + html[hc:]
            stat["hreflang_added"] += 1

    if html != orig:
        with open(path, "w", encoding="utf-8") as f:
            f.write(html)
        stat["files_touched"] += 1


def main():
    for p in iter_html(ROOT):
        stat["scanned"] += 1
        try:
            process(p)
        except Exception as e:  # noqa: BLE001
            print("ERR", p, e)
    print(json.dumps(stat, indent=1))


if __name__ == "__main__":
    main()
