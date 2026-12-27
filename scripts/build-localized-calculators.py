#!/usr/bin/env python3
"""Build genuinely localized calculator pages from reviewed copy.

Unlike the redirect pages produced by ``build-locale-calculator-pages.py``, the
pages written here are written in the target language: title, description,
headline, form labels, result labels, method, worked example, FAQs, navigation
and footer are all native copy supplied by a translator in
``config/locale-copy/<locale>.json``.

Only calculators with complete copy are generated. A locale/calculator pair is
skipped when any required field is missing, so a half-translated page can never
be published or indexed.

Generated pages carry ``data-fc-locale-content="native"``. The deploy-time
redirect builder skips that marker, which keeps these pages from being replaced
by redirects.

Usage:
  python3 scripts/build-localized-calculators.py            # write pages
  python3 scripts/build-localized-calculators.py --dry-run
  python3 scripts/build-localized-calculators.py --locale es --calculator bmi-calculator
"""
from __future__ import annotations

import argparse
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
COPY_DIR = ROOT / "config" / "locale-copy"
SITE = "https://friendlycalculator.in"
UPDATED = "16 December 2026"

REQUIRED = (
    "title", "description", "h1", "kicker", "lede", "button", "how",
    "formula", "example", "faq",
)

# ---------------------------------------------------------------- calculators

CALCULATORS = {
    "bmi-calculator": {
        "category": "health",
        "fields": [
            {"id": "weight", "type": "number", "min": 10, "max": 400, "step": "0.1", "value": 65},
            {"id": "height", "type": "number", "min": 50, "max": 260, "step": "0.1", "value": 170},
        ],
        "js": """
  const w = Number(form.weight.value), h = Number(form.height.value) / 100;
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) throw new Error(COPY.errNumber);
  const bmi = w / (h * h);
  out.innerHTML = '<p class="fc-big">' + COPY.resultLabel + ': <strong>' + bmi.toFixed(2) + ' kg/m²</strong></p>'
    + '<p>' + COPY.note + '</p>';
""",
    },
    "percentage-calculator": {
        "category": "maths",
        "fields": [
            {"id": "a", "type": "number", "step": "any", "value": 15},
            {"id": "b", "type": "number", "step": "any", "value": 800},
        ],
        "js": """
  const pct = Number(form.a.value), base = Number(form.b.value);
  if (!Number.isFinite(pct) || !Number.isFinite(base)) throw new Error(COPY.errNumber);
  const part = pct * base / 100;
  const up = base * (1 + pct / 100);
  const down = base * (1 - pct / 100);
  out.innerHTML = '<p class="fc-big">' + COPY.resultOne + ': <strong>' + fmt(part) + '</strong></p>'
    + '<p>' + COPY.resultTwo + ': <strong>' + fmt(up) + '</strong></p>'
    + '<p>' + COPY.resultThree + ': <strong>' + fmt(down) + '</strong></p>'
    + '<p>' + COPY.note + '</p>';
""",
    },
    "age-calculator": {
        "category": "date",
        "fields": [
            {"id": "dob", "type": "date", "value": "1995-06-15"},
            {"id": "asof", "type": "date", "value": ""},
        ],
        "js": """
  const dob = new Date(form.dob.value), asof = form.asof.value ? new Date(form.asof.value) : new Date();
  if (isNaN(dob) || isNaN(asof) || dob > asof) throw new Error(COPY.errDate);
  let y = asof.getFullYear() - dob.getFullYear();
  let m = asof.getMonth() - dob.getMonth();
  let d = asof.getDate() - dob.getDate();
  if (d < 0) { m -= 1; d += new Date(asof.getFullYear(), asof.getMonth(), 0).getDate(); }
  if (m < 0) { y -= 1; m += 12; }
  out.innerHTML = '<p class="fc-big">' + COPY.resultLabel + ': <strong>' + y + ' / ' + m + ' / ' + d + '</strong></p>'
    + '<p>' + COPY.note + '</p>';
""",
    },
}

