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
    extra = cfg.get("extra", [])
    extra_html = (
        "<section class=\"panel\"><h2>" + cfg.get("extra_heading", "आगे की बातें") + "</h2>"
        + "".join(f"<p>{par}</p>" for par in extra) + "</section>"
        if extra else ""
    )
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
{extra_html}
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
    # Mark the page as written in the locale language so the deploy-time locale
    # builder copies it instead of replacing it with an English redirect stub.
    if "data-fc-locale-content" not in doc[:400]:
        doc = doc.replace('<html lang="hi"', '<html lang="hi" data-fc-locale-content="native"', 1)
    doc = doc.replace(SHELL_TITLE, cfg["title"], 1)
    doc = doc.replace(SHELL_DESC, cfg["desc"])
    doc = doc.replace(SHELL_OG_TITLE, f"{cfg['h1']} | Friendly Calculator")
    doc = doc.replace(SHELL_TW_TITLE, cfg["h1"])
    doc = doc.replace(SHELL_TW_DESC, cfg["tweet"])
    doc = doc.replace(SHELL_CANON, url)
    # the shell's hreflang alternates point at the shell page; move them to this page
    en_slug = cfg.get("en_slug", cfg["slug"])
    if en_slug:
        doc = doc.replace(
            f"{SITE}/calculators/loan-emi-calculator.html",
            f"{SITE}/calculators/{en_slug}.html",
        )
    else:
        # no English twin: drop the English alternates rather than point them at a missing page
        doc = re.sub(r'<link[^>]*hreflang="(?:en|x-default)"[^>]*>\s*', "", doc)
        doc = doc.replace(
            f"{SITE}/calculators/loan-emi-calculator.html",
            f"{SITE}/hi/calculators/{cfg['slug']}.html",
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
    if en_slug != cfg["slug"]:
        if en_slug:
            doc = doc.replace(f"{SITE}/calculators/{cfg['slug']}.html", f"{SITE}/calculators/{en_slug}.html")
        else:
            doc = doc.replace(
                f'<a href="{SITE}/calculators/{cfg["slug"]}.html">इस कैलकुलेटर का अंग्रेज़ी संस्करण</a>',
                f'<a href="{SITE}/hi/">सभी हिंदी कैलकुलेटर</a>',
            )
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
    {
        "slug": "crypto-tax-india-calculator",
        "title": "क्रिप्टो टैक्स कैलकुलेटर भारत (Crypto Tax Calculator) | Friendly Calculator",
        "desc": "क्रिप्टो या VDA की बिक्री पर 30% फ्लैट टैक्स, 4% सेस और 1% TDS का अनुमान निकालें। भारत के VDA नियमों के अनुसार सरल गणना।",
        "tweet": "क्रिप्टो बेचने पर कितना टैक्स बनेगा — 30% और 1% TDS के साथ तुरंत देखें।",
        "eyebrow": "कर कैलकुलेटर · हिंदी",
        "h1": "क्रिप्टो टैक्स कैलकुलेटर (भारत)",
        "lede": "क्रिप्टो खरीद मूल्य और बिक्री मूल्य डालकर 30% फ्लैट टैक्स, सेस और 1% TDS का अनुमान देखें।",
        "form_title": "लेन-देन की जानकारी भरें",
        "button": "टैक्स निकालें",
        "fields": [
            field("buy", "खरीद मूल्य (₹)", "500000", minv="0", hint="जितने में खरीदा, कुल राशि।"),
            field("sell", "बिक्री मूल्य (₹)", "700000", minv="0", hint="जितने में बेचा, कुल राशि।"),
            field("fee", "फीस और गैस शुल्क (₹)", "2000", minv="0", hint="एक्सचेंज फीस, नेटवर्क शुल्क आदि।"),
        ],
        "results": [result("gain", "पूँजीगत लाभ"), result("tax", "30% टैक्स"), result("cess", "4% सेस"),
                    result("total", "कुल देय टैक्स"), result("tds", "1% TDS (बिक्री पर)"), result("net", "टैक्स के बाद हाथ में")],
        "formula_short": "लाभ = बिक्री मूल्य − खरीद मूल्य − फीस; टैक्स = लाभ का 30% + उस पर 4% सेस; TDS = बिक्री मूल्य का 1%।",
        "formula_heading": "गणना का नियम",
        "formula_html": "लाभ = बिक्री − खरीद − फीस &nbsp;·&nbsp; टैक्स = 30% × लाभ × 1.04 &nbsp;·&nbsp; TDS = 1% × बिक्री",
        "formula_note": "भारत में डिजिटल संपत्ति (VDA) की आय पर धारा 115BBH के तहत 30% फ्लैट दर लगती है। खरीद लागत के अलावा कोई कटौती नहीं मिलती और एक कॉइन का नुकसान दूसरे के लाभ से नहीं घटाया जा सकता। बिक्री पर 1% TDS कटता है, जो आयकर रिटर्न में जमा के रूप में समायोजित होता है।",
        "example_heading": "उदाहरण",
        "example": "₹5,00,000 में खरीदा और ₹7,00,000 में बेचा, फीस ₹2,000: लाभ ₹1,98,000, टैक्स 30% = ₹59,400, सेस ₹2,376, कुल ₹61,776। बिक्री पर 1% TDS ₹7,000 कटेगा, जो रिटर्न में समायोजित हो जाएगा।",
        "limits_heading": "सीमाएँ और सावधानी",
        "limits": "यह अनुमान सामान्य VDA नियमों पर आधारित है और इसमें सरचार्ज, विदेशी लेन-देन, माइनिंग आय या किसी विशेष स्थिति को शामिल नहीं किया गया। दरें और नियम बदल सकते हैं, इसलिए असली रिटर्न भरने से पहले आयकर पोर्टल या अपने CA से पुष्टि करें।",
        "notes": [
            "घाटे को दूसरे कॉइन के लाभ से या किसी अन्य आय से समायोजित नहीं किया जा सकता।",
            "TDS कोई अतिरिक्त कर नहीं है — यह पहले से कटा हुआ टैक्स है।",
            "हर बिक्री का हिसाब अलग रखें, क्योंकि लागत उसी कॉइन की खरीद से जुड़ती है।",
        ],
        "faq": [
            ("क्या क्रिप्टो पर 30% के अलावा कुछ लगता है?",
             "30% पर 4% स्वास्थ्य और शिक्षा उपकर लगता है, यानी प्रभावी दर 31.2%। सरचार्ज की गणना अलग होती है और यहाँ शामिल नहीं है।"),
            ("क्या घाटे का समायोजन हो सकता है?",
             "VDA के नुकसान को किसी भी अन्य आय से समायोजित नहीं किया जा सकता। केवल उसी लाभदायक लेन-देन की खरीद लागत घटाई जा सकती है।"),
            ("1% TDS कौन काटता है?",
             "बिक्री की राशि पर 1% TDS कटता है और यह आपके टैक्स खाते में जमा दिखता है, जिसे रिटर्न में समायोजित किया जाता है।"),
            ("क्या फीस घटाई जा सकती है?",
             "व्यवहार में केवल अधिग्रहण लागत (खरीद मूल्य) की कटौती स्पष्ट है; फीस और गैस शुल्क को लेकर व्याख्या बदल सकती है, इसलिए CA से पुष्टि करें।"),
        ],
        "script": """const fmt=(v)=>new Intl.NumberFormat('hi-IN',{maximumFractionDigits:0}).format(Math.round(v));
const n=(id)=>{const v=Number(document.getElementById(id).value);return Number.isFinite(v)&&v>=0?v:NaN;};
const calculate=()=>{const err=document.getElementById('error');const buy=n('buy');const sell=n('sell');const fee=n('fee');
 err.textContent='';
 if(!Number.isFinite(buy)||!Number.isFinite(sell)||!Number.isFinite(fee)){err.textContent='तीनों राशियाँ 0 या उससे बड़ी संख्या में भरें।';return;}
 const gain=sell-buy-fee;
 const tax=gain>0?gain*0.30:0;
 const cess=tax*0.04;
 const total=tax+cess;
 const tds=sell*0.01;
 document.getElementById('gain').textContent='₹'+fmt(gain);
 document.getElementById('tax').textContent='₹'+fmt(tax);
 document.getElementById('cess').textContent='₹'+fmt(cess);
 document.getElementById('total').textContent='₹'+fmt(total);
 document.getElementById('tds').textContent='₹'+fmt(tds);
 document.getElementById('net').textContent='₹'+fmt(sell-fee-total);
 document.getElementById('explain').textContent=gain>0
   ?'लाभ पर 30% टैक्स और उस पर 4% सेस लगाया गया है; TDS पहले से कटा टैक्स माना गया है, इसलिए उसे दोबारा नहीं जोड़ा गया।'
   :'इस लेन-देन में लाभ नहीं है, इसलिए टैक्स शून्य दिखाया गया है — पर इस नुकसान को दूसरी आय से नहीं घटाया जा सकता।';};
document.getElementById('calculate').addEventListener('click',calculate);
document.getElementById('reset').addEventListener('click',()=>{document.getElementById('buy').value='500000';document.getElementById('sell').value='700000';document.getElementById('fee').value='2000';calculate();});
['buy','sell','fee'].forEach(id=>document.getElementById(id).addEventListener('input',calculate));
calculate();""",
    },
    {
        "slug": "crypto-dca-calculator",
        "title": "क्रिप्टो DCA कैलकुलेटर (Crypto DCA Calculator) | Friendly Calculator",
        "desc": "हर महीने एक तय राशि निवेश करने पर कुल यूनिट, औसत लागत और मुनाफ़े का अनुमान देखें। बढ़ती और गिरती कीमत दोनों की स्थिति में।",
        "tweet": "हर महीने एक तय निवेश पर औसत लागत और मुनाफ़ा तुरंत देखें।",
        "eyebrow": "निवेश कैलकुलेटर · हिंदी",
        "h1": "क्रिप्टो DCA कैलकुलेटर",
        "lede": "मासिक निवेश राशि, अवधि और कीमत के रुख से देखें कि औसत लागत क्या बनेगी और मुनाफ़ा कितना होगा।",
        "form_title": "निवेश की योजना भरें",
        "button": "औसत लागत निकालें",
        "fields": [
            field("amount", "हर महीने निवेश (₹)", "10000", minv="1", hint="DCA में हर महीने समान राशि।"),
            field("months", "कितने महीने", "12", minv="1", step="1"),
            field("price", "शुरुआती कीमत (₹ प्रति यूनिट)", "2500000", minv="0.01", step="0.01"),
            field("change", "हर महीने कीमत में बदलाव (%)", "5", step="0.01", hint="गिरावट के लिए ऋणात्मक संख्या, जैसे -4."),
        ],
        "results": [result("invested", "कुल निवेश"), result("units", "कुल यूनिट"), result("avg", "औसत लागत"),
                    result("last", "अंतिम कीमत"), result("value", "अंतिम मूल्य"), result("pnl", "मुनाफ़ा / नुकसान"), result("ret", "कुल रिटर्न")],
        "formula_short": "हर महीने यूनिट = राशि ÷ उस महीने की कीमत; औसत लागत = कुल निवेश ÷ कुल यूनिट; अंतिम मूल्य = कुल यूनिट × अंतिम कीमत।",
        "formula_heading": "DCA की गणना",
        "formula_html": "कीमत<sub>महीना</sub> = शुरुआती कीमत × (1 + बदलाव)<sup>महीना−1</sup> &nbsp;·&nbsp; औसत लागत = कुल निवेश ÷ कुल यूनिट",
        "formula_note": "यह मॉडल मानता है कि कीमत हर महीने एक ही प्रतिशत से बदलती है और हर बार पूरी राशि उसी दिन निवेश हो जाती है। असली बाज़ार में कीमत ऊपर-नीचे दोनों दिशाओं में चलती है, इसलिए यह केवल योजना बनाने का अनुमान है।",
        "example_heading": "उदाहरण",
        "example": "₹10,000 प्रति माह, 12 महीने, शुरुआती कीमत ₹25,00,000 और हर महीने 5% बढ़त: कुल निवेश ₹1,20,000, औसत लागत शुरुआती कीमत से अधिक बैठेगी क्योंकि बाद की खरीदें महँगी हुईं। कीमत गिरती हो तो इसका उल्टा होता है — औसत लागत नीचे आती है।",
        "limits_heading": "सीमाएँ",
        "limits": "यहाँ फीस, टैक्स, स्लिपेज और बाज़ार की असली अस्थिरता शामिल नहीं है। DCA का लाभ गिरावट में दिखता है, पर यह निवेश के जोखिम को खत्म नहीं करता; राशि अपनी जोखिम क्षमता के अनुसार तय करें।",
        "notes": [
            "कीमत बढ़ने पर DCA की औसत लागत अक्सर एक बार में निवेश करने से ऊँची बैठती है।",
            "कीमत गिरने पर औसत लागत नीचे आती है, पर कुल मूल्य भी घटता है।",
            "बदलाव में ऋणात्मक मान डालकर गिरावट की स्थिति भी देख सकते हैं।",
        ],
        "faq": [
            ("DCA क्या है?",
             "Dollar Cost Averaging का मतलब है हर महीने एक तय राशि निवेश करना, चाहे कीमत ऊपर हो या नीचे। इससे औसत खरीद लागत बाज़ार के उतार-चढ़ाव में बराबर हो जाती है।"),
            ("क्या DCA में मुनाफ़ा पक्का होता है?",
             "नहीं। DCA केवल खरीद का तरीका है; अंतिम मुनाफ़ा इस बात पर निर्भर है कि कीमत आगे किस दिशा में जाती है।"),
            ("औसत लागत अंतिम कीमत से कम क्यों दिखती है?",
             "क्योंकि शुरुआती महीनों में सस्ते दाम पर यूनिट खरीदी गईं और अंतिम कीमत उनसे ऊपर है; गिरती कीमत वाली स्थिति में यह उलटा हो सकता है।"),
            ("फीस को कहाँ जोड़ें?",
             "यह कैलकुलेटर फीस नहीं जोड़ता। हर खरीद पर लगने वाली फीस को मासिक राशि से घटाकर शुद्ध निवेश मानें।"),
        ],
        "script": """const fmt=(v)=>new Intl.NumberFormat('hi-IN',{maximumFractionDigits:2}).format(v);
const money=(v)=>'₹'+fmt(v);
const calculate=()=>{const err=document.getElementById('error');
 const amount=Number(document.getElementById('amount').value);
 const months=Math.floor(Number(document.getElementById('months').value));
 const price=Number(document.getElementById('price').value);
 const change=Number(document.getElementById('change').value);
 err.textContent='';
 if(!Number.isFinite(amount)||amount<=0){err.textContent='मासिक निवेश 0 से बड़ा होना चाहिए।';return;}
 if(!Number.isFinite(months)||months<1||months>600){err.textContent='महीनों की संख्या 1 से 600 के बीच रखें।';return;}
 if(!Number.isFinite(price)||price<=0){err.textContent='शुरुआती कीमत 0 से बड़ी होनी चाहिए।';return;}
 if(!Number.isFinite(change)||change<=-100){err.textContent='मासिक बदलाव -100% से अधिक होना चाहिए।';return;}
 const r=change/100;
 let units=0,invested=0;
 for(let m=0;m<months;m++){const p=price*Math.pow(1+r,m);units+=amount/p;invested+=amount;}
 const avg=invested/units;
 const last=price*Math.pow(1+r,months);
 const value=units*last;
 const pnl=value-invested;
 document.getElementById('invested').textContent=money(invested);
 document.getElementById('units').textContent=fmt(units);
 document.getElementById('avg').textContent=money(avg);
 document.getElementById('last').textContent=money(last);
 document.getElementById('value').textContent=money(value);
 document.getElementById('pnl').textContent=(pnl>=0?'+':'-')+money(Math.abs(pnl));
 document.getElementById('ret').textContent=fmt((pnl/invested)*100)+'%';
 document.getElementById('explain').textContent='औसत लागत '+money(avg)+' बैठी; अंतिम कीमत उससे '+(last>=avg?'ऊपर':'नीचे')+' है।';};
document.getElementById('calculate').addEventListener('click',calculate);
document.getElementById('reset').addEventListener('click',()=>{document.getElementById('amount').value='10000';document.getElementById('months').value='12';document.getElementById('price').value='2500000';document.getElementById('change').value='5';calculate();});
['amount','months','price','change'].forEach(id=>document.getElementById(id).addEventListener('input',calculate));
calculate();""",
    },
    {
        "slug": "recurring-deposit-calculator",
        "title": "आवर्ती जमा कैलकुलेटर (RD Calculator) | Friendly Calculator",
        "desc": "हर महीने की आरडी किस्त पर मैच्योरिटी राशि और कुल ब्याज का अनुमान निकालें। तिमाही चक्रवृद्धि के साथ।",
        "tweet": "मासिक RD किस्त से मैच्योरिटी और ब्याज तुरंत देखें।",
        "eyebrow": "बचत कैलकुलेटर · हिंदी",
        "h1": "आवर्ती जमा (RD) कैलकुलेटर",
        "lede": "मासिक किस्त, ब्याज दर और अवधि डालकर देखें कि मैच्योरिटी पर कितनी राशि मिलेगी और उसमें कितना ब्याज है।",
        "form_title": "RD की जानकारी भरें",
        "button": "मैच्योरिटी निकालें",
        "fields": [
            field("monthly", "मासिक जमा (₹)", "5000", minv="1", hint="हर महीने जमा होने वाली राशि।"),
            field("rate", "ब्याज दर (% वार्षिक)", "7", minv="0", step="0.01"),
            field("months", "अवधि (महीने)", "12", minv="1", step="1", hint="जैसे 12, 24, 36 महीने।"),
        ],
        "results": [result("maturity", "मैच्योरिटी राशि"), result("deposited", "कुल जमा"), result("interest", "कुल ब्याज")],
        "formula_short": "बैंक तिमाही चक्रवृद्धि लगाते हैं। पहले मासिक दर = (1 + दर ÷ 400)^(1/3) − 1, फिर मैच्योरिटी = किस्त × [((1 + मासिक दर)^महीने − 1) ÷ मासिक दर] × (1 + मासिक दर)।",
        "formula_heading": "ब्याज की गणना कैसे होती है",
        "formula_html": "मासिक दर = (1 + r/400)<sup>1/3</sup> − 1 &nbsp;·&nbsp; M = P × [((1+i)<sup>n</sup> − 1) ÷ i] × (1+i)",
        "formula_note": "बैंक हर तिमाही में ब्याज जोड़ते हैं, इसलिए सीधे वार्षिक दर से भाग देने पर मैच्योरिटी थोड़ी कम दिखती है। यहाँ तिमाही चक्रवृद्धि को मासिक स्तर पर बदलकर गणना की गई है।",
        "example_heading": "उदाहरण",
        "example": "₹5,000 प्रति माह, 7% वार्षिक दर, 12 महीने: कुल जमा ₹60,000 और मैच्योरिटी लगभग ₹62,311, यानी ब्याज करीब ₹2,311। अवधि बढ़ाने पर ब्याज तेज़ी से बढ़ता है क्योंकि पुरानी किस्तों पर भी चक्रवृद्धि मिलती रहती है।",
        "limits_heading": "सीमाएँ",
        "limits": "यह अनुमान है; बैंक की वास्तविक गणना, जमा की तारीख, टीडीएस (ब्याज ₹40,000 से अधिक होने पर) और समय से पहले निकासी के नियम बदल सकते हैं। निकासी से पहले बैंक का RD सर्टिफिकेट देखें।",
        "notes": [
            "ब्याज ₹40,000 (वरिष्ठ नागरिक के लिए ₹50,000) से अधिक होने पर 10% TDS कट सकता है।",
            "समय से पहले बंद करने पर ब्याज दर कम लगाई जा सकती है।",
            "छोटी अवधि में ब्याज का असर कम दिखता है; लंबी अवधि में चक्रवृद्धि का फायदा बढ़ता है।",
        ],
        "faq": [
            ("RD में ब्याज कैसे जुड़ता है?",
             "आम तौर पर तिमाही चक्रवृद्धि में — हर तीन महीने में जमा राशि पर ब्याज जोड़ा जाता है, और अगली तिमाही में उस ब्याज पर भी ब्याज मिलता है।"),
            ("क्या मैच्योरिटी राशि पर टैक्स लगता है?",
             "ब्याज आपकी आय में जुड़ता है और स्लैब के अनुसार कर योग्य है; बैंक सीमा से अधिक ब्याज पर TDS भी काट सकता है।"),
            ("क्या यह सूत्र सभी बैंकों के लिए सही है?",
             "गणना का तरीका लगभग एक जैसा है, पर कुछ बैंक मासिक या तिमाही चक्रवृद्धि अलग तरह से लगाते हैं; अंतर आम तौर पर कुछ सौ रुपये तक ही होता है।"),
            ("RD और FD में क्या अंतर है?",
             "FD में एक बार में राशि जमा होती है, RD में हर महीने। इसलिए RD में चक्रवृद्धि का लाभ कम अवधि तक मिलता है, पर बचत की आदत बनती है।"),
        ],
        "script": """const fmt=(v)=>new Intl.NumberFormat('hi-IN',{maximumFractionDigits:0}).format(Math.round(v));
const calculate=()=>{const err=document.getElementById('error');
 const P=Number(document.getElementById('monthly').value);
 const rate=Number(document.getElementById('rate').value);
 const n=Math.floor(Number(document.getElementById('months').value));
 err.textContent='';
 if(!Number.isFinite(P)||P<=0){err.textContent='मासिक जमा 0 से बड़ी होनी चाहिए।';return;}
 if(!Number.isFinite(rate)||rate<0){err.textContent='ब्याज दर 0 या उससे अधिक भरें।';return;}
 if(!Number.isFinite(n)||n<1||n>600){err.textContent='अवधि 1 से 600 महीनों के बीच रखें।';return;}
 const i=Math.pow(1+rate/400,1/3)-1;
 const maturity=i===0?P*n:P*((Math.pow(1+i,n)-1)/i)*(1+i);
 const deposited=P*n;
 document.getElementById('maturity').textContent='₹'+fmt(maturity);
 document.getElementById('deposited').textContent='₹'+fmt(deposited);
 document.getElementById('interest').textContent='₹'+fmt(maturity-deposited);
 document.getElementById('explain').textContent='तिमाही चक्रवृद्धि को मासिक दर '+ (i*100).toFixed(4) +'% में बदलकर गणना की गई है।';};
document.getElementById('calculate').addEventListener('click',calculate);
document.getElementById('reset').addEventListener('click',()=>{document.getElementById('monthly').value='5000';document.getElementById('rate').value='7';document.getElementById('months').value='12';calculate();});
['monthly','rate','months'].forEach(id=>document.getElementById(id).addEventListener('input',calculate));
calculate();""",
    },
    {
        "slug": "marks-percentage-calculator",
        "title": "अंक प्रतिशत कैलकुलेटर (Marks Percentage Calculator) | Friendly Calculator",
        "desc": "प्राप्त अंक और कुल अंक डालकर प्रतिशत और ग्रेड तुरंत निकालें। परीक्षा परिणाम का सरल हिंदी कैलकुलेटर।",
        "tweet": "प्राप्त अंकों से प्रतिशत और ग्रेड एक सेकंड में निकालें।",
        "eyebrow": "शिक्षा कैलकुलेटर · हिंदी",
        "h1": "अंक प्रतिशत कैलकुलेटर",
        "lede": "प्राप्त अंक और अधिकतम अंक भरकर प्रतिशत, ग्रेड और पास/फेल की स्थिति देखें।",
        "form_title": "अंक भरें",
        "button": "प्रतिशत निकालें",
        "fields": [
            field("obtained", "प्राप्त अंक", "425", minv="0", step="0.01", hint="कुल प्राप्त अंक।"),
            field("total", "अधिकतम अंक", "500", minv="1", step="0.01", hint="पूरे पेपर के अधिकतम अंक।"),
        ],
        "results": [result("pct", "प्रतिशत"), result("grade", "ग्रेड"), result("status", "स्थिति")],
        "formula_short": "प्रतिशत = (प्राप्त अंक ÷ अधिकतम अंक) × 100।",
        "formula_heading": "प्रतिशत का सूत्र",
        "formula_html": "प्रतिशत = (प्राप्त ÷ अधिकतम) × 100",
        "formula_note": "यह साधारण प्रतिशत है। जिन बोर्डों में ग्रेड पॉइंट या सापेक्ष ग्रेडिंग होती है, वहाँ अंतिम प्रतिशत थोड़ा बदल सकता है।",
        "example_heading": "उदाहरण",
        "example": "500 में से 425 अंक: (425 ÷ 500) × 100 = 85%, जो ग्रेड A2 की सीमा में आता है।",
        "limits_heading": "सीमाएँ",
        "limits": "ग्रेड सीमाएँ बोर्ड और विश्वविद्यालय के अनुसार अलग होती हैं। यहाँ दिखाया ग्रेड केवल संकेत है — अंतिम प्रमाणपत्र के लिए अपने बोर्ड का नियम देखें।",
        "notes": [
            "कुछ बोर्ड प्रत्येक विषय में न्यूनतम अंक भी अनिवार्य रखते हैं।",
            "प्रतिशत में दशमलव दो जगह तक दिखाया जाता है।",
            "यदि अंक भारित हैं तो पहले भार के अनुसार जोड़ें, फिर प्रतिशत निकालें।",
            "प्रतिशत निकालते समय देखें कि सभी विषयों के पूर्णांक एक जैसे हैं या नहीं। अगर किसी विषय में 100 में से और किसी में 50 में से अंक हैं, तो सीधे जोड़कर प्रतिशत निकालने से परिणाम गलत आएगा; पहले सभी को एक ही आधार पर लाएँ।",
            "प्रैक्टिकल और प्रोजेक्ट के अंक अलग भारांक पर हो सकते हैं, इसलिए अंतिम प्रतिशत के लिए भारांक के अनुसार गणना करें, साधारण औसत से नहीं।",
        ],
        "faq": [
            ("प्रतिशत कैसे निकालते हैं?",
             "प्राप्त अंकों को अधिकतम अंकों से भाग दें और 100 से गुणा करें। जैसे 425 ÷ 500 × 100 = 85%."),
            ("33% से कम होने पर क्या होता है?",
             "अधिकांश बोर्डों में 33% से कम अंक फेल माने जाते हैं, पर कुछ में विषय-वार न्यूनतम अंक का नियम भी होता है।"),
            ("क्या ग्रेड और प्रतिशत एक ही हैं?",
             "नहीं। ग्रेड एक श्रेणी है जो प्रतिशत की सीमा से तय होती है, इसलिए दो अलग प्रतिशत कभी एक ही ग्रेड में आ सकते हैं।"),
            ("CGPA को प्रतिशत में कैसे बदलें?",
             "कई विश्वविद्यालय CGPA × 9.5 से प्रतिशत निकालते हैं, पर यह नियम सभी जगह एक जैसा नहीं है — अपने विश्वविद्यालय का फॉर्मूला देखें।"),
        ],
        "script": """const fmt=(v)=>new Intl.NumberFormat('hi-IN',{maximumFractionDigits:2}).format(v);
const calculate=()=>{const err=document.getElementById('error');
 const ob=Number(document.getElementById('obtained').value);
 const total=Number(document.getElementById('total').value);
 err.textContent='';
 if(!Number.isFinite(ob)||ob<0){err.textContent='प्राप्त अंक 0 या उससे अधिक भरें।';return;}
 if(!Number.isFinite(total)||total<=0){err.textContent='अधिकतम अंक 0 से बड़े होने चाहिए।';return;}
 if(ob>total){err.textContent='प्राप्त अंक अधिकतम अंक से अधिक नहीं हो सकते।';return;}
 const pct=(ob/total)*100;
 let grade='E',status='फेल';
 if(pct>=91){grade='A1';status='पास';}
 else if(pct>=81){grade='A2';status='पास';}
 else if(pct>=71){grade='B1';status='पास';}
 else if(pct>=61){grade='B2';status='पास';}
 else if(pct>=51){grade='C1';status='पास';}
 else if(pct>=41){grade='C2';status='पास';}
 else if(pct>=33){grade='D';status='पास';}
 document.getElementById('pct').textContent=fmt(pct)+'%';
 document.getElementById('grade').textContent=grade;
 document.getElementById('status').textContent=status;
 document.getElementById('explain').textContent='ग्रेड सीमाएँ CBSE शैली पर आधारित संकेत हैं; अपने बोर्ड का नियम अलग हो सकता है।';};
document.getElementById('calculate').addEventListener('click',calculate);
document.getElementById('reset').addEventListener('click',()=>{document.getElementById('obtained').value='425';document.getElementById('total').value='500';calculate();});
['obtained','total'].forEach(id=>document.getElementById(id).addEventListener('input',calculate));
calculate();""",
    },
    {
        "slug": "sgpa-calculator",
        "title": "SGPA कैलकुलेटर (SGPA Calculator) | Friendly Calculator",
        "desc": "विषयों के क्रेडिट और ग्रेड पॉइंट डालकर SGPA और अनुमानित प्रतिशत निकालें। सेमेस्टर परिणाम के लिए आसान कैलकुलेटर।",
        "tweet": "क्रेडिट और ग्रेड पॉइंट से SGPA और प्रतिशत तुरंत निकालें।",
        "eyebrow": "शिक्षा कैलकुलेटर · हिंदी",
        "h1": "SGPA कैलकुलेटर",
        "lede": "हर विषय के क्रेडिट और ग्रेड पॉइंट भरें — SGPA और उसका अनुमानित प्रतिशत तुरंत दिखेगा।",
        "form_title": "विषय-वार क्रेडिट और ग्रेड पॉइंट",
        "button": "SGPA निकालें",
        "fields": [
            field("c1", "विषय 1 के क्रेडिट", "4", minv="0", step="0.5"),
            select("g1", "विषय 1 का ग्रेड पॉइंट", [("10","10"),("9","9"),("8","8"),("7","7"),("6","6"),("5","5"),("4","4"),("0","0")]),
            field("c2", "विषय 2 के क्रेडिट", "4", minv="0", step="0.5"),
            select("g2", "विषय 2 का ग्रेड पॉइंट", [("9","9"),("10","10"),("8","8"),("7","7"),("6","6"),("5","5"),("4","4"),("0","0")]),
            field("c3", "विषय 3 के क्रेडिट", "3", minv="0", step="0.5"),
            select("g3", "विषय 3 का ग्रेड पॉइंट", [("8","8"),("10","10"),("9","9"),("7","7"),("6","6"),("5","5"),("4","4"),("0","0")]),
            field("c4", "विषय 4 के क्रेडिट", "3", minv="0", step="0.5"),
            select("g4", "विषय 4 का ग्रेड पॉइंट", [("8","8"),("10","10"),("9","9"),("7","7"),("6","6"),("5","5"),("4","4"),("0","0")]),
            field("c5", "विषय 5 के क्रेडिट", "2", minv="0", step="0.5"),
            select("g5", "विषय 5 का ग्रेड पॉइंट", [("7","7"),("10","10"),("9","9"),("8","8"),("6","6"),("5","5"),("4","4"),("0","0")]),
            field("c6", "विषय 6 के क्रेडिट", "0", minv="0", step="0.5", hint="खाली विषय का क्रेडिट 0 रखें।"),
            select("g6", "विषय 6 का ग्रेड पॉइंट", [("0","लागू नहीं"),("10","10"),("9","9"),("8","8"),("7","7"),("6","6"),("5","5"),("4","4")]),
        ],
        "results": [result("credits", "कुल क्रेडिट"), result("points", "कुल ग्रेड पॉइंट × क्रेडिट"), result("sgpa", "SGPA"), result("pct", "अनुमानित प्रतिशत")],
        "formula_short": "SGPA = Σ(क्रेडिट × ग्रेड पॉइंट) ÷ Σ क्रेडिट। अनुमानित प्रतिशत = (SGPA − 0.75) × 10।",
        "formula_heading": "SGPA का सूत्र",
        "formula_html": "SGPA = Σ (C<sub>i</sub> × G<sub>i</sub>) ÷ Σ C<sub>i</sub>",
        "formula_note": "प्रतिशत में बदलने का सूत्र (SGPA − 0.75) × 10 कई विश्वविद्यालयों में प्रचलित है, पर सभी जगह लागू नहीं होता। अपने विश्वविद्यालय की परीक्षा नियमावली देखें।",
        "example_heading": "उदाहरण",
        "example": "क्रेडिट 4, 4, 3, 3, 2 और ग्रेड पॉइंट 10, 9, 8, 8, 7: कुल क्रेडिट 16 और कुल भार 40 + 36 + 24 + 24 + 14 = 138, इसलिए SGPA 138 ÷ 16 = 8.63।",
        "limits_heading": "सीमाएँ",
        "limits": "यह कैलकुलेटर केवल आपके भरे हुए क्रेडिट और ग्रेड पॉइंट पर काम करता है। विश्वविद्यालय अपने ग्रेड पॉइंट पैमाने (10, 7 या 4) और क्रेडिट भार अलग रख सकते हैं, इसलिए अंतिम परिणाम अपनी मार्कशीट से मिलाएँ।",
        "notes": [
            "जिस विषय का क्रेडिट 0 है, वह SGPA में नहीं जुड़ता।",
            "कुछ विश्वविद्यालय प्रैक्टिकल और थ्योरी का ग्रेड पॉइंट अलग जोड़ते हैं।",
            "SGPA सेमेस्टर का होता है; CGPA सभी सेमेस्टर के क्रेडिट-भार का औसत होता है।",
        ],
        "faq": [
            ("SGPA और CGPA में क्या अंतर है?",
             "SGPA एक सेमेस्टर के क्रेडिट-भारित औसत अंक को कहते हैं, जबकि CGPA सभी सेमेस्टर का कुल क्रेडिट-भारित औसत होता है।"),
            ("SGPA को प्रतिशत में कैसे बदलें?",
             "आम सूत्र (SGPA − 0.75) × 10 है, जैसे SGPA 8.63 का अर्थ लगभग 78.8%। पर यह सूत्र विश्वविद्यालय के अनुसार बदलता है।"),
            ("क्या कम क्रेडिट वाले विषय का असर कम होता है?",
             "हाँ। SGPA में हर विषय अपने क्रेडिट के अनुपात में जुड़ता है, इसलिए अधिक क्रेडिट वाले विषय का असर अधिक होता है।"),
            ("ग्रेड पॉइंट 0 का क्या मतलब है?",
             "ग्रेड पॉइंट 0 आम तौर पर फेल या अनुपस्थित दर्शाता है और वह विषय क्रेडिट के साथ SGPA को नीचे खींचता है।"),
        ],
        "script": """const fmt=(v)=>new Intl.NumberFormat('hi-IN',{maximumFractionDigits:2}).format(v);
const calculate=()=>{const err=document.getElementById('error');
 let credits=0,weighted=0;
 for(let k=1;k<=6;k++){
   const c=Number(document.getElementById('c'+k).value);
   const g=Number(document.getElementById('g'+k).value);
   if(!Number.isFinite(c)||c<0){err.textContent='क्रेडिट 0 या उससे अधिक भरें।';return;}
   credits+=c; weighted+=c*g;
 }
 err.textContent='';
 if(credits<=0){err.textContent='कम से कम एक विषय का क्रेडिट 0 से अधिक भरें।';return;}
 const sgpa=weighted/credits;
 const pct=(sgpa-0.75)*10;
 document.getElementById('credits').textContent=fmt(credits);
 document.getElementById('points').textContent=fmt(weighted);
 document.getElementById('sgpa').textContent=fmt(sgpa);
 document.getElementById('pct').textContent=(pct>0?fmt(pct):'0')+'%';
 document.getElementById('explain').textContent='SGPA कुल क्रेडिट '+fmt(credits)+' पर भारित औसत है; प्रतिशत केवल अनुमान है।';};
document.getElementById('calculate').addEventListener('click',calculate);
document.getElementById('reset').addEventListener('click',()=>{const d={c1:'4',g1:'10',c2:'4',g2:'9',c3:'3',g3:'8',c4:'3',g4:'8',c5:'2',g5:'7',c6:'0',g6:'0'};for(const k in d){document.getElementById(k).value=d[k];}calculate();});
for(let k=1;k<=6;k++){document.getElementById('c'+k).addEventListener('input',calculate);document.getElementById('g'+k).addEventListener('change',calculate);}
calculate();""",
    },
    {
        "slug": "tax-harvesting-calculator",
        "title": "टैक्स हार्वेस्टिंग कैलकुलेटर | Tax Harvesting Calculator | Friendly Calculator",
        "desc": "शेयर या म्यूचुअल फंड में लाभ पर लगने वाला टैक्स और छूट सीमा का उपयोग देखें, ताकि टैक्स हार्वेस्टिंग की योजना बन सके।",
        "tweet": "पूँजीगत लाभ पर टैक्स और बची छूट सीमा एक साथ देखें।",
        "eyebrow": "कर कैलकुलेटर · हिंदी",
        "h1": "टैक्स हार्वेस्टिंग कैलकुलेटर",
        "lede": "खरीद मूल्य, मौजूदा मूल्य और अब तक इस्तेमाल छूट भरकर देखें कि बिक्री पर कितना टैक्स बनेगा।",
        "form_title": "निवेश की जानकारी भरें",
        "button": "टैक्स निकालें",
        "fields": [
            field("buy", "खरीद मूल्य (₹)", "500000", minv="0"),
            field("now", "आज का मूल्य (₹)", "650000", minv="0"),
            field("limit", "छूट सीमा (₹)", "125000", minv="0", hint="इक्विटी LTCG की वार्षिक छूट सीमा डालें।"),
            field("used", "अब तक इस्तेमाल छूट (₹)", "0", minv="0"),
            field("ltcg", "LTCG दर (%)", "12.5", minv="0", step="0.01"),
            field("stcg", "STCG दर (%)", "20", minv="0", step="0.01"),
            select("hold", "होल्डिंग अवधि", [("long", "12 महीने से अधिक"), ("short", "12 महीने या कम")]),
        ],
        "results": [result("gain", "पूँजीगत लाभ"), result("left", "बची छूट सीमा"), result("taxable", "कर योग्य लाभ"),
                    result("tax", "अनुमानित टैक्स"), result("net", "टैक्स के बाद लाभ")],
        "formula_short": "लाभ = आज का मूल्य − खरीद मूल्य; LTCG में बची छूट घटाकर बाकी पर दर लगती है; STCG में पूरे लाभ पर दर लगती है।",
        "formula_heading": "गणना का तरीका",
        "formula_html": "लाभ = मौजूदा मूल्य − लागत &nbsp;·&nbsp; कर योग्य = लाभ − बची छूट &nbsp;·&nbsp; टैक्स = कर योग्य × दर",
        "formula_note": "यह कैलकुलेटर दरें आपसे लेता है, क्योंकि दरें और छूट सीमा समय-समय पर बदलती हैं। डिफ़ॉल्ट मान केवल उदाहरण हैं — अपनी स्थिति के अनुसार दर भरें और CA से पुष्टि करें।",
        "example_heading": "उदाहरण",
        "example": "₹5,00,000 की लागत, आज का मूल्य ₹6,50,000, छूट सीमा ₹1,25,000 और कोई छूट इस्तेमाल नहीं: लाभ ₹1,50,000, छूट ₹1,25,000 घटने पर कर योग्य ₹25,000, जिस पर 12.5% = ₹3,125 टैक्स।",
        "limits_heading": "सीमाएँ",
        "limits": "टैक्स हार्वेस्टिंग का मतलब है घाटे वाली पोज़िशन बेचकर लाभ को संतुलित करना — पर इसमें दोबारा खरीदने की लागत, ब्रोकरेज और बाज़ार जोखिम जुड़ते हैं। यह कैलकुलेटर केवल टैक्स का अनुमान देता है, निवेश सलाह नहीं।",
        "notes": [
            "छूट सीमा सालाना होती है; साल बदलने पर वह फिर पूरी मिलती है।",
            "STCG पर छूट सीमा लागू नहीं होती, इसलिए वहाँ पूरा लाभ कर योग्य दिखाया जाता है।",
            "सेस और सरचार्ज यहाँ शामिल नहीं हैं।",
        ],
        "faq": [
            ("टैक्स हार्वेस्टिंग क्या है?",
             "घाटे वाली प्रतिभूति बेचकर उस घाटे को लाभ से समायोजित करना, ताकि कुल कर योग्य लाभ कम हो जाए। यह केवल तभी उपयोगी है जब नियम घाटे के समायोजन की अनुमति दें।"),
            ("क्या छूट सीमा हर साल मिलती है?",
             "इक्विटी पूँजीगत लाभ की छूट सीमा हर वित्त वर्ष में उपलब्ध होती है, पर उसका उपयोग हो चुका हिस्सा अगले साल नहीं ले जाया जाता।"),
            ("क्या सभी निवेश पर एक जैसा नियम है?",
             "नहीं। इक्विटी, डेट फंड, संपत्ति और अन्य परिसंपत्तियों की होल्डिंग अवधि और दरें अलग होती हैं — अपनी श्रेणी के नियम देखें।"),
            ("बेचकर दोबारा खरीदना क्यों जोखिम भरा है?",
             "बिक्री और पुनर्खरीद के बीच कीमत बदल सकती है, ब्रोकरेज लगता है और कुछ मामलों में लागत का पुनर्निर्धारण भी प्रभावित होता है।"),
        ],
        "script": """const fmt=(v)=>new Intl.NumberFormat('hi-IN',{maximumFractionDigits:0}).format(Math.round(v));
const calculate=()=>{const err=document.getElementById('error');
 const buy=Number(document.getElementById('buy').value),now=Number(document.getElementById('now').value);
 const limit=Number(document.getElementById('limit').value),used=Number(document.getElementById('used').value);
 const lt=Number(document.getElementById('ltcg').value),st=Number(document.getElementById('stcg').value);
 const hold=document.getElementById('hold').value;
 err.textContent='';
 if([buy,now,limit,used,lt,st].some(v=>!Number.isFinite(v)||v<0)){err.textContent='सभी राशियाँ 0 या उससे अधिक संख्या में भरें।';return;}
 if(limit>0&&used>limit){err.textContent='इस्तेमाल छूट सीमा से अधिक नहीं हो सकती।';return;}
 const gain=now-buy;
 const left=Math.max(0,limit-used);
 let taxable,tax;
 if(hold==='long'){taxable=Math.max(0,gain-left);tax=taxable*lt/100;}
 else{taxable=Math.max(0,gain);tax=taxable*st/100;}
 document.getElementById('gain').textContent='₹'+fmt(gain);
 document.getElementById('left').textContent='₹'+fmt(left);
 document.getElementById('taxable').textContent='₹'+fmt(taxable);
 document.getElementById('tax').textContent='₹'+fmt(tax);
 document.getElementById('net').textContent='₹'+fmt(gain-tax);
 document.getElementById('explain').textContent=hold==='long'
   ?'लंबी अवधि मानी गई: बची छूट '+ '₹'+fmt(left) +' घटाकर बाकी लाभ पर दर लगाई गई।'
   :'छोटी अवधि मानी गई: छूट सीमा लागू नहीं होती, इसलिए पूरे लाभ पर दर लगाई गई।';};
document.getElementById('calculate').addEventListener('click',calculate);
document.getElementById('reset').addEventListener('click',()=>{const d={buy:'500000',now:'650000',limit:'125000',used:'0',ltcg:'12.5',stcg:'20'};for(const k in d){document.getElementById(k).value=d[k];}document.getElementById('hold').value='long';calculate();});
['buy','now','limit','used','ltcg','stcg'].forEach(id=>document.getElementById(id).addEventListener('input',calculate));
document.getElementById('hold').addEventListener('change',calculate);
calculate();""",
    },
    {
        "slug": "floating-loan-reset-calculator",
        "title": "फ्लोटिंग लोन रीसेट कैलकुलेटर | Floating Rate EMI Reset | Friendly Calculator",
        "desc": "ब्याज दर बदलने पर फ्लोटिंग लोन की नई ईएमआई या बढ़ी हुई अवधि का अनुमान देखें। होम लोन और पर्सनल लोन के लिए।",
        "tweet": "दर बदली तो ईएमआई कितनी बढ़ेगी या अवधि कितनी लंबी होगी — तुरंत देखें।",
        "eyebrow": "लोन कैलकुलेटर · हिंदी",
        "h1": "फ्लोटिंग लोन रीसेट कैलकुलेटर",
        "lede": "बकाया राशि, पुरानी दर, नई दर और बची अवधि भरकर देखें कि रीसेट के बाद ईएमआई कितनी बनेगी।",
        "form_title": "लोन की जानकारी भरें",
        "button": "नई ईएमआई निकालें",
        "fields": [
            field("principal", "बकाया राशि (₹)", "3000000", minv="1"),
            field("old", "पुरानी ब्याज दर (% वार्षिक)", "8.5", minv="0", step="0.01"),
            field("new", "नई ब्याज दर (% वार्षिक)", "9.25", minv="0", step="0.01"),
            field("months", "बची अवधि (महीने)", "180", minv="1", step="1"),
        ],
        "results": [result("oldemi", "पुरानी ईएमआई"), result("newemi", "नई ईएमआई"), result("diff", "ईएमआई में बदलाव"),
                    result("addint", "पूरी अवधि का अतिरिक्त ब्याज")],
        "formula_short": "ईएमआई = P × r × (1+r)^n ÷ ((1+r)^n − 1), जहाँ r = वार्षिक दर ÷ 1200 और n = महीने।",
        "formula_heading": "ईएमआई का सूत्र",
        "formula_html": "EMI = P × r × (1 + r)<sup>n</sup> ÷ ((1 + r)<sup>n</sup> − 1)",
        "formula_note": "यह मानक घटती-ब्याज विधि है, जिसमें हर महीने ब्याज पहले लगता है और बाकी राशि मूलधन घटाने में जाती है। बैंक कुछ अतिरिक्त शुल्क या दिन-आधारित ब्याज जोड़ सकते हैं।",
        "example_heading": "उदाहरण",
        "example": "₹30,00,000 बकाया, 8.5% से 9.25% दर, 180 महीने बाकी: पुरानी ईएमआई लगभग ₹29,542 और नई लगभग ₹30,876 — यानी महीने में करीब ₹1,334 अधिक और पूरी अवधि में करीब ₹2.4 लाख अतिरिक्त ब्याज।",
        "limits_heading": "सीमाएँ",
        "limits": "असली रीसेट में बैंक या तो ईएमआई बढ़ाता है या अवधि लंबी करता है, और दोनों का असर ब्याज पर अलग होता है। यहाँ दिखाई गई राशि अनुमान है; अंतिम संख्या बैंक के पुनर्गणना पत्र से मिलाएँ।",
        "notes": [
            "अवधि बढ़ाने पर मासिक बोझ कम रहता है, पर कुल ब्याज अधिक लगता है।",
            "ईएमआई बढ़ाने पर लोन तय समय पर खत्म होता है।",
            "दर घटने पर भी ईएमआई वही रखकर अवधि घटाना अक्सर फायदेमंद होता है।",
        ],
        "faq": [
            ("फ्लोटिंग लोन रीसेट क्या होता है?",
             "जब ब्याज दर बदलती है, बैंक बकाया राशि पर नई दर लगाकर ईएमआई या शेष अवधि की पुनर्गणना करता है। इसे ही रीसेट कहते हैं।"),
            ("क्या ईएमआई हर महीने बदलती है?",
             "नहीं। दर बदलने पर रीसेट होती है और फिर उस स्तर पर स्थिर रहती है, जब तक दर फिर न बदले।"),
            ("दर बढ़ने पर अवधि बढ़ाना ठीक है?",
             "यह मासिक भुगतान कम रखता है, पर कुल ब्याज बढ़ाता है। यदि बजट अनुमति दे तो ईएमआई बढ़ाकर अवधि न बढ़ाना सस्ता पड़ता है।"),
            ("क्या पार्ट-प्रीपेमेंट मदद करता है?",
             "हाँ, मूलधन घटने से ब्याज भी घटता है। पहले कुछ वर्षों में प्रीपेमेंट का असर सबसे अधिक होता है।"),
        ],
        "script": """const fmt=(v)=>new Intl.NumberFormat('hi-IN',{maximumFractionDigits:0}).format(Math.round(v));
const emi=(P,rate,n)=>{const r=rate/1200;if(r<=0)return P/n;return P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1);};
const calculate=()=>{const err=document.getElementById('error');
 const P=Number(document.getElementById('principal').value);
 const o=Number(document.getElementById('old').value);
 const nw=Number(document.getElementById('new').value);
 const n=Math.floor(Number(document.getElementById('months').value));
 err.textContent='';
 if(!Number.isFinite(P)||P<=0){err.textContent='बकाया राशि 0 से बड़ी होनी चाहिए।';return;}
 if(!Number.isFinite(o)||!Number.isFinite(nw)||o<0||nw<0){err.textContent='दोनों ब्याज दरें 0 या उससे अधिक भरें।';return;}
 if(!Number.isFinite(n)||n<1||n>600){err.textContent='बची अवधि 1 से 600 महीनों के बीच रखें।';return;}
 const e1=emi(P,o,n),e2=emi(P,nw,n);
 const i1=e1*n-P,i2=e2*n-P;
 document.getElementById('oldemi').textContent='₹'+fmt(e1);
 document.getElementById('newemi').textContent='₹'+fmt(e2);
 document.getElementById('diff').textContent=(e2>=e1?'+':'-')+'₹'+fmt(Math.abs(e2-e1));
 document.getElementById('addint').textContent='₹'+fmt(Math.max(0,i2-i1));
 document.getElementById('explain').textContent='नई दर पर पूरी अवधि का ब्याज ₹'+fmt(i2)+' बैठता है, जबकि पुरानी दर पर ₹'+fmt(i1)+' था।';};
document.getElementById('calculate').addEventListener('click',calculate);
document.getElementById('reset').addEventListener('click',()=>{document.getElementById('principal').value='3000000';document.getElementById('old').value='8.5';document.getElementById('new').value='9.25';document.getElementById('months').value='180';calculate();});
['principal','old','new','months'].forEach(id=>document.getElementById(id).addEventListener('input',calculate));
calculate();""",
    },
    {
        "slug": "coin-toss-streak-probability-calculator",
        "title": "सिक्का उछाल लगातार श्रेणी कैलकुलेटर | Coin Toss Streak Probability | Friendly Calculator",
        "desc": "n बार सिक्का उछालने पर कम से कम एक बार लगातार k चित आने की प्रायिकता निकालें। सटीक गणना, अनुमान नहीं।",
        "tweet": "10 उछाल में लगातार 3 चित आने की प्रायिकता तुरंत देखें।",
        "eyebrow": "प्रायिकता कैलकुलेटर · हिंदी",
        "h1": "सिक्का उछाल: लगातार श्रेणी की प्रायिकता",
        "lede": "कुल उछाल और श्रेणी की लंबाई भरें — कम से कम एक बार लगातार उतने चित आने की प्रायिकता देखें।",
        "form_title": "उछाल की जानकारी भरें",
        "button": "प्रायिकता निकालें",
        "fields": [
            field("tosses", "कुल उछाल (n)", "20", minv="1", step="1"),
            field("run", "लगातार चित की लंबाई (k)", "3", minv="1", step="1"),
            field("phead", "एक उछाल में चित की प्रायिकता (%)", "50", minv="0.01", step="0.01", hint="निष्पक्ष सिक्के के लिए 50।"),
        ],
        "results": [result("atleast", "कम से कम एक बार श्रेणी"), result("none", "श्रेणी न बनने की प्रायिकता"),
                    result("one", "एक तय जगह पर श्रेणी बनने की प्रायिकता"), result("exp", "अपेक्षित प्रयास (उछाल)")],
        "formula_short": "पहले श्रेणी न बनने की प्रायिकता जोड़ते हैं (हर उछाल पर चित/पट के दो रास्ते), फिर 1 में से घटाते हैं।",
        "formula_heading": "गणना कैसे होती है",
        "formula_html": "P(कम से कम एक श्रेणी) = 1 − P(कोई श्रेणी नहीं)",
        "formula_note": "यह गणना हर संभावित क्रम को गिनकर की जाती है, इसलिए यह अनुमान नहीं बल्कि सटीक परिणाम है। लगातार श्रेणी का मतलब है कि बीच में कोई पट न आए।",
        "example_heading": "उदाहरण",
        "example": "20 उछाल में लगातार 3 चित: कोई श्रेणी न बनने की प्रायिकता लगभग 0.213 है, इसलिए कम से कम एक बार श्रेणी बनने की प्रायिकता करीब 78.7%। 100 उछाल पर यही प्रायिकता 99.9% से ऊपर पहुँच जाती है।",
        "limits_heading": "सीमाएँ",
        "limits": "यह मॉडल मानता है कि हर उछाल स्वतंत्र है और चित की प्रायिकता हर बार वही रहती है। असली सिक्के में थोड़ा पूर्वाग्रह हो सकता है, और यहाँ 'कम से कम एक बार' की बात है — कितनी बार श्रेणी बनेगी, यह अलग सवाल है।",
        "notes": [
            "k, n से बड़ा हो तो श्रेणी बनना असंभव है और प्रायिकता 0 दिखेगी।",
            "चित की प्रायिकता 50% से अलग रखकर पूर्वाग्रह वाला सिक्का भी जाँच सकते हैं।",
            "अपेक्षित प्रयास का मतलब है औसतन कितने उछाल में एक श्रेणी मिलती है।",
        ],
        "faq": [
            ("क्या लगातार 5 चित आने के बाद पट की संभावना बढ़ जाती है?",
             "नहीं। स्वतंत्र उछाल में पिछले परिणाम अगले को प्रभावित नहीं करते; अगली बार भी प्रायिकता वही रहती है।"),
            ("प्रायिकता 100% क्यों नहीं होती?",
             "क्योंकि हर संभव क्रम बचा रहता है — बहुत अधिक उछाल पर प्रायिकता 100% के बहुत करीब पहुँचती है, पर गणितीय रूप से उससे कम रहती है।"),
            ("अपेक्षित प्रयास कैसे निकाला जाता है?",
             "यहाँ दिखाया मान एक तय जगह पर श्रेणी बनने की प्रायिकता (चित की प्रायिकता^k) का व्युत्क्रम है, यानी औसतन कितने प्रयास चाहिए।"),
            ("क्या यह जुआ खेलने में मदद करता है?",
             "नहीं। यह केवल संभावना समझाता है; किसी भी जुआ में घर का पक्ष लंबे समय में लाभ में रहता है और हानि का जोखिम बना रहता है।"),
        ],
        "script": """const fmt=(v)=>new Intl.NumberFormat('hi-IN',{maximumFractionDigits:2}).format(v);
const calculate=()=>{const err=document.getElementById('error');
 const n=Math.floor(Number(document.getElementById('tosses').value));
 const k=Math.floor(Number(document.getElementById('run').value));
 const ph=Number(document.getElementById('phead').value)/100;
 err.textContent='';
 if(!Number.isFinite(n)||n<1||n>5000){err.textContent='कुल उछाल 1 से 5000 के बीच रखें।';return;}
 if(!Number.isFinite(k)||k<1||k>200){err.textContent='श्रेणी की लंबाई 1 से 200 के बीच रखें।';return;}
 if(!Number.isFinite(ph)||ph<=0||ph>=1){err.textContent='चित की प्रायिकता 0 से 100 के बीच रखें।';return;}
 if(k>n){document.getElementById('atleast').textContent='0%';document.getElementById('none').textContent='100%';
   document.getElementById('one').textContent=fmt(Math.pow(ph,k)*100)+'%';
   document.getElementById('exp').textContent=fmt(1/Math.pow(ph,k))+' उछाल';
   document.getElementById('explain').textContent='श्रेणी की लंबाई कुल उछाल से बड़ी है, इसलिए ऐसी श्रेणी बन ही नहीं सकती।';return;}
 // dp[j] = probability of being at i tosses with j consecutive heads and no streak yet
 let dp=new Array(k).fill(0);dp[0]=1;
 for(let i=0;i<n;i++){
   const nd=new Array(k).fill(0);
   let total=0;for(let j=0;j<k;j++)total+=dp[j];
   nd[0]=total*(1-ph);
   for(let j=1;j<k;j++)nd[j]=dp[j-1]*ph;
   dp=nd;
 }
 let none=0;for(let j=0;j<k;j++)none+=dp[j];
 const atLeast=1-none;
 document.getElementById('atleast').textContent=fmt(atLeast*100)+'%';
 document.getElementById('none').textContent=fmt(none*100)+'%';
 document.getElementById('one').textContent=fmt(Math.pow(ph,k)*100)+'%';
 document.getElementById('exp').textContent=fmt(1/Math.pow(ph,k))+' उछाल';
 document.getElementById('explain').textContent=n+' उछाल में लगातार '+k+' चित की श्रेणी कम से कम एक बार बनने की प्रायिकता '+fmt(atLeast*100)+'% है।';};
document.getElementById('calculate').addEventListener('click',calculate);
document.getElementById('reset').addEventListener('click',()=>{document.getElementById('tosses').value='20';document.getElementById('run').value='3';document.getElementById('phead').value='50';calculate();});
['tosses','run','phead'].forEach(id=>document.getElementById(id).addEventListener('input',calculate));
calculate();""",
    },
    {
        "slug": "missed-fasting-days-calculator",
        "title": "छूटे रोज़ों का फ़िदया कैलकुलेटर | Missed Fasting Days | Friendly Calculator",
        "desc": "रमज़ान के छूटे रोज़ों की संख्या और प्रति रोज़ खर्च भरकर फ़िदया की कुल राशि निकालें। साथ में क़ज़ा की याददाश्त भी।",
        "tweet": "छूटे रोज़ों का फ़िदया और बचे रोज़ों की संख्या तुरंत देखें।",
        "eyebrow": "धार्मिक कैलकुलेटर · हिंदी",
        "h1": "छूटे रोज़ों का फ़िदया कैलकुलेटर",
        "lede": "छूटे रोज़ों की संख्या और एक व्यक्ति के भोजन का अनुमानित खर्च भरें — कुल फ़िदया और बाकी रोज़ों की गिनती देखें।",
        "form_title": "जानकारी भरें",
        "button": "फ़िदया निकालें",
        "fields": [
            field("days", "छूटे रोज़ों की संख्या", "6", minv="0", step="1"),
            field("done", "अब तक रखे गए रोज़े", "0", minv="0", step="1"),
            field("cost", "प्रति रोज़ फ़िदया (₹)", "150", minv="0", hint="एक ज़रूरतमंद को एक वक़्त का भोजन जितने में पड़े।"),
        ],
        "results": [result("remain", "बाकी रोज़े"), result("fidya", "कुल फ़िदया"), result("perday", "प्रति रोज़"), result("months", "लगभग महीने (30 रोज़ पर)")],
        "formula_short": "बाकी रोज़े = छूटे रोज़ − अब तक रखे रोज़े; कुल फ़िदया = बाकी रोज़े × प्रति रोज़ खर्च।",
        "formula_heading": "गणना",
        "formula_html": "फ़िदया = (छूटे रोज़ − रखे गए रोज़) × प्रति रोज़ खर्च",
        "formula_note": "फ़िदया हर छूटे रोज़ के बदले एक ज़रूरतमंद को भोजन देने के बराबर है। यह क़ज़ा (बाद में रोज़ा रखना) का विकल्प नहीं, बल्कि उन लोगों के लिए है जो स्थायी कारण से रोज़ा नहीं रख सकते — अपने मामले में विद्वान से पूछें।",
        "example_heading": "उदाहरण",
        "example": "6 रोज़ छूटे, 2 रोज़ बाद में रख लिए और प्रति रोज़ ₹150: बाकी 4 रोज़, कुल फ़िदया ₹600।",
        "limits_heading": "सीमाएँ",
        "limits": "प्रति रोज़ राशि इलाके और साल के हिसाब से बदलती है, इसलिए यहाँ कोई तय दर नहीं दी गई — आप अपने स्थानीय अनुमान से भरें। जान-बूझकर रोज़ा तोड़ने पर कफ़्फ़ारा का अलग नियम है, जो इस गणना में शामिल नहीं।",
        "notes": [
            "बीमारी या सफ़र की वजह से छूटे रोज़ बाद में रखे जाते हैं।",
            "स्थायी कारण होने पर फ़िदया दिया जाता है।",
            "गर्भवती या दूध पिलाने वाली महिलाओं के नियम अलग होते हैं — विद्वान से पूछें।",
        ],
        "faq": [
            ("फ़िदया और कफ़्फ़ारा में क्या अंतर है?",
             "फ़िदया हर छूटे रोज़ के बदले एक ज़रूरतमंद को भोजन है, जबकि कफ़्फ़ारा जान-बूझकर रोज़ा तोड़ने पर लगने वाली अलग भरपाई है, जिसका नियम कठोर है।"),
            ("क्या फ़िदया रोज़े का विकल्प है?",
             "नहीं। जो व्यक्ति बाद में रोज़े रख सकता है, उसके लिए क़ज़ा ज़रूरी है; फ़िदया उनके लिए है जो स्थायी रूप से रोज़ा नहीं रख सकते।"),
            ("प्रति रोज़ कितनी राशि दें?",
             "यह आपके इलाके में एक व्यक्ति के एक वक़्त के भोजन के खर्च पर निर्भर है। स्थानीय मस्जिद या भरोसेमंद संस्था का अनुमान लें।"),
            ("क्या फ़िदया एक साथ देना ज़रूरी है?",
             "रमज़ान खत्म होने पर ईद की नमाज़ से पहले देना बेहतर माना जाता है, पर देर से देना भी स्वीकार्य माना गया है — अपने मामले में मार्गदर्शन लें।"),
        ],
        "script": """const fmt=(v)=>new Intl.NumberFormat('hi-IN',{maximumFractionDigits:0}).format(Math.round(v));
const calculate=()=>{const err=document.getElementById('error');
 const d=Math.floor(Number(document.getElementById('days').value));
 const done=Math.floor(Number(document.getElementById('done').value));
 const c=Number(document.getElementById('cost').value);
 err.textContent='';
 if(!Number.isFinite(d)||d<0){err.textContent='छूटे रोज़ों की संख्या 0 या उससे अधिक भरें।';return;}
 if(!Number.isFinite(done)||done<0){err.textContent='रखे गए रोज़े 0 या उससे अधिक भरें।';return;}
 if(done>d){err.textContent='रखे गए रोज़े छूटे रोज़ों से अधिक नहीं हो सकते।';return;}
 if(!Number.isFinite(c)||c<0){err.textContent='प्रति रोज़ राशि 0 या उससे अधिक भरें।';return;}
 const remain=d-done;
 document.getElementById('remain').textContent=fmt(remain);
 document.getElementById('fidya').textContent='₹'+fmt(remain*c);
 document.getElementById('perday').textContent='₹'+fmt(c);
 document.getElementById('months').textContent=fmt(remain/30);
 document.getElementById('explain').textContent=remain===0?'कोई रोज़ा बाकी नहीं — फ़िदया शून्य है।':'बाकी '+remain+' रोज़ों के लिए कुल ₹'+fmt(remain*c)+' फ़िदया बनता है।';};
document.getElementById('calculate').addEventListener('click',calculate);
document.getElementById('reset').addEventListener('click',()=>{document.getElementById('days').value='6';document.getElementById('done').value='0';document.getElementById('cost').value='150';calculate();});
['days','done','cost'].forEach(id=>document.getElementById(id).addEventListener('input',calculate));
calculate();""",
    },
    {
        "slug": "ash-wednesday-date-calculator",
        "title": "ऐश वेडनसडे तिथि कैलकुलेटर (Ash Wednesday) | Friendly Calculator",
        "desc": "किसी भी वर्ष की ऐश वेडनसडे तिथि निकालें। ईस्टर से 46 दिन पहले पड़ने वाला यह दिन लेंट के शुरू होने का संकेत है।",
        "tweet": "किसी भी साल की ऐश वेडनसडे तिथि तुरंत निकालें।",
        "eyebrow": "चर्च कैलेंडर · हिंदी",
        "h1": "ऐश वेडनसडे तिथि कैलकुलेटर",
        "lede": "वर्ष भरें और ऐश वेडनसडे, ईस्टर व गुड फ्राइडे की तिथियाँ एक साथ देखें।",
        "form_title": "वर्ष चुनें",
        "button": "तिथि निकालें",
        "fields": [
            field("year", "वर्ष", "2027", minv="1583", step="1", hint="ग्रेगोरियन कैलेंडर, 1583 से 4099 तक।"),
        ],
        "results": [result("ash", "ऐश वेडनसडे"), result("easter", "ईस्टर"), result("goodfri", "गुड फ्राइडे"),
                    result("lent", "लेंट के दिन"), result("days", "आज से कितने दिन बाकी")],
        "formula_short": "ऐश वेडनसडे = ईस्टर − 46 दिन।",
        "formula_heading": "गणना का नियम",
        "formula_html": "ऐश वेडनसडे = ईस्टर संडे − 46 दिन",
        "formula_note": "लेंट 40 दिन का माना जाता है, पर रविवार उसमें नहीं गिने जाते — इसलिए ईस्टर से 46 दिन पहले बुधवार पड़ता है, जो कुल 40 उपवास दिवस बनाता है।",
        "example_heading": "उदाहरण",
        "example": "2027 में ईस्टर 28 मार्च है, इसलिए ऐश वेडनसडे 10 फरवरी 2027 (बुधवार) पड़ेगा और गुड फ्राइडे 26 मार्च 2027।",
        "limits_heading": "सीमाएँ",
        "limits": "यह ग्रेगोरियन (पश्चिमी) गणना है। ऑर्थोडॉक्स परंपरा में ईस्टर की तिथि अलग हो सकती है, इसलिए उस समुदाय के कैलेंडर से मिलाएँ।",
        "extra": [
            "ऐश वेडनसडे से लेकर होली सैटरडे तक का समय लेंट कहलाता है। इस दौरान कई समुदायों में मांस छोड़ना, उपवास रखना और प्रार्थना बढ़ाना प्रचलित है, पर नियम हर चर्च में एक जैसे नहीं होते।",
            "यदि आपको किसी खास साल की तारीख चाहिए — जैसे किसी कार्यक्रम योजना के लिए — वर्ष बदलकर तुरंत देख सकते हैं। तिथि हर साल बदलती है क्योंकि वह ईस्टर पर निर्भर है, जो चाँद के चक्र से तय होता है।",
        ],
        "notes": [
            "ऐश वेडनसडे हमेशा बुधवार को पड़ता है।",
            "ईस्टर चाँद-आधारित गणना से तय होता है, इसलिए तिथि हर साल बदलती है।",
            "तिथि स्थानीय समय क्षेत्र से प्रभावित नहीं होती।",
        ],
        "faq": [
            ("ऐश वेडनसडे क्या है?",
             "लेंट का पहला दिन, जिसमें पश्चाताप के संकेत के रूप में राख लगाई जाती है। यह ईस्टर से 46 दिन पहले पड़ता है।"),
            ("लेंट 40 दिन का है तो 46 क्यों?",
             "क्योंकि रविवार को शोक का दिन नहीं माना जाता — वे लेंट के उपवास में नहीं गिने जाते, इसलिए कुल अवधि 46 दिन होती है।"),
            ("क्या तिथि हर साल एक जैसी रहती है?",
             "नहीं। ईस्टर की तिथि बदलती है, इसलिए ऐश वेडनसडे 4 फरवरी से 10 मार्च के बीच कभी भी पड़ सकता है।"),
            ("क्या ऑर्थोडॉक्स तिथि अलग होती है?",
             "हाँ, कई बार अलग होती है, क्योंकि वहाँ ईस्टर जूलियन गणना से तय होता है। अपने चर्च कैलेंडर से पुष्टि करें।"),
        ],
        "script": """const easter=(y)=>{const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),day=((h+l-7*m+114)%31)+1;return new Date(Date.UTC(y,mo-1,day));};
const add=(d,n)=>{const x=new Date(d);x.setUTCDate(x.getUTCDate()+n);return x;};
const hi=(d)=>d.toLocaleDateString('hi-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const dow=(d)=>d.toLocaleDateString('hi-IN',{weekday:'long',timeZone:'UTC'});
const calculate=()=>{const err=document.getElementById('error');
 const y=Math.floor(Number(document.getElementById('year').value));
 err.textContent='';
 if(!Number.isFinite(y)||y<1583||y>4099){err.textContent='वर्ष 1583 से 4099 के बीच भरें।';return;}
 const e=easter(y),ash=add(e,-46),gf=add(e,-2);
 const today=new Date();const t0=Date.UTC(today.getFullYear(),today.getMonth(),today.getDate());
 const diff=Math.round((ash.getTime()-t0)/86400000);
 document.getElementById('ash').textContent=hi(ash)+' ('+dow(ash)+')';
 document.getElementById('easter').textContent=hi(e)+' ('+dow(e)+')';
 document.getElementById('goodfri').textContent=hi(gf)+' ('+dow(gf)+')';
 document.getElementById('lent').textContent='46 दिन';
 document.getElementById('days').textContent=diff>=0?diff+' दिन बाद':Math.abs(diff)+' दिन पहले';
 document.getElementById('explain').textContent='लेंट '+hi(ash)+' से शुरू होकर '+hi(add(e,-1))+' तक चलता है, और ईस्टर '+hi(e)+' को मनाया जाता है।';};
document.getElementById('calculate').addEventListener('click',calculate);
document.getElementById('reset').addEventListener('click',()=>{document.getElementById('year').value='2027';calculate();});
document.getElementById('year').addEventListener('input',calculate);
calculate();""",
    },
    {
        "slug": "good-friday-date-calculator",
        "title": "गुड फ्राइडे तिथि कैलकुलेटर (Good Friday) | Friendly Calculator",
        "desc": "किसी भी वर्ष की गुड फ्राइडे तिथि निकालें — ईस्टर से दो दिन पहले पड़ने वाला शुक्रवार, साथ में पूरा होली वीक।",
        "tweet": "किसी भी साल का गुड फ्राइडे और पूरा होली वीक देखें।",
        "eyebrow": "चर्च कैलेंडर · हिंदी",
        "h1": "गुड फ्राइडे तिथि कैलकुलेटर",
        "lede": "वर्ष भरें और गुड फ्राइडे, मॉन्डी थर्सडे, ईस्टर तथा होली सैटरडे की तिथियाँ देखें।",
        "form_title": "वर्ष चुनें",
        "button": "तिथि निकालें",
        "fields": [
            field("year", "वर्ष", "2027", minv="1583", step="1"),
        ],
        "results": [result("gf", "गुड फ्राइडे"), result("maundy", "मॉन्डी थर्सडे"), result("holy", "होली सैटरडे"),
                    result("easter", "ईस्टर"), result("days", "आज से कितने दिन बाकी")],
        "formula_short": "गुड फ्राइडे = ईस्टर − 2 दिन; मॉन्डी थर्सडे = ईस्टर − 3; होली सैटरडे = ईस्टर − 1।",
        "formula_heading": "गणना का नियम",
        "formula_html": "गुड फ्राइडे = ईस्टर संडे − 2 दिन",
        "formula_note": "होली वीक ईस्टर से ठीक पहले का सप्ताह है। इन तिथियों को ईस्टर से दिन घटाकर निकाला जाता है, इसलिए सभी तिथियाँ हर साल ईस्टर के साथ खिसकती हैं।",
        "example_heading": "उदाहरण",
        "example": "2027 में ईस्टर 28 मार्च है: मॉन्डी थर्सडे 25 मार्च, गुड फ्राइडे 26 मार्च और होली सैटरडे 27 मार्च 2027।",
        "limits_heading": "सीमाएँ",
        "limits": "यह पश्चिमी (ग्रेगोरियन) गणना है। ऑर्थोडॉक्स परंपरा में तिथि अक्सर एक या अधिक सप्ताह बाद पड़ती है। सार्वजनिक अवकाश की जानकारी के लिए अपने देश की सरकारी सूची देखें।",
        "extra": [
            "गुड फ्राइडे से पहले का पूरा सप्ताह होली वीक कहलाता है और उसकी शुरुआत पाम संडे से होती है। इसलिए केवल एक तारीख जानने से पूरे सप्ताह की योजना नहीं बनती — ऊपर दी गई सभी तिथियाँ एक साथ देखें।",
            "कई देशों में इस दिन बैंक, स्कूल और दुकानें बंद रहती हैं, पर भारत में यह केंद्रीय अवकाश नहीं है। यात्रा या भुगतान की योजना बनाते समय अपने राज्य और बैंक की अवकाश सूची अलग से देख लें।",
        ],
        "notes": [
            "गुड फ्राइडे हमेशा शुक्रवार को पड़ता है।",
            "कुछ देशों में यह सार्वजनिक अवकाश है, कुछ में नहीं।",
            "ईस्टर की तिथि 22 मार्च से 25 अप्रैल के बीच होती है।",
        ],
        "faq": [
            ("गुड फ्राइडे क्यों मनाया जाता है?",
             "ईसाई परंपरा में यह वह दिन है जब यीशु को सूली पर चढ़ाया गया था; यह शोक और उपवास का दिन माना जाता है।"),
            ("तिथि हर साल क्यों बदलती है?",
             "क्योंकि यह ईस्टर पर निर्भर है और ईस्टर चाँद के चक्र से तय होता है, न कि तय तारीख से।"),
            ("क्या भारत में यह अवकाश है?",
             "भारत में यह केंद्रीय सार्वजनिक अवकाश नहीं है, पर कुछ राज्यों और संस्थानों में अवकाश रहता है — अपने राज्य की सूची देखें।"),
            ("होली वीक में कौन से दिन आते हैं?",
             "पाम संडे से ईस्टर तक का सप्ताह, जिसमें मॉन्डी थर्सडे, गुड फ्राइडे और होली सैटरडे प्रमुख हैं।"),
        ],
        "script": """const easter=(y)=>{const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),day=((h+l-7*m+114)%31)+1;return new Date(Date.UTC(y,mo-1,day));};
const add=(d,n)=>{const x=new Date(d);x.setUTCDate(x.getUTCDate()+n);return x;};
const hi=(d)=>d.toLocaleDateString('hi-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const dow=(d)=>d.toLocaleDateString('hi-IN',{weekday:'long',timeZone:'UTC'});
const calculate=()=>{const err=document.getElementById('error');
 const y=Math.floor(Number(document.getElementById('year').value));
 err.textContent='';
 if(!Number.isFinite(y)||y<1583||y>4099){err.textContent='वर्ष 1583 से 4099 के बीच भरें।';return;}
 const e=easter(y),gf=add(e,-2);
 const today=new Date();const t0=Date.UTC(today.getFullYear(),today.getMonth(),today.getDate());
 const diff=Math.round((gf.getTime()-t0)/86400000);
 document.getElementById('gf').textContent=hi(gf)+' ('+dow(gf)+')';
 document.getElementById('maundy').textContent=hi(add(e,-3));
 document.getElementById('holy').textContent=hi(add(e,-1));
 document.getElementById('easter').textContent=hi(e)+' ('+dow(e)+')';
 document.getElementById('days').textContent=diff>=0?diff+' दिन बाद':Math.abs(diff)+' दिन पहले';
 document.getElementById('explain').textContent='होली वीक '+hi(add(e,-7))+' (पाम संडे) से शुरू होकर गुड फ्राइडे '+hi(gf)+' तक चलता है।';};
document.getElementById('calculate').addEventListener('click',calculate);
document.getElementById('reset').addEventListener('click',()=>{document.getElementById('year').value='2027';calculate();});
document.getElementById('year').addEventListener('input',calculate);
calculate();""",
    },
    {
        "slug": "pentecost-date-calculator",
        "title": "पेंटेकोस्ट तिथि कैलकुलेटर (Pentecost) | Friendly Calculator",
        "desc": "किसी भी वर्ष पेंटेकोस्ट की तिथि निकालें — ईस्टर के 49 दिन बाद पड़ने वाला रविवार, साथ में असेंशन डे।",
        "tweet": "पेंटेकोस्ट और असेंशन डे की तिथि तुरंत निकालें।",
        "eyebrow": "चर्च कैलेंडर · हिंदी",
        "h1": "पेंटेकोस्ट तिथि कैलकुलेटर",
        "lede": "वर्ष भरें और पेंटेकोस्ट, असेंशन डे तथा ईस्टर की तिथियाँ देखें।",
        "form_title": "वर्ष चुनें",
        "button": "तिथि निकालें",
        "fields": [
            field("year", "वर्ष", "2027", minv="1583", step="1"),
        ],
        "results": [result("pent", "पेंटेकोस्ट"), result("asc", "असेंशन डे"), result("easter", "ईस्टर"),
                    result("season", "ईस्टर से अंतर (दिन)"), result("days", "आज से कितने दिन बाकी")],
        "formula_short": "पेंटेकोस्ट = ईस्टर + 49 दिन; असेंशन डे = ईस्टर + 39 दिन।",
        "formula_heading": "गणना का नियम",
        "formula_html": "पेंटेकोस्ट = ईस्टर + 49 दिन (सात सप्ताह)",
        "formula_note": "ईस्टर के बाद 50वाँ दिन पेंटेकोस्ट है, और 40वाँ दिन असेंशन डे। दोनों गिनती ईस्टर संडे से शुरू होती है, इसलिए ईस्टर के साथ ही तिथि बदलती है।",
        "example_heading": "उदाहरण",
        "example": "2027 में ईस्टर 28 मार्च है: असेंशन डे 6 मई और पेंटेकोस्ट 16 मई 2027 (रविवार)।",
        "limits_heading": "सीमाएँ",
        "limits": "यह पश्चिमी गणना है। ऑर्थोडॉक्स परंपरा में पेंटेकोस्ट की तिथि अलग हो सकती है। यह कैलकुलेटर केवल तिथि बताता है, धार्मिक निर्णय नहीं देता।",
        "extra": [
            "ईस्टर से पेंटेकोस्ट तक का पचास दिन का समय कई परंपराओं में ईस्टर सीज़न माना जाता है, और उसका अंतिम दिन पेंटेकोस्ट होता है। इस दौरान पढ़ने के लिए चुने गए पाठ भी अलग होते हैं।",
            "अगर आपको ईस्टर के बाद की अन्य तिथियाँ भी चाहिए — असेंशन डे, ट्रिनिटी संडे या कॉर्पस क्रिस्टी — तो वे सब ईस्टर से दिन जोड़कर निकाली जाती हैं, इसलिए किसी भी साल के लिए एक ही तरीका काम करता है।",
        ],
        "notes": [
            "पेंटेकोस्ट हमेशा रविवार को पड़ता है।",
            "इसे 'व्हिट संडे' या 'फ़ीस्ट ऑफ़ वीक्स' भी कहा जाता है।",
            "ईस्टर सीज़न पेंटेकोस्ट के साथ समाप्त माना जाता है।",
        ],
        "faq": [
            ("पेंटेकोस्ट का क्या अर्थ है?",
             "ईसाई परंपरा में यह वह दिन है जब पवित्र आत्मा शिष्यों पर उतरी; नाम ग्रीक शब्द 'पचासवाँ' से आया है।"),
            ("असेंशन डे कब पड़ता है?",
             "ईस्टर के 39 दिन बाद गुरुवार को, यानी पेंटेकोस्ट से दस दिन पहले।"),
            ("तिथि हर साल क्यों बदलती है?",
             "क्योंकि यह ईस्टर पर आधारित है और ईस्टर चाँद के चक्र से तय होता है।"),
            ("क्या पेंटेकोस्ट सार्वजनिक अवकाश है?",
             "कुछ देशों में हाँ, भारत में सामान्यतः नहीं। अपने राज्य या संस्था की अवकाश सूची देखें।"),
        ],
        "script": """const easter=(y)=>{const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),day=((h+l-7*m+114)%31)+1;return new Date(Date.UTC(y,mo-1,day));};
const add=(d,n)=>{const x=new Date(d);x.setUTCDate(x.getUTCDate()+n);return x;};
const hi=(d)=>d.toLocaleDateString('hi-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const dow=(d)=>d.toLocaleDateString('hi-IN',{weekday:'long',timeZone:'UTC'});
const calculate=()=>{const err=document.getElementById('error');
 const y=Math.floor(Number(document.getElementById('year').value));
 err.textContent='';
 if(!Number.isFinite(y)||y<1583||y>4099){err.textContent='वर्ष 1583 से 4099 के बीच भरें।';return;}
 const e=easter(y),p=add(e,49),a=add(e,39);
 const today=new Date();const t0=Date.UTC(today.getFullYear(),today.getMonth(),today.getDate());
 const diff=Math.round((p.getTime()-t0)/86400000);
 document.getElementById('pent').textContent=hi(p)+' ('+dow(p)+')';
 document.getElementById('asc').textContent=hi(a)+' ('+dow(a)+')';
 document.getElementById('easter').textContent=hi(e);
 document.getElementById('season').textContent='49 दिन';
 document.getElementById('days').textContent=diff>=0?diff+' दिन बाद':Math.abs(diff)+' दिन पहले';
 document.getElementById('explain').textContent='ईस्टर '+hi(e)+' से गिनती करने पर पेंटेकोस्ट '+hi(p)+' पड़ता है, यानी ठीक सात सप्ताह बाद।';};
document.getElementById('calculate').addEventListener('click',calculate);
document.getElementById('reset').addEventListener('click',()=>{document.getElementById('year').value='2027';calculate();});
document.getElementById('year').addEventListener('input',calculate);
calculate();""",
    },
    {
        "slug": "maundy-thursday-date-calculator",
        "title": "मॉन्डी थर्सडे तिथि कैलकुलेटर (Maundy Thursday) | Friendly Calculator",
        "desc": "किसी भी वर्ष मॉन्डी थर्सडे की तिथि निकालें — ईस्टर से तीन दिन पहले पड़ने वाला गुरुवार।",
        "tweet": "मॉन्डी थर्सडे और होली वीक की तिथियाँ तुरंत देखें।",
        "eyebrow": "चर्च कैलेंडर · हिंदी",
        "h1": "मॉन्डी थर्सडे तिथि कैलकुलेटर",
        "lede": "वर्ष भरें और मॉन्डी थर्सडे, गुड फ्राइडे व ईस्टर की तिथियाँ एक साथ देखें।",
        "form_title": "वर्ष चुनें",
        "button": "तिथि निकालें",
        "fields": [
            field("year", "वर्ष", "2027", minv="1583", step="1"),
        ],
        "results": [result("maundy", "मॉन्डी थर्सडे"), result("gf", "गुड फ्राइडे"), result("easter", "ईस्टर"),
                    result("holyweek", "होली वीक शुरू"), result("days", "आज से कितने दिन बाकी")],
        "formula_short": "मॉन्डी थर्सडे = ईस्टर − 3 दिन।",
        "formula_heading": "गणना का नियम",
        "formula_html": "मॉन्डी थर्सडे = ईस्टर संडे − 3 दिन",
        "formula_note": "इस दिन को 'होली थर्सडे' भी कहा जाता है और यह होली वीक के अंतिम दिनों में आता है। तिथि ईस्टर से घटाकर निकाली जाती है, इसलिए हर साल बदलती है।",
        "example_heading": "उदाहरण",
        "example": "2027 में ईस्टर 28 मार्च है, इसलिए मॉन्डी थर्सडे 25 मार्च 2027 (गुरुवार) और गुड फ्राइडे 26 मार्च 2027।",
        "limits_heading": "सीमाएँ",
        "limits": "यह पश्चिमी गणना है; ऑर्थोडॉक्स परंपरा की तिथि अलग हो सकती है। कुछ देशों में यह दिन सार्वजनिक अवकाश होता है, कुछ में नहीं।",
        "extra": [
            "कुछ चर्चों में इस दिन शाम की विशेष सभा होती है, जिसमें अंतिम भोज का स्मरण किया जाता है। इसलिए तारीख जानने के बाद उसी शाम का समय अपने स्थानीय चर्च से पुष्टि कर लें।",
            "यह तिथि ईस्टर से केवल तीन दिन पहले पड़ती है, इसलिए होली वीक की बाकी तिथियाँ भी उसी हिसाब से तय होती हैं — गुड फ्राइडे अगले दिन और होली सैटरडे उसके बाद।",
        ],
        "notes": [
            "यह हमेशा गुरुवार को पड़ता है।",
            "होली वीक पाम संडे से शुरू होता है, यानी ईस्टर से सात दिन पहले।",
            "कुछ परंपराओं में इस दिन पैर धुलाई की रस्म होती है।",
        ],
        "faq": [
            ("मॉन्डी थर्सडे क्या है?",
             "ईसाई परंपरा में यह वह दिन माना जाता है जब यीशु ने अपने शिष्यों के साथ अंतिम भोज किया और उनके पैर धोए।"),
            ("नाम 'मॉन्डी' कहाँ से आया?",
             "पुरानी अंग्रेज़ी और लैटिन के 'मैंडेटम' से, जिसका अर्थ है आदेश — उस दिन दिए गए प्रेम के आदेश के संदर्भ में।"),
            ("क्या यह अवकाश होता है?",
             "भारत में सामान्यतः नहीं; कुछ देशों में यह सार्वजनिक अवकाश या आधा दिन रहता है।"),
            ("गुड फ्राइडे से कितने दिन पहले?",
             "ठीक एक दिन पहले — मॉन्डी थर्सडे के अगले दिन गुड फ्राइडे पड़ता है।"),
        ],
        "script": """const easter=(y)=>{const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),day=((h+l-7*m+114)%31)+1;return new Date(Date.UTC(y,mo-1,day));};
const add=(d,n)=>{const x=new Date(d);x.setUTCDate(x.getUTCDate()+n);return x;};
const hi=(d)=>d.toLocaleDateString('hi-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const dow=(d)=>d.toLocaleDateString('hi-IN',{weekday:'long',timeZone:'UTC'});
const calculate=()=>{const err=document.getElementById('error');
 const y=Math.floor(Number(document.getElementById('year').value));
 err.textContent='';
 if(!Number.isFinite(y)||y<1583||y>4099){err.textContent='वर्ष 1583 से 4099 के बीच भरें।';return;}
 const e=easter(y),m=add(e,-3);
 const today=new Date();const t0=Date.UTC(today.getFullYear(),today.getMonth(),today.getDate());
 const diff=Math.round((m.getTime()-t0)/86400000);
 document.getElementById('maundy').textContent=hi(m)+' ('+dow(m)+')';
 document.getElementById('gf').textContent=hi(add(e,-2));
 document.getElementById('easter').textContent=hi(e);
 document.getElementById('holyweek').textContent=hi(add(e,-7));
 document.getElementById('days').textContent=diff>=0?diff+' दिन बाद':Math.abs(diff)+' दिन पहले';
 document.getElementById('explain').textContent='होली वीक '+hi(add(e,-7))+' से शुरू होकर ईस्टर '+hi(e)+' पर समाप्त होता है।';};
document.getElementById('calculate').addEventListener('click',calculate);
document.getElementById('reset').addEventListener('click',()=>{document.getElementById('year').value='2027';calculate();});
document.getElementById('year').addEventListener('input',calculate);
calculate();""",
    },
    {
        "slug": "advent-date-calculator",
        "title": "एडवेंट तिथि कैलकुलेटर (Advent) | Friendly Calculator",
        "desc": "किसी भी वर्ष एडवेंट का पहला और चौथा रविवार निकालें — क्रिसमस से पहले के चार रविवार।",
        "tweet": "एडवेंट के चारों रविवार की तिथि तुरंत देखें।",
        "eyebrow": "चर्च कैलेंडर · हिंदी",
        "h1": "एडवेंट तिथि कैलकुलेटर",
        "lede": "वर्ष भरें और एडवेंट के चारों रविवार, क्रिसमस और क्राइस्ट द किंग की तिथि देखें।",
        "form_title": "वर्ष चुनें",
        "button": "तिथियाँ निकालें",
        "fields": [
            field("year", "वर्ष", "2026", minv="1583", step="1"),
        ],
        "results": [result("a1", "एडवेंट 1"), result("a2", "एडवेंट 2"), result("a3", "एडवेंट 3"),
                    result("a4", "एडवेंट 4"), result("xmas", "क्रिसमस"), result("king", "क्राइस्ट द किंग")],
        "formula_short": "एडवेंट 4 = क्रिसमस से ठीक पहले वाला रविवार; एडवेंट 1 = उससे 21 दिन पहले।",
        "formula_heading": "गणना का नियम",
        "formula_html": "एडवेंट 4 = 25 दिसंबर से पहले का रविवार &nbsp;·&nbsp; एडवेंट 1 = एडवेंट 4 − 21 दिन",
        "formula_note": "एडवेंट में क्रिसमस से पहले के चार रविवार आते हैं, इसलिए पहला रविवार 27 नवंबर से 3 दिसंबर के बीच पड़ता है। चौथा रविवार 18 से 24 दिसंबर के बीच होता है।",
        "example_heading": "उदाहरण",
        "example": "2026 में क्रिसमस शुक्रवार को है: एडवेंट 1 = 29 नवंबर, एडवेंट 2 = 6 दिसंबर, एडवेंट 3 = 13 दिसंबर, एडवेंट 4 = 20 दिसंबर 2026, और क्राइस्ट द किंग 22 नवंबर 2026।",
        "limits_heading": "सीमाएँ",
        "limits": "यह पश्चिमी ग्रेगोरियन कैलेंडर की गणना है। पूर्वी परंपराओं में एडवेंट की अवधि और प्रारंभ अलग हो सकता है, इसलिए अपने चर्च का कैलेंडर देखें।",
        "extra": [
            "चौथा रविवार क्रिसमस से पहले का अंतिम रविवार होता है, इसलिए वह 18 से 24 दिसंबर के बीच कभी भी पड़ सकता है। जिस साल 24 दिसंबर रविवार हो, उस साल चौथा रविवार 24 दिसंबर ही होता है।",
            "एडवेंट की अवधि 22 से 28 दिन के बीच बदलती है, इसलिए चारों रविवार की तिथियाँ एक साथ देखना ज़रूरी है — केवल पहला रविवार जानने से बाकी तीन तय नहीं होते।",
        ],
        "notes": [
            "एडवेंट हमेशा रविवार से शुरू होता है।",
            "यह चार रविवार का होता है, इसलिए 22 से 28 दिन लंबा।",
            "क्राइस्ट द किंग एडवेंट 1 से ठीक एक सप्ताह पहले पड़ता है।",
        ],
        "faq": [
            ("एडवेंट क्या है?",
             "क्रिसमस की तैयारी का समय, जिसमें क्रिसमस से पहले के चार रविवार आते हैं। यह ईसाई वर्ष का पहला मौसम माना जाता है।"),
            ("क्या एडवेंट हमेशा चार रविवार का होता है?",
             "पश्चिमी परंपरा में हाँ — चौथा रविवार क्रिसमस से पहले का अंतिम रविवार होता है, भले ही वह 24 दिसंबर ही क्यों न हो।"),
            ("एडवेंट के रंग क्या हैं?",
             "अधिकांश परंपराओं में बैंगनी या नीला; तीसरे रविवार (गॉडेट) में गुलाबी रंग का उपयोग भी होता है।"),
            ("क्या एडवेंट अवकाश है?",
             "यह अवकाश नहीं, मौसम है। क्रिसमस ही सार्वजनिक अवकाश होता है, और वह भी हर देश में नहीं।"),
        ],
        "script": """const add=(d,n)=>{const x=new Date(d);x.setUTCDate(x.getUTCDate()+n);return x;};
const hi=(d)=>d.toLocaleDateString('hi-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const sundayBefore=(d)=>{const dow=d.getUTCDay();const back=(dow===0)?7:dow;return add(d,-back);};
const calculate=()=>{const err=document.getElementById('error');
 const y=Math.floor(Number(document.getElementById('year').value));
 err.textContent='';
 if(!Number.isFinite(y)||y<1583||y>4099){err.textContent='वर्ष 1583 से 4099 के बीच भरें।';return;}
 const xmas=new Date(Date.UTC(y,11,25));
 const a4=sundayBefore(xmas),a1=add(a4,-21);
 document.getElementById('a1').textContent=hi(a1);
 document.getElementById('a2').textContent=hi(add(a1,7));
 document.getElementById('a3').textContent=hi(add(a1,14));
 document.getElementById('a4').textContent=hi(a4);
 document.getElementById('xmas').textContent=hi(xmas)+' ('+xmas.toLocaleDateString('hi-IN',{weekday:'long',timeZone:'UTC'})+')';
 document.getElementById('king').textContent=hi(add(a1,-7));
 document.getElementById('explain').textContent='एडवेंट '+hi(a1)+' से शुरू होकर क्रिसमस '+hi(xmas)+' पर समाप्त होता है — कुल '+((xmas-a1)/86400000)+' दिन।';};
document.getElementById('calculate').addEventListener('click',calculate);
document.getElementById('reset').addEventListener('click',()=>{document.getElementById('year').value='2026';calculate();});
document.getElementById('year').addEventListener('input',calculate);
calculate();""",
    },
    {
        "slug": "christ-the-king-sunday-calculator",
        "title": "क्राइस्ट द किंग संडे कैलकुलेटर | Christ the King | Friendly Calculator",
        "desc": "किसी भी वर्ष क्राइस्ट द किंग संडे की तिथि निकालें — एडवेंट से ठीक पहले वाला रविवार।",
        "tweet": "क्राइस्ट द किंग संडे और एडवेंट की तिथि तुरंत देखें।",
        "eyebrow": "चर्च कैलेंडर · हिंदी",
        "h1": "क्राइस्ट द किंग संडे कैलकुलेटर",
        "lede": "वर्ष भरें और क्राइस्ट द किंग संडे, एडवेंट 1 तथा क्रिसमस की तिथियाँ देखें।",
        "form_title": "वर्ष चुनें",
        "button": "तिथि निकालें",
        "fields": [
            field("year", "वर्ष", "2026", minv="1583", step="1"),
        ],
        "results": [result("king", "क्राइस्ट द किंग"), result("advent", "एडवेंट 1"), result("xmas", "क्रिसमस"),
                    result("until", "एडवेंट से कितने दिन पहले"), result("days", "आज से कितने दिन बाकी")],
        "formula_short": "क्राइस्ट द किंग = एडवेंट 1 − 7 दिन; एडवेंट 1 = क्रिसमस से पहले के चौथे रविवार से 21 दिन पहले।",
        "formula_heading": "गणना का नियम",
        "formula_html": "क्राइस्ट द किंग = एडवेंट का पहला रविवार − 7 दिन",
        "formula_note": "यह ईसाई वर्ष का अंतिम रविवार है और एडवेंट से ठीक एक सप्ताह पहले पड़ता है, इसलिए इसकी तिथि 20 से 26 नवंबर के बीच आती है।",
        "example_heading": "उदाहरण",
        "example": "2026 में एडवेंट 1 = 29 नवंबर है, इसलिए क्राइस्ट द किंग संडे 22 नवंबर 2026 पड़ेगा — एडवेंट से ठीक सात दिन पहले।",
        "limits_heading": "सीमाएँ",
        "limits": "यह पश्चिमी ग्रेगोरियन कैलेंडर के अनुसार है। कुछ देशों में यह दिन सार्वजनिक अवकाश है, भारत में सामान्यतः नहीं।",
        "extra": [
            "यह तिथि 20 से 26 नवंबर के बीच कभी भी पड़ सकती है, इसलिए हर साल उसे अलग से देखना पड़ता है। क्रिसमस के सप्ताह का दिन बदलने पर यह तारीख भी उसी हिसाब से खिसकती है।",
            "चर्च कैलेंडर में इसके बाद एडवेंट शुरू होता है और ईसाई वर्ष समाप्त हो जाता है। इसलिए वार्षिक योजना बनाते समय इस दिन को साल का अंतिम रविवार मानकर चलें।",
        ],
        "notes": [
            "यह हमेशा रविवार को पड़ता है।",
            "इसे 'सोलेम्निटी ऑफ़ क्राइस्ट द किंग' भी कहा जाता है।",
            "यह ईसाई वर्ष का अंतिम रविवार माना जाता है।",
        ],
        "faq": [
            ("क्राइस्ट द किंग संडे क्या है?",
             "ईसाई कैलेंडर का अंतिम रविवार, जो यीशु के राजत्व को समर्पित है और एडवेंट से एक सप्ताह पहले मनाया जाता है।"),
            ("यह तिथि क्यों बदलती है?",
             "क्योंकि यह एडवेंट पर निर्भर है, और एडवेंट क्रिसमस के सप्ताह के दिन पर निर्भर करता है।"),
            ("क्या यह अवकाश होता है?",
             "कुछ देशों में हाँ, भारत में सामान्यतः नहीं।"),
            ("एडवेंट से कितने दिन पहले?",
             "ठीक सात दिन पहले, यानी एक सप्ताह पहले के रविवार को।"),
        ],
        "script": """const add=(d,n)=>{const x=new Date(d);x.setUTCDate(x.getUTCDate()+n);return x;};
const hi=(d)=>d.toLocaleDateString('hi-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const sundayBefore=(d)=>{const dow=d.getUTCDay();const back=(dow===0)?7:dow;return add(d,-back);};
const calculate=()=>{const err=document.getElementById('error');
 const y=Math.floor(Number(document.getElementById('year').value));
 err.textContent='';
 if(!Number.isFinite(y)||y<1583||y>4099){err.textContent='वर्ष 1583 से 4099 के बीच भरें।';return;}
 const xmas=new Date(Date.UTC(y,11,25));
 const a1=add(sundayBefore(xmas),-21),king=add(a1,-7);
 const today=new Date();const t0=Date.UTC(today.getFullYear(),today.getMonth(),today.getDate());
 const diff=Math.round((king.getTime()-t0)/86400000);
 document.getElementById('king').textContent=hi(king)+' ('+king.toLocaleDateString('hi-IN',{weekday:'long',timeZone:'UTC'})+')';
 document.getElementById('advent').textContent=hi(a1);
 document.getElementById('xmas').textContent=hi(xmas);
 document.getElementById('until').textContent='7 दिन';
 document.getElementById('days').textContent=diff>=0?diff+' दिन बाद':Math.abs(diff)+' दिन पहले';
 document.getElementById('explain').textContent='क्राइस्ट द किंग '+hi(king)+' को है, और उसके अगले रविवार '+hi(a1)+' से एडवेंट शुरू होता है।';};
document.getElementById('calculate').addEventListener('click',calculate);
document.getElementById('reset').addEventListener('click',()=>{document.getElementById('year').value='2026';calculate();});
document.getElementById('year').addEventListener('input',calculate);
calculate();""",
    },
]


for _mod_name in ("hindi_church_pages", "hindi_community_pages", "hindi_calendar_pages", "hindi_bible_pages", "hindi_liturgy_pages", "hindi_giving_pages", "hindi_dharma_pages", "hindi_church_ops_pages", "hindi_history_pages"):
    try:  # native Hindi batches kept in their own modules
        _mod = __import__(_mod_name)
        PAGES.extend(_mod.pages(field, result))
    except Exception as _exc:  # keep the base pages buildable
        print(f"  {_mod_name} unavailable: {_exc}", file=sys.stderr)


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
