#!/usr/bin/env python3
"""Build Hindi calculator pages that are fully written in Hindi.

The Hindi catalogue is missing a set of calculators. Each one is authored here
from the reviewed English page: form fields, result labels, formula, worked
example, limitations and FAQ are all written in Hindi, and the inline script is
generated to match. A page is only written when every section is present, so a
half-translated page cannot be published.

The visual shell (head, CSS, hero, chrome, site scripts) is reused verbatim from
an existing Hindi page, which keeps typography, navigation and analytics
identical across the Hindi catalogue.

Usage:
  python3 scripts/build-hindi-calculator-pages.py --dry-run
  python3 scripts/build-hindi-calculator-pages.py
  python3 scripts/build-hindi-calculator-pages.py --slug century-calculator
"""

from __future__ import annotations

import argparse
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SHELL_PAGE = ROOT / "hi" / "calculators" / "loan-emi-calculator.html"
SITE = "https://friendlycalculator.in"
UPDATED = "16 दिसंबर 2026"

# Strings that identify the shell page, replaced for every generated page.
SHELL_TITLE = "लोन EMI कैलकुलेटर (Loan EMI Calculator) | Friendly Calculator"
SHELL_DESC = (
    "लोन EMI कैलकुलेटर — इस कैलकुलेटर में अपनी जानकारी भरकर तुरंत अनुमान देखें। "
    "आसान भाषा में सूत्र, उदाहरण और मान्यताएँ दी गई हैं।"
)
SHELL_OG_TITLE = "लोन EMI कैलकुलेटर | Friendly Calculator"
SHELL_TW_TITLE = "लोन EMI कैलकुलेटर"
SHELL_TW_DESC = "लोन की मासिक किस्त और कुल ब्याज हिंदी में calculate करें।"
SHELL_CANON = f"{SITE}/hi/calculators/loan-emi-calculator.html"
SHELL_EYEBROW = "वित्त कैलकुलेटर · हिंदी"
SHELL_H1 = "लोन EMI कैलकुलेटर"
SHELL_LEDE = (
    "लोन की राशि, ब्याज दर और अवधि के आधार पर मासिक किस्त, कुल ब्याज और कुल भुगतान का अनुमान लगाएँ।"
)


def field(fid: str, label: str, value: str, *, kind: str = "number", step: str = "1",
          minv: str | None = None, maxv: str | None = None, hint: str = "") -> str:
    attrs = [f'id="{fid}"', 'inputmode="decimal"' if kind == "number" else 'inputmode="numeric"',
             'type="number"', f'step="{step}"', f'value="{value}"']
    if minv is not None:
        attrs.append(f'min="{minv}"')
    if maxv is not None:
        attrs.append(f'max="{maxv}"')
    extra = f'<p class="muted" style="margin:4px 0 0;font-size:.85rem">{hint}</p>' if hint else ""
    return f'<div class="field"><label for="{fid}">{label}</label><input {" ".join(attrs)}/>{extra}</div>'


def select(fid: str, label: str, options: list[tuple[str, str]]) -> str:
    opts = "".join(
        f'<option value="{value}"{" selected" if i == 0 else ""}>{text}</option>'
        for i, (value, text) in enumerate(options)
    )
    return f'<div class="field"><label for="{fid}">{label}</label><select id="{fid}">{opts}</select></div>'


def result(rid: str, label: str) -> str:
    return f'<div class="result"><span>{label}</span><strong id="{rid}">—</strong></div>'


def faq_block(items: list[tuple[str, str]]) -> str:
    return "".join(
        f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in items
    )


def page_main(cfg: dict) -> str:
    fields = "".join(cfg["fields"])
    results = "".join(cfg["results"])
    notes = "".join(f"<li>{n}</li>" for n in cfg.get("notes", []))
    notes_html = (
        f'<section class="panel"><h2>ध्यान रखने योग्य बातें</h2><ul>{notes}</ul></section>'
        if notes else ""
    )
    return f"""<main class="wrap">
<section class="panel hi-formula-intro"><h2>गणना का सूत्र — संक्षेप में</h2><p>{cfg['formula_short']}</p></section>
<section aria-labelledby="form-title" class="panel"><h2 id="form-title">{cfg['form_title']}</h2>
<div class="fields">
{fields}
</div>
<div class="actions"><button class="btn" id="calculate" type="button">{cfg['button']}</button><button class="btn alt" id="reset" type="button">रीसेट</button></div><p aria-live="polite" class="error" id="error" role="alert"></p>
</section>
<section aria-live="polite" class="panel"><h2>आपका परिणाम</h2><div class="results">
{results}
</div><p class="muted" id="explain"></p></section>
<section class="panel"><h2>{cfg['formula_heading']}</h2><div class="formula"><strong>{cfg['formula_html']}</strong><p>{cfg['formula_note']}</p></div>
<h2>{cfg['example_heading']}</h2><p>{cfg['example']}</p></section>
{notes_html}
<section class="panel"><h2>{cfg['limits_heading']}</h2><p>{cfg['limits']}</p><p><a href="{SITE}/hi/index.html">हिंदी होमपेज</a> · <a href="{SITE}/calculators/{cfg['slug']}.html">इस कैलकुलेटर का अंग्रेज़ी संस्करण</a></p></section>
<section class="panel faq"><h2>अक्सर पूछे जाने वाले सवाल</h2>{faq_block(cfg['faq'])}</section>
</main>"""