RELATED = {
    "bmi-calculator": ["percentage-calculator", "age-calculator"],
    "percentage-calculator": ["bmi-calculator", "age-calculator"],
    "age-calculator": ["bmi-calculator", "percentage-calculator"],
}

PAGE_CSS = """
:root{--fc-ink:#172638;--fc-muted:#54657a;--fc-line:#dfe5eb;--fc-accent:#0b5cab;--fc-gold:#8a6d2f}
*{box-sizing:border-box}
body{margin:0;font:16px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--fc-ink);background:#fff}
a{color:var(--fc-accent)}
.wrap{width:min(960px,92%);margin:0 auto}
header.fc-top{background:#101c2c;color:#fff}
header.fc-top .wrap{display:flex;gap:16px;align-items:center;justify-content:space-between;min-height:64px;flex-wrap:wrap;padding:10px 0}
header.fc-top a{color:#dce5ed;text-decoration:none;font-weight:600}
header.fc-top .brand{color:#fff;font-weight:900;letter-spacing:.1em;text-decoration:none}
main{padding:22px 0 8px}
nav.crumbs{font-size:.86rem;color:var(--fc-muted);margin-bottom:14px}
h1{font-size:clamp(1.5rem,3.4vw,2.1rem);line-height:1.25;margin:.2em 0 .3em}
.kicker{font-size:.78rem;letter-spacing:.14em;text-transform:uppercase;color:var(--fc-gold);font-weight:800;margin:0}
.lede{color:var(--fc-muted);font-size:1.04rem;margin:.2em 0 1.2em}
.panel{border:1px solid var(--fc-line);border-radius:14px;padding:18px;background:#fafcfe;margin:0 0 22px}
.panel h2{margin:.1em 0 .8em;font-size:1.1rem}
label{display:block;font-weight:650;margin:.7em 0 .25em}
input{width:100%;padding:11px 12px;border:1px solid #c8d2dc;border-radius:9px;font:inherit;background:#fff}
button{margin-top:14px;padding:12px 20px;border:0;border-radius:9px;background:#0b5cab;color:#fff;font:inherit;font-weight:700;cursor:pointer}
button:hover{background:#094a8b}
#out{margin-top:16px}
#out .fc-big{font-size:1.12rem}
#out .fc-err{color:#a02121;font-weight:650}
h2{font-size:1.18rem;margin:1.7em 0 .5em}
h3{font-size:1rem;margin:1.2em 0 .3em}
p{margin:.55em 0}
details{border:1px solid var(--fc-line);border-radius:10px;padding:12px 14px;margin:.5em 0;background:#fff}
summary{font-weight:700;cursor:pointer}
code{background:#eef2f6;padding:.1em .35em;border-radius:5px;font-size:.94em}
footer.fc-bottom{margin-top:34px;background:#0b1928;color:#bdc9d4;padding:24px 0;font-size:.9rem}
footer.fc-bottom a{color:#e7d5a9;text-decoration:none}
footer.fc-bottom .wrap{display:flex;gap:14px;flex-wrap:wrap;justify-content:space-between}
"""


def esc(text: str) -> str:
    return html.escape(str(text), quote=True)


