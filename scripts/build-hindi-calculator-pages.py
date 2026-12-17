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