def ld_blocks(cfg: dict) -> str:
    url = f"{SITE}/hi/calculators/{cfg['slug']}.html"
    web = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": cfg["h1"],
        "inLanguage": "hi",
        "url": url,
        "description": cfg["desc"],
        "isPartOf": {"@type": "WebSite", "name": "Friendly Calculator", "url": SITE},
        "dateModified": "2026-12-16",
    }
    faq = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {
                "@type": "Question",
                "name": q,
                "acceptedAnswer": {"@type": "Answer", "text": a},
            }
            for q, a in cfg["faq"]
        ],
    }
    app = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": cfg["h1"],
        "description": cfg["desc"],
        "url": url,
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "inLanguage": "hi",
        "offers": {"@type": "Offer", "price": "0", "priceCurrency": "INR"},
    }
    return "".join(
        '<script type="application/ld+json">'
        + json.dumps(obj, ensure_ascii=False)
        + "</script>\n"
        for obj in (web, faq, app)
    )


def page_script(cfg: dict) -> str:
    return "<script>\n(()=>{\n" + cfg["script"] + "\n})();\n</script>\n"


def build(cfg: dict, shell: str) -> str:
    url = f"{SITE}/hi/calculators/{cfg['slug']}.html"
    doc = shell
    doc = doc.replace(SHELL_TITLE, cfg["title"], 1)
    doc = doc.replace(SHELL_DESC, cfg["desc"])
    doc = doc.replace(SHELL_OG_TITLE, f"{cfg['h1']} | Friendly Calculator")
    doc = doc.replace(SHELL_TW_TITLE, cfg["h1"])
    doc = doc.replace(SHELL_TW_DESC, cfg["tweet"])
    doc = doc.replace(SHELL_CANON, url)
    # the shell's hreflang alternates point at the shell page; move them to this page
    doc = doc.replace(
        f"{SITE}/calculators/loan-emi-calculator.html",
        f"{SITE}/calculators/{cfg['slug']}.html",
    )
    doc = doc.replace(SHELL_EYEBROW, cfg["eyebrow"], 1)
    doc = doc.replace(f"<h1>{SHELL_H1}</h1>", f"<h1>{cfg['h1']}</h1>", 1)
    doc = doc.replace(SHELL_LEDE, cfg["lede"], 1)

    # drop the shell's structured data, main body and inline calculator script
    doc = re.sub(r'<script type="application/ld\+json">[\s\S]*?</script>\n?', "", doc)
    doc = re.sub(r"<main[\s\S]*?</main>", "", doc, count=1)
    doc = re.sub(r"<script>\n\(\(\)=>\{[\s\S]*?\}\)\(\);\n</script>\n?", "", doc, count=1)

    # re-insert in the shell's order: hero already present, main then scripts
    doc = doc.replace("<body>", "<body>", 1)
    doc = doc.replace("\n</body>", "\n" + page_main(cfg) + "\n" + page_script(cfg) + "</body>", 1)
    doc = doc.replace("</head>", ld_blocks(cfg) + "</head>", 1)
    doc = doc.replace("</body>", f"<!-- hi-page:{cfg['slug']} | reviewed {UPDATED} -->\n</body>", 1)
    return doc


CENTURY_WORDS = {
    1: "पहली", 2: "दूसरी", 3: "तीसरी", 4: "चौथी", 5: "पाँचवीं",
    6: "छठी", 7: "सातवीं", 8: "आठवीं", 9: "नौवीं", 10: "दसवीं",
}