def tpl_head(locale: str, direction: str, page: dict, alternates: list[tuple[str, str]]) -> str:
    alt = "".join(
        f'<link rel="alternate" hreflang="{code}" href="{SITE}/{prefix}calculators/{page["slug"]}.html">'
        for code, prefix in alternates
    )
    alt += f'<link rel="alternate" hreflang="en" href="{SITE}/calculators/{page["slug"]}.html">'
    alt += f'<link rel="alternate" hreflang="x-default" href="{SITE}/calculators/{page["slug"]}.html">'
    faq_json = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}
            for q, a in page["faq"]
        ],
    }
    app_json = {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        "name": page["h1"],
        "url": f"{SITE}/{locale}/calculators/{page['slug']}.html",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "inLanguage": locale,
        "isAccessibleForFree": True,
        "offers": {"@type": "Offer", "price": "0", "priceCurrency": "INR"},
        "description": page["description"],
        "publisher": {"@type": "Organization", "name": "Friendly Calculator", "url": SITE},
    }
    crumbs = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": page["ui"]["home"], "item": f"{SITE}/{locale}/"},
            {"@type": "ListItem", "position": 2, "name": page["ui"]["allCalculators"],
             "item": f"{SITE}/{locale}/calculator/site-directory.html"},
            {"@type": "ListItem", "position": 3, "name": page["h1"],
             "item": f"{SITE}/{locale}/calculators/{page['slug']}.html"},
        ],
    }
    return f"""<!doctype html>
<html lang="{locale}" dir="{direction}" data-fc-locale-content="native" data-fc-enable-auto-ads="false"><head>
<meta name="google-adsense-account" content="ca-pub-7201974268016404">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(page['title'])}</title>
<meta name="description" content="{esc(page['description'])}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{SITE}/{locale}/calculators/{page['slug']}.html">
{alt}
<meta property="og:type" content="website"><meta property="og:site_name" content="Friendly Calculator">
<meta property="og:title" content="{esc(page['title'])}"><meta property="og:description" content="{esc(page['description'])}">
<meta property="og:url" content="{SITE}/{locale}/calculators/{page['slug']}.html">
<meta property="og:image" content="{SITE}/og-friendly-calculator.png">
<meta property="og:locale" content="{locale}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{esc(page['title'])}">
<meta name="twitter:description" content="{esc(page['description'])}"><meta name="twitter:image" content="{SITE}/og-friendly-calculator.png">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<script type="application/ld+json">{json.dumps(app_json, ensure_ascii=False)}</script>
<script type="application/ld+json">{json.dumps(crumbs, ensure_ascii=False)}</script>
<script type="application/ld+json">{json.dumps(faq_json, ensure_ascii=False)}</script>
<script src="/assets/fc-cmp.js?v=20261208-cmp-v1" defer></script>
<script defer src="/assets/adsense-domain-gate.js"></script>
<style>{PAGE_CSS}</style>
</head><body data-calculator="{page['slug']}">
"""


def tpl_body(locale: str, page: dict, calc: dict) -> str:
    ui = page["ui"]
    fields = "".join(
        f'<label for="f-{f["id"]}">{esc(page["labels"][f["id"]])}</label>'
        f'<input id="f-{f["id"]}" name="{f["id"]}" type="{f["type"]}"'
        + (f' min="{f["min"]}"' if "min" in f else "")
        + (f' max="{f["max"]}"' if "max" in f else "")
        + (f' step="{f["step"]}"' if "step" in f else "")
        + (f' value="{f["value"]}"' if f.get("value") else "")
        + ' required>'
        for f in calc["fields"]
    )
    faq_html = "".join(f"<details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>" for q, a in page["faq"])
    related = "".join(
        f'<li><a href="/{locale}/calculators/{slug}.html">{esc(page["relatedTitles"][slug])}</a></li>'
        for slug in RELATED[page["slug"]]
        if slug in page["relatedTitles"]
    )
    related_block = f"<h3>{esc(ui['related'])}</h3><ul>{related}</ul>" if related else ""
    return f"""<header class="fc-top"><div class="wrap">
<a class="brand" href="/{locale}/">FRIENDLY CALCULATOR</a>
<nav aria-label="{esc(ui['allCalculators'])}"><a href="/{locale}/calculator/site-directory.html">{esc(ui['allCalculators'])}</a></nav>
</div></header>
<main class="wrap">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/{locale}/">{esc(ui['home'])}</a> / <a href="/{locale}/calculator/site-directory.html">{esc(ui['allCalculators'])}</a> / {esc(page['h1'])}</nav>
<p class="kicker">{esc(page['kicker'])}</p>
<h1>{esc(page['h1'])}</h1>
<p class="lede">{esc(page['lede'])}</p>
<section class="panel" id="calc">
<h2>{esc(ui['useTool'])}</h2>
<form id="f" novalidate>{fields}<button type="submit">{esc(page['button'])}</button></form>
<div id="out" aria-live="polite"></div>
</section>
<section>
<h2>{esc(ui['howTitle'])}</h2>
<p>{esc(page['how'])}</p>
<h2>{esc(ui['formulaTitle'])}</h2>
<p>{page['formula']}</p>
<h2>{esc(ui['exampleTitle'])}</h2>
<p>{esc(page['example'])}</p>
</section>
<section>
<h2>{esc(ui['faqTitle'])}</h2>
{faq_html}
</section>
<section>{related_block}
<p><a href="/calculators/{page['slug']}.html">{esc(ui['englishVersion'])}</a></p>
</section>
<p style="color:#54657a;font-size:.9rem">{esc(page['review'])}</p>
</main>
<footer class="fc-bottom"><div class="wrap">
<span>FRIENDLY CALCULATOR</span>
<nav aria-label="{esc(ui['footerNav'])}"><a href="/{locale}/calculator/about.html">{esc(ui['about'])}</a> · <a href="/{locale}/calculator/privacy.html">{esc(ui['privacy'])}</a> · <a href="/{locale}/calculator/contact.html">{esc(ui['contact'])}</a></nav>
</div></footer>
<script>
(function () {{
  "use strict";
  var COPY = {json.dumps({k: page[k] for k in ('resultLabel','resultOne','resultTwo','resultThree','note','errNumber','errDate') if k in page}, ensure_ascii=False)};
  var form = document.getElementById('f'), out = document.getElementById('out');
  function fmt(n) {{ return new Intl.NumberFormat({json.dumps(locale)}, {{maximumFractionDigits: 2}}).format(n); }}
  form.addEventListener('submit', function (event) {{
    event.preventDefault();
    try {{
{calc['js']}
    }} catch (error) {{
      out.innerHTML = '<p class="fc-err">' + (error && error.message ? error.message : COPY.errNumber || '') + '</p>';
    }}
  }});
}})();
</script>
</body></html>
"""


HREFLANG_BLOCK = "<!-- fc-hreflang:localized start -->{body}<!-- fc-hreflang:localized end -->"
ALT_RE = re.compile(r'<link\b[^>]*\bhreflang\s*=\s*"[^"]*"[^>]*>', re.I)


def genuine_locales(slug: str, catalogue_codes: list[str], translated: list[str]) -> list[str]:
    """Locales that really serve an indexable page for this calculator.

    Pointing hreflang at a noindex duplicate is a defect, so only pages that are
    indexable and are not redirect stubs are advertised.
    """
    codes = set(translated)
    for code in catalogue_codes:
        if code == "en":
            continue
        page = ROOT / code / "calculators" / f"{slug}.html"
        if not page.exists():
            continue
        head = page.read_text(encoding="utf-8", errors="ignore")[:2500]
        if 'data-fc-locale-content="native"' in head:
            codes.add(code)
        elif 'noindex' not in head and 'http-equiv="refresh"' not in head:
            codes.add(code)
    return sorted(codes)


def inject_english_reciprocal(slug: str, codes: list[str], dry_run: bool) -> str:
    """Rebuild the English page's alternate set and keep it reciprocal.

    hreflang is only honoured when both sides link to each other, and stale
    alternates are removed rather than accumulated.
    """
    path = ROOT / "calculators" / f"{slug}.html"
    html_text = path.read_text(encoding="utf-8")
    links = "".join(
        f'<link rel="alternate" hreflang="{code}" href="{SITE}/{code}/calculators/{slug}.html">'
        for code in codes
    )
    links += f'<link rel="alternate" hreflang="en" href="{SITE}/calculators/{slug}.html">'
    links += f'<link rel="alternate" hreflang="x-default" href="{SITE}/calculators/{slug}.html">'
    block = HREFLANG_BLOCK.format(body=links)

    if "<!-- fc-hreflang:localized start -->" in html_text:
        start_at = html_text.index("<!-- fc-hreflang:localized start -->")
        end_at = html_text.index("<!-- fc-hreflang:localized end -->") + len("<!-- fc-hreflang:localized end -->")
        html_text = html_text[:start_at] + html_text[end_at:]
    html_text = ALT_RE.sub("", html_text)
    updated = html_text.replace("</head>", block + "</head>", 1)
    if not dry_run and updated != path.read_text(encoding="utf-8"):
        path.write_text(updated, encoding="utf-8")
        return "updated"
    return "unchanged"