PAGES: list[dict] = [
    {
        "slug": "century-calculator",
        "title": "शताब्दी कैलकुलेटर (Century Calculator) | Friendly Calculator",
        "desc": "कोई भी वर्ष डालकर देखें वह किस शताब्दी में है, साथ में उस शताब्दी का पहला और अंतिम वर्ष। ईसा पूर्व वर्षों की गणना भी शामिल।",
        "tweet": "वर्ष डालिए और शताब्दी तुरंत देखिए — पहला और अंतिम वर्ष के साथ।",
        "eyebrow": "इतिहास कैलकुलेटर · हिंदी",
        "h1": "शताब्दी कैलकुलेटर",
        "lede": "वर्ष दर्ज करें और देखें कि वह किस शताब्दी में पड़ता है, उस शताब्दी के पहले और अंतिम वर्ष के साथ।",
        "form_title": "वर्ष दर्ज करें",
        "button": "शताब्दी निकालें",
        "fields": [
            field("year", "वर्ष", "1857", minv="1", step="1", hint="सामान्य संख्या लिखें, जैसे 1857।"),
            select("era", "युग", [("CE", "ईस्वी (CE / AD)"), ("BCE", "ईसा पूर्व (BCE / BC)")]),
        ],
        "results": [result("century", "शताब्दी"), result("first", "पहला वर्ष"), result("last", "अंतिम वर्ष")],
        "formula_short": "शताब्दी = (वर्ष − 1) ÷ 100 का पूर्णांक भाग + 1। शताब्दी की गिनती वर्ष 1 से शुरू होती है।",
        "formula_heading": "शताब्दी निकालने का नियम",
        "formula_html": "शताब्दी = ⌊(वर्ष − 1) ÷ 100⌋ + 1",
        "formula_note": "शून्य वर्ष नहीं होता। वर्ष 100 पहली शताब्दी का अंतिम वर्ष है और 101 दूसरी शताब्दी का पहला। ईसा पूर्व वर्षों पर भी यही नियम लगता है, केवल दिशा उलटी होती है।",
        "example_heading": "उदाहरण",
        "example": "1857 के लिए: (1857 − 1) ÷ 100 = 18.56, इसलिए शताब्दी 18 + 1 = 19वीं शताब्दी ईस्वी, जो 1801 से 1900 तक चलती है। 300 ईसा पूर्व के लिए वही गणना तीसरी शताब्दी ईसा पूर्व देती है, जो 300 ई.पू. से 201 ई.पू. तक चलती है।",
        "limits_heading": "इस कैलकुलेटर की सीमाएँ",
        "limits": "यह पेज केवल शताब्दी और उसके वर्ष-सीमा बताता है। किसी घटना की सटीक तिथि, कैलेंडर सुधार (जूलियन या ग्रेगोरियन) और स्थानीय पंचांग के अनुसार बदल सकती है; ऐतिहासिक तिथियों के लिए प्रामाणिक स्रोत देखें।",
        "notes": [
            "1800 अठारहवीं शताब्दी का अंतिम वर्ष है; उन्नीसवीं शताब्दी 1801 से शुरू होती है।",
            "वर्ष 2000 बीसवीं शताब्दी में आता है और 2001 इक्कीसवीं शताब्दी का पहला वर्ष है।",
            "ईसा पूर्व की गिनती सामान्य युग की ओर बढ़ती है, इसलिए 300 ई.पू. और 201 ई.पू. एक ही शताब्दी में हैं, पर 200 ई.पू. नहीं।",
        ],
        "faq": [
            ("1800 अठारहवीं शताब्दी में है या उन्नीसवीं में?",
             "1800 अठारहवीं शताब्दी का अंतिम वर्ष है। उन्नीसवीं शताब्दी 1801 से शुरू होती है।"),
            ("क्या शून्य वर्ष होता है?",
             "नहीं। गिनती 1 ई.पू. से सीधे 1 ईस्वी पर आती है, बीच में कोई वर्ष नहीं। इसी कारण सूत्र में (वर्ष − 1) लगाया जाता है।"),
            ("2000 कौन-सी शताब्दी में आता है?",
             "2000 बीसवीं शताब्दी का अंतिम वर्ष है; इक्कीसवीं शताब्दी 2001 से शुरू होती है।"),
            ("क्या ईसा पूर्व के वर्षों के लिए भी यही सूत्र है?",
             "हाँ। वही अंकगणित लगता है, केवल शताब्दी की दिशा उलटी होती है — जैसे 300 ई.पू. तीसरी शताब्दी ईसा पूर्व में है।"),
        ],
        "script": """const WORDS=%s;
const num=(id)=>{const v=Number(document.getElementById(id).value);return Number.isFinite(v)?Math.floor(v):NaN;};
const calculate=()=>{const err=document.getElementById('error');const year=num('year');const era=document.getElementById('era').value;
 err.textContent='';
 if(!Number.isFinite(year)||year<1){err.textContent='वर्ष 1 या उससे बड़ी पूर्ण संख्या दर्ज करें।';return;}
 const c=Math.floor((year-1)/100)+1;
 const word=WORDS[c]||(c+'वीं');
 document.getElementById('century').textContent=word+' शताब्दी '+(era==='CE'?'ईस्वी':'ईसा पूर्व');
 if(era==='CE'){document.getElementById('first').textContent=String((c-1)*100+1)+' ईस्वी';document.getElementById('last').textContent=String(c*100)+' ईस्वी';}
 else{document.getElementById('first').textContent=String(c*100)+' ई.पू.';document.getElementById('last').textContent=String((c-1)*100+1)+' ई.पू.';}
 document.getElementById('explain').textContent=era==='CE'
   ?'वर्ष '+year+' ईस्वी में पड़ता है; शताब्दी की गिनती वर्ष 1 से होती है, इसलिए सूत्र में एक घटाया जाता है।'
   :'वर्ष '+year+' ईसा पूर्व में पड़ता है; शताब्दी की सीमा उलटी दिशा में दिखाई गई है।';};
document.getElementById('calculate').addEventListener('click',calculate);
document.getElementById('reset').addEventListener('click',()=>{document.getElementById('year').value='1857';document.getElementById('era').value='CE';calculate();});
document.getElementById('year').addEventListener('input',calculate);
document.getElementById('era').addEventListener('change',calculate);
calculate();""" % json.dumps(CENTURY_WORDS, ensure_ascii=False),
    },
    {
        "slug": "bce-ce-year-difference-calculator",
        "title": "ईसा पूर्व और ईस्वी वर्ष अंतर कैलकुलेटर | Friendly Calculator",
        "desc": "ईसा पूर्व और ईस्वी वर्षों के बीच का अंतर निकालें, बिना शून्य वर्ष वाली गलती के। दोनों युगों के बीच सही गणना।",
        "tweet": "3102 ई.पू. से 2026 ईस्वी तक का अंतर तुरंत देखें।",
        "eyebrow": "इतिहास कैलकुलेटर · हिंदी",
        "h1": "ईसा पूर्व और ईस्वी वर्ष अंतर कैलकुलेटर",
        "lede": "दो ऐतिहासिक वर्षों के बीच के वर्ष गिनें — ईसा पूर्व और ईस्वी की सीमा पार करते समय शून्य वर्ष की गलती के बिना।",
        "form_title": "दोनों वर्ष दर्ज करें",
        "button": "अंतर निकालें",
        "fields": [
            field("y1", "पहला वर्ष", "3102", minv="1", step="1", hint="1 या उससे बड़ी संख्या लिखें।"),
            select("e1", "पहला युग", [("BCE", "ईसा पूर्व (BCE / BC)"), ("CE", "ईस्वी (CE / AD)")]),
            field("y2", "दूसरा वर्ष", "2026", minv="1", step="1", hint="1 या उससे बड़ी संख्या लिखें।"),
            select("e2", "दूसरा युग", [("CE", "ईस्वी (CE / AD)"), ("BCE", "ईसा पूर्व (BCE / BC)")]),
        ],
        "results": [result("diff", "वर्षों का अंतर"), result("method", "लगाया गया नियम")],
        "formula_short": "एक ही युग में: अंतर = |वर्ष2 − वर्ष1|। अलग युगों में: अंतर = वर्ष1 + वर्ष2 − 1, क्योंकि शून्य वर्ष नहीं होता।",
        "formula_heading": "सूत्र और विधि",
        "formula_html": "एक युग: |वर्ष2 − वर्ष1| &nbsp;·&nbsp; अलग युग: वर्ष1 + वर्ष2 − 1",
        "formula_note": "यह वर्ष-स्तर की गणना है। 1582 ईस्वी से पहले की तिथियाँ जूलियन कैलेंडर की हैं, इसलिए दिन-स्तर की तुलना के लिए यह टूल पर्याप्त नहीं है।",
        "example_heading": "उदाहरण",
        "example": "3102 ईसा पूर्व से 2026 ईस्वी तक अंतर 5,127 वर्ष है (3102 + 2026 − 1), क्योंकि गिनती में अनुपस्थित शून्य वर्ष छूट जाता है।",
        "limits_heading": "महत्वपूर्ण सीमाएँ",
        "limits": "ऐतिहासिक कैलेंडर में अलग-अलग परंपराएँ और सुधार हैं: 1582 ईस्वी से पहले की तिथियाँ जूलियन हैं, हिजरी महीने चाँद देखकर शुरू होते हैं और विक्रम संवत का नया वर्ष मार्च-अप्रैल के बीच खिसकता है। इसलिए परिणाम को शैक्षिक अनुमान मानें और महत्वपूर्ण तिथि पंचांग या प्रामाणिक स्रोत से जाँचें।",
        "notes": [
            "शून्य वर्ष न होने के कारण 1 ई.पू. और 1 ईस्वी के बीच का अंतर 1 वर्ष है, 2 नहीं।",
            "यह टूल पूरी तिथि नहीं, केवल वर्ष लेता है।",
        ],
        "faq": [
            ("शून्य वर्ष क्यों नहीं है?",
             "ईसा पूर्व और ईस्वी की गिनती सीधे 1 ई.पू. से 1 ईस्वी पर जाती है, इसलिए दो अलग युगों के वर्षों का अंतर वर्ष1 + वर्ष2 − 1 होता है।"),
            ("क्या यह टूल पूरी तिथि के लिए है?",
             "नहीं — यह वर्ष स्तर पर काम करता है। 1582 ईस्वी से पहले जूलियन और ग्रेगोरियन कैलेंडर का अंतर दिन-स्तर की तुलना को प्रभावित करता है।"),
            ("क्या BCE और BC एक ही हैं?",
             "हाँ। BCE (Before Common Era) और BC एक ही अर्थ में हैं; इसी तरह CE और AD एक ही हैं।"),
        ],
        "script": """const calculate=()=>{const err=document.getElementById('error');const y1=Number(document.getElementById('y1').value);const y2=Number(document.getElementById('y2').value);const e1=document.getElementById('e1').value;const e2=document.getElementById('e2').value;
 err.textContent='';
 if(!Number.isFinite(y1)||!Number.isFinite(y2)||y1<1||y2<1){err.textContent='दोनों वर्ष 1 या उससे बड़ी पूर्ण संख्या होने चाहिए।';return;}
 const same=e1===e2;
 const diff=same?Math.abs(y2-y1):(y1+y2-1);
 document.getElementById('diff').textContent=new Intl.NumberFormat('hi-IN').format(diff)+' वर्ष';
 document.getElementById('method').textContent=same?'एक ही युग: |वर्ष2 − वर्ष1|':'अलग युग: वर्ष1 + वर्ष2 − 1';
 document.getElementById('explain').textContent=same
   ?'दोनों वर्ष एक ही युग में हैं, इसलिए सीधा अंतर लिया गया।'
   :'वर्ष ईसा पूर्व और ईस्वी के बीच हैं; शून्य वर्ष न होने के कारण एक घटाया गया।';};
document.getElementById('calculate').addEventListener('click',calculate);
document.getElementById('reset').addEventListener('click',()=>{document.getElementById('y1').value='3102';document.getElementById('e1').value='BCE';document.getElementById('y2').value='2026';document.getElementById('e2').value='CE';calculate();});
['y1','y2'].forEach(id=>document.getElementById(id).addEventListener('input',calculate));
['e1','e2'].forEach(id=>document.getElementById(id).addEventListener('change',calculate));
calculate();""",
    },
]


REQUIRED = ("title", "desc", "h1", "lede", "formula_short", "formula_html", "example", "faq", "script")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--slug", default=None)
    args = ap.parse_args()

    if not SHELL_PAGE.is_file():
        print(f"missing shell page: {SHELL_PAGE}", file=sys.stderr)
        return 1
    shell = SHELL_PAGE.read_text(encoding="utf-8")

    written = skipped = 0
    for cfg in PAGES:
        if args.slug and cfg["slug"] != args.slug:
            continue
        missing = [k for k in REQUIRED if not cfg.get(k)]
        if missing:
            print(f"  skip {cfg['slug']}: missing {', '.join(missing)}")
            skipped += 1
            continue
        doc = build(cfg, shell)
        if "loan-emi" in doc:
            print(f"  skip {cfg['slug']}: shell references survived", file=sys.stderr)
            skipped += 1
            continue
        out = ROOT / "hi" / "calculators" / f"{cfg['slug']}.html"
        written += 1
        print(f"  {cfg['slug']}: {len(doc)} bytes")
        if not args.dry_run:
            out.write_text(doc, encoding="utf-8")
    verb = "would write" if args.dry_run else "wrote"
    print(f"{verb} {written} Hindi pages | skipped: {skipped}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