def build(only_locale: str | None, only_calc: str | None, dry_run: bool) -> int:
    files = sorted(COPY_DIR.glob("*.json"))
    catalogue_codes = [item["code"] for item in
                       json.loads((ROOT / "config" / "language-catalogue.json").read_text(encoding="utf-8"))["locales"]]
    translated_by_slug = {}
    for copy_path in files:
        copy_data = json.loads(copy_path.read_text(encoding="utf-8"))
        for slug_key, copy_value in (copy_data.get("calculators") or {}).items():
            if slug_key in CALCULATORS and all(copy_value.get(f) for f in REQUIRED):
                translated_by_slug.setdefault(slug_key, []).append(copy_path.stem)
    if not files:
        raise SystemExit("no locale copy files found under config/locale-copy/")
    built = skipped = 0
    report = []
    for path in files:
        locale = path.stem
        if only_locale and locale != only_locale:
            continue
        data = json.loads(path.read_text(encoding="utf-8"))
        ui = data.get("ui") or {}
        direction = data.get("direction") or "ltr"
        for slug, copy in (data.get("calculators") or {}).items():
            if only_calc and slug != only_calc:
                continue
            if slug not in CALCULATORS:
                report.append({"locale": locale, "calculator": slug, "status": "unknown-calculator"})
                continue
            missing = [field for field in REQUIRED if not copy.get(field)]
            if "labels" not in copy or len(copy.get("labels") or {}) < len(CALCULATORS[slug]["fields"]):
                missing.append("labels")
            if missing:
                report.append({"locale": locale, "calculator": slug, "status": "incomplete", "missing": missing})
                skipped += 1
                continue
            page = dict(copy)
            page["slug"] = slug
            page["ui"] = ui
            page.setdefault("review", "")
            page["faq"] = [tuple(item) for item in copy["faq"]]
            page["relatedTitles"] = {
                key: value for key, value in (data.get("calculatorTitles") or {}).items()
            }
            alternates = [
                (code, f"{code}/")
                for code in genuine_locales(slug, catalogue_codes, translated_by_slug.get(slug, []))
                if code != locale
            ]
            html_out = tpl_head(locale, direction, page, alternates) + tpl_body(locale, page, CALCULATORS[slug])
            target = ROOT / locale / "calculators" / f"{slug}.html"
            if not dry_run:
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text(html_out, encoding="utf-8")
            built += 1
            report.append({"locale": locale, "calculator": slug, "status": "written",
                           "bytes": len(html_out.encode("utf-8"))})
    # Keep hreflang reciprocal: the English page must name its localized twins.
    localized = {}
    for path in files:
        data = json.loads(path.read_text(encoding="utf-8"))
        for slug, copy in (data.get("calculators") or {}).items():
            if slug in CALCULATORS and all(copy.get(f) for f in REQUIRED):
                localized.setdefault(slug, []).append(path.stem)
    for slug, codes in localized.items():
        if only_calc and slug != only_calc:
            continue
        full = genuine_locales(slug, catalogue_codes, codes)
        report.append({"english": slug, "hreflangLocales": full,
                       "reciprocal": inject_english_reciprocal(slug, full, dry_run)})

    print(json.dumps({"dryRun": dry_run, "written": built, "skippedIncomplete": skipped, "details": report},
                     ensure_ascii=False, indent=2))
    return 0


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--locale")
    parser.add_argument("--calculator")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    return build(args.locale, args.calculator, args.dry_run)


if __name__ == "__main__":
    sys.exit(main())
