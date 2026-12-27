#!/usr/bin/env python3
"""Generate the MACT claim compensation calculator page.

Rules verified via web search in this session:
- Multiplier (Sarla Verma v. DTC, 2009): age 15-20 & 21-25 -> 18, 26-30 -> 17,
  31-35 -> 16, 36-40 -> 15, 41-45 -> 14, 46-50 -> 13, 51-55 -> 11,
  56-60 -> 10, 61-65 -> 8, above 65 -> 5.
- Future prospects (Pranay Sethi, 2017): salaried permanent: <40 +50%,
  40-50 +30%, 50-60 +15%; self-employed/fixed salary: <40 +40%,
  40-50 +25%, 50-60 +10%; 60+ -> none.
- Personal expenses (Sarla Verma): 1 dependent -> 1/2 deducted; 2-3 -> 1/3;
  4-6 -> 1/4; >6 -> 1/5.
- Conventional heads (Pranay Sethi base): loss of estate Rs 15,000;
  spousal/parental consortium Rs 40,000; funeral Rs 15,000; with 10%
  escalation every 3 years since 2017.
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://friendlycalculator.in"
TODAY = "18 December 2026"
SLUG = "mact-claim-compensation-calculator"
URL = f"{BASE}/calculators/{SLUG}.html"
TITLE = "MACT Claim Compensation Calculator (Sarla Verma + Pranay Sethi)"
DESC = ("Estimate motor-accident death or disability compensation under the Motor Vehicles Act: "
        "Sarla Verma multiplier by age, Pranay Sethi future prospects, personal-expense deduction "
        "and conventional heads — with a worked example and limitations.")

SHARED_JS = """function(v){"""

FIELDS = """
<label class="fc-field" for="{s}-i0">Deceased's / injured's age (years)<input id="{s}-i0" type="number" step="1" value="35" min="1" max="120" required><span class="fc-muted">Multiplier depends on this age (Sarla Verma table).</span></label>
<label class="fc-field" for="{s}-i1">Monthly income (₹)<input id="{s}-i1" type="number" step="any" value="30000" min="0" required></label>
<label class="fc-field" for="{s}-i2">Employment type<select id="{s}-i2"><option value="salaried" selected>Salaried (permanent job)</option><option value="self">Self-employed / fixed salary</option></select></label>
<label class="fc-field" for="{s}-i3">Number of dependent family members<input id="{s}-i3" type="number" step="1" value="3" min="0" max="30" required><span class="fc-muted">Dependants who lived off the deceased's income.</span></label>
<label class="fc-field" for="{s}-i4">Deceased was married<select id="{s}-i4"><option value="yes" selected>Yes</option><option value="no">No (bachelor)</option></select><span class="fc-muted">Affects the personal-expense deduction rule.</span></label>
<label class="fc-field" for="{s}-i5">Conventional heads to include<select id="{s}-i5" multiple size="5"><option value="estate" selected>Loss of estate (₹15,000 base)</option><option value="consortium" selected>Loss of spousal consortium (₹40,000 base)</option><option value="funeral" selected>Funeral expenses (₹15,000 base)</option><option value="parental">Parental/filial consortium — ₹40,000 each</option></select><span class="fc-muted">Base amounts per Pranay Sethi; escalate 10% every 3 years in practice.</span></label>
<label class="fc-field" for="{s}-i6">Eligible parents for parental/filial consortium<input id="{s}-i6" type="number" step="1" value="0" min="0" max="2"><span class="fc-muted">Enter the number supported by the case facts (0–2); otherwise leave the parental head unselected.</span></label>"""

JS = SHARED_JS + """
function multiplier(age){
  if(age<=25) return 18;
  if(age<=30) return 17;
  if(age<=35) return 16;
  if(age<=40) return 15;
  if(age<=45) return 14;
  if(age<=50) return 13;
  if(age<=55) return 11;
  if(age<=60) return 10;
  if(age<=65) return 8;
  return 5;
}
function prospects(age,emp){
  if(age>=60) return 0;
  const sal=emp==='salaried';
  if(age<40) return sal?50:40;
  if(age<50) return sal?30:25;
  return sal?15:10;
}
function deduction(dep,married){
  if(!married&&dep===0) return 0.5;
  if(dep<=1) return married?1/3:1/2;
  if(dep<=3) return 1/3;
  if(dep<=6) return 1/4;
  return 1/5;
}
const age=Math.round(v.v0),mi=v.v1,emp=v.v2,dep=Math.round(v.v3),married=v.v4==='yes',heads=v.v5,parentCount=Math.round(v.v6);
if(!(age>=1&&age<=120))throw new Error('Enter an age between 1 and 120.');
if(!(mi>=0&&mi<=100000000))throw new Error('Enter a valid monthly income.');
if(!(dep>=0&&dep<=30))throw new Error('Enter 0-30 dependants.');
if(!(Number.isInteger(parentCount)&&parentCount>=0&&parentCount<=2))throw new Error('Enter 0-2 eligible parents.');
const annual=mi*12;
const fp=prospects(age,emp);
const incomeWithFP=annual*(1+fp/100);
const ded=deduction(dep,married);
const yearlyDep=incomeWithFP*(1-ded);
const mult=multiplier(age);
const dependency=Math.round(yearlyDep*mult);
let conv=[],conventionalTotal=0;
if(Array.isArray(heads)){
  if(heads.includes('estate')){conv.push('Loss of estate: ₹15,000');conventionalTotal+=15000;}
  if(heads.includes('consortium')){conv.push('Loss of spousal consortium: ₹40,000');conventionalTotal+=40000;}
  if(heads.includes('funeral')){conv.push('Funeral expenses: ₹15,000');conventionalTotal+=15000;}
  if(heads.includes('parental')){
    if(parentCount<1)throw new Error('Enter at least 1 eligible parent or deselect parental consortium.');
    const parentalAmount=40000*parentCount;
    conv.push('Parental/filial consortium: ₹40,000 × '+parentCount+' = ₹'+parentalAmount.toLocaleString('en-IN'));
    conventionalTotal+=parentalAmount;
  }
}
const convText=conv.length?conv.join('\\n'):'(none selected)';
return 'Step 1 – Annual income: ₹'+annual.toLocaleString('en-IN')+
'\\nStep 2 – Future prospects ('+fp+'% per Pranay Sethi, age '+age+', '+ (emp==='salaried'?'salaried':'self-employed/fixed') +'): ₹'+Math.round(incomeWithFP).toLocaleString('en-IN')+
'\\nStep 3 – Personal expenses deducted: '+Math.round(ded*100)+'% ('+ (married?'married':'bachelor') +', '+dep+' dependant'+(dep===1?'':'s')+')'+
'\\nYearly loss of dependency: ₹'+Math.round(yearlyDep).toLocaleString('en-IN')+
'\\nStep 4 – Multiplier (Sarla Verma, age '+age+'): ×'+mult+
'\\nLoss of dependency: ₹'+dependency.toLocaleString('en-IN')+
'\\nStep 5 – Conventional heads (base, Pranay Sethi 2017):\\n'+convText+
'\\nEstimated total (dependency plus selected base conventional heads, before 10% era escalation): ₹'+(dependency+conventionalTotal).toLocaleString('en-IN')+
'\\nNote: tribunals also add amounts for pain & suffering, medical bills and disability in injury cases; the 10% escalation every 3 years since Pranay Sethi can raise the conventional heads.';"""

JS += "}"

EXAMPLE = ("A 35-year-old salaried employee earning ₹30,000/month with 3 dependants: annual income ₹3,60,000; "
           "future prospects +50% → ₹5,40,000; personal deduction 1/3 → yearly dependency ₹3,60,000; "
           "multiplier ×16 → <strong>loss of dependency ₹57,60,000</strong>. The three default conventional heads add "
           "₹70,000 at the 2017 base, giving ₹58,30,000 before era escalation.")


def ld():
    return json.dumps({"@context": "https://schema.org", "@graph": [
        {"@type": "WebApplication", "name": "MACT Claim Compensation Calculator", "url": URL,
         "applicationCategory": "FinanceApplication", "operatingSystem": "Any",
         "browserRequirements": "Requires JavaScript", "inLanguage": "en", "isAccessibleForFree": True,
         "offers": {"@type": "Offer", "price": "0", "priceCurrency": "INR"},
         "publisher": {"@type": "Organization", "name": "Friendly Calculator", "url": BASE + "/"}},
        {"@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": "Which cases does this calculator cover?",
             "acceptedAnswer": {"@type": "Answer", "text": "Motor-accident death and injury claims computed under the Motor Vehicles Act using the Sarla Verma multiplier method and the Pranay Sethi future-prospects additions, as followed by MACTs across India."}},
            {"@type": "Question", "name": "How is the multiplier chosen?",
             "acceptedAnswer": {"@type": "Answer", "text": "By the age of the deceased: 18 for ages up to 25, then reducing stepwise (17, 16, 15, 14, 13, 11, 10, 8) and 5 above 65, per the Sarla Verma table."}},
            {"@type": "Question", "name": "What are the conventional heads?",
             "acceptedAnswer": {"@type": "Answer", "text": "Pranay Sethi fixed loss of estate at Rs 15,000, loss of spousal consortium at Rs 40,000 and funeral expenses at Rs 15,000, with 10% escalation every three years; parental consortium is Rs 40,000 for each parent."}},
            {"@type": "Question", "name": "Is this a legal advice tool?",
             "acceptedAnswer": {"@type": "Answer", "text": "No. It is an educational estimator. Tribunals adjust income evidence, deductions and heads case by case; consult a lawyer for an actual claim."}},
        ]},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": BASE + "/"},
            {"@type": "ListItem", "position": 2, "name": "Calculators", "item": BASE + "/calculator/site-directory.html"},
            {"@type": "ListItem", "position": 3, "name": "MACT Claim Compensation Calculator", "item": URL}]},
    ]}, ensure_ascii=False)


def page():
    faq = [("Which cases does this calculator cover?",
            "Motor-accident death and injury claims computed under the Motor Vehicles Act using the Sarla Verma multiplier method and the Pranay Sethi future-prospects additions, as followed by MACTs across India."),
           ("How is the multiplier chosen?",
            "By the age of the deceased: 18 up to age 25, then reducing stepwise — 17, 16, 15, 14, 13, 11, 10, 8 — and 5 above 65, per the Sarla Verma table."),
           ("What are the conventional heads?",
            "Pranay Sethi (2017 Constitution Bench) fixed loss of estate at ₹15,000, loss of spousal consortium at ₹40,000 and funeral expenses at ₹15,000, to be escalated 10% every three years; parental/filial consortium is ₹40,000 for each parent."),
           ("What about injury (disablement) cases?",
            "Injury claims add medical expenses, pain and suffering, loss of amenities and disability-based loss of earning capacity. This tool estimates the death-claim dependency formula; treat injury results as indicative only."),
           ("Is this a legal advice tool?",
            "No. It is an educational estimator. Tribunals weigh income evidence, deductions and heads case by case; confirm figures with a lawyer before filing.")]
    faq_html = "".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in faq)
    fields = FIELDS.replace("{s}", SLUG)
    return f"""<!doctype html>
<html lang="en"><head>
<meta name="google-adsense-account" content="ca-pub-7201974268016404">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="{DESC}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{URL}">
<link rel="alternate" hreflang="en" href="{URL}">
<link rel="alternate" hreflang="x-default" href="{URL}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Friendly Calculator">
<meta property="og:title" content="{TITLE} | Friendly Calculator">
<meta property="og:description" content="{DESC}">
<meta property="og:url" content="{URL}">
<meta property="og:image" content="{BASE}/og-friendly-calculator.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{TITLE} | Friendly Calculator">
<meta name="twitter:description" content="{DESC}">
<meta name="twitter:image" content="{BASE}/og-friendly-calculator.png">
<meta name="publisher" content="Friendly Calculator">
<script type="application/ld+json">{ld()}</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-QVWQSEDRGL"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments);}}gtag('js',new Date());gtag('config','G-QVWQSEDRGL');</script>
<link rel="stylesheet" href="/assets/site-shell.css?v=20261130-original-simple-v1">
<link rel="stylesheet" href="/assets/site-search.css?v=1">
</head><body>
<header class="fc-global-header"><div class="fc-global-nav"><a class="fc-global-brand" href="/" aria-label="FRIENDLY CALCULATOR Home"><img class="fc-brand-mark" src="/assets/friendly-calculator-logo.svg" width="34" height="34" alt="Friendly Calculator logo" decoding="async"> <span>FRIENDLY <b>CALCULATOR</b></span></a><nav id="fc-primary-navigation" class="fc-global-links" aria-label="Main navigation"><a href="/">Home</a><a href="/calculator/finance-calculators.html">Finance</a><a href="/calculator/tax.html">Tax</a><a href="/calculator/everyday-calculators.html">Everyday</a><a href="/calculator/site-directory.html">All Calculators</a><a href="/blog/">Blog</a></nav></div></header>
<main class="fc-wrap">
<nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/calculator/site-directory.html">All Calculators</a> / MACT Claim Compensation Calculator</nav>
<header class="fc-hero"><p class="fc-muted">FREE ONLINE CALCULATOR · INDIA</p>
<h1>MACT Claim Compensation Calculator</h1>
<p class="fc-muted">Estimate motor-accident compensation the way Indian Motor Accident Claims Tribunals do: Sarla Verma multiplier by age, Pranay Sethi future prospects, personal-expense deduction and conventional heads. Everything runs in your browser.</p></header>
<section class="fc-content" data-fc-native-calculator aria-labelledby="{SLUG}-t">
<h2 id="{SLUG}-t">Enter the case details</h2>
<div class="fc-fields">{fields}</div>
<div class="fc-actions"><button class="fc-btn" id="{SLUG}-go" type="button">Calculate compensation</button></div>
<p class="fc-error" id="{SLUG}-e" role="alert" aria-live="polite"></p>
<h3>Result</h3>
<div class="fc-result" id="{SLUG}-r" aria-live="polite">—</div>
</section>
<section class="fc-content"><h2>Formula and method (step by step)</h2>
<p><strong>Step 1 — Annual income:</strong> monthly income × 12.</p>
<p><strong>Step 2 — Future prospects (Pranay Sethi, 2017):</strong> salaried permanent job: +50% (below 40), +30% (40–50), +15% (50–60). Self-employed or fixed salary: +40% (below 40), +25% (40–50), +10% (50–60). None above 60.</p>
<p><strong>Step 3 — Personal expenses (Sarla Verma):</strong> deduct ½ (single dependant / bachelor), ⅓ (2–3 dependants), ¼ (4–6 dependants) or ⅕ (more than 6) of the income computed in step 2.</p>
<p><strong>Step 4 — Multiplier (Sarla Verma table, by age):</strong> 18 up to 25 years; 17 (26–30); 16 (31–35); 15 (36–40); 14 (41–45); 13 (46–50); 11 (51–55); 10 (56–60); 8 (61–65); 5 above 65.</p>
<p><strong>Step 5 — Conventional heads (Pranay Sethi base):</strong> loss of estate ₹15,000; loss of spousal consortium ₹40,000; funeral expenses ₹15,000; parental/filial consortium ₹40,000 per parent — escalated 10% every three years in practice.</p>
<h2>Worked example</h2><p>{EXAMPLE}</p>
<h2>Important limitations</h2>
<p>Tribunals examine income evidence (salary slips, ITRs), notional income for non-earners, deductions specific to the case, split multipliers where dependants differ, and amounts for medical expenses, pain and suffering, and disability in injury claims. The 10% escalation on conventional heads every three years since Pranay Sethi is applied by many tribunals up to the date of decision. This page is an educational estimate, not legal advice; confirm every figure with your advocate and the tribunal's practice.</p></section>
<section class="fc-content fc-faq"><h2>Frequently asked questions</h2>{faq_html}</section>
<section class="fc-formula-source" data-fc-formula-source="v1" aria-labelledby="{SLUG}-fs">
<h2 id="{SLUG}-fs">Sources and verification</h2>
<p><strong>Formula or method used:</strong> loss of dependency = (annual income + future prospects) − personal expenses, × multiplier; plus Pranay Sethi conventional heads.</p>
<p><strong>Source and verification:</strong> Rules follow <em>Sarla Verma v. Delhi Transport Corporation</em> (2009) and <em>National Insurance Co. v. Pranay Sethi</em> (2017 Constitution Bench), as summarised on Indian Kanoon and legal-practice guides, and run entirely in your browser. See the <a href="/calculator/methodology.html">Friendly Calculator calculation methodology</a>. This page does not provide legal advice.</p>
<p class="fc-source-page"><strong>Calculator:</strong> MACT Claim Compensation Calculator. <strong>Updated:</strong> {TODAY}.</p>
</section>
<section class="fc-content"><h2>Related calculators</h2><p><a href="/calculators/years-since-historical-event-calculator.html">Years Since a Historical Event Calculator</a> · <a href="/calculator/finance-calculators.html">Finance Calculators</a> · <a href="/calculator/site-directory.html">Browse all calculators</a></p></section>
</main>
<footer class="fc-footer" style="background:#0b1928;color:#bdc9d4;padding:26px 0;margin-top:34px"><div style="width:min(1120px,92%);margin:auto;display:flex;justify-content:space-between;gap:18px;flex-wrap:wrap"><div><strong style="color:#fff">FRIENDLY CALCULATOR</strong><br><small>Practical tools for everyday calculations.</small></div><nav style="display:flex;gap:16px;flex-wrap:wrap" aria-label="Footer navigation"><a href="/calculator/about.html">About</a><a href="/calculator/privacy.html">Privacy</a><a href="/calculator/terms.html">Terms</a><a href="/calculator/site-directory.html">All Pages</a><a href="/calculator/contact.html">Contact</a></nav></div></footer>
<script>(()=>{{'use strict';
const els=["{SLUG}-i0","{SLUG}-i1","{SLUG}-i2","{SLUG}-i3","{SLUG}-i4","{SLUG}-i5","{SLUG}-i6"].map(i=>document.getElementById(i));
const result=document.getElementById('{SLUG}-r'),error=document.getElementById('{SLUG}-e');
function num(el){{const raw=el.value.trim(),n=Number(raw);return raw===''?NaN:n;}}
function run(){{error.textContent='';result.textContent='—';const v={{}};
els.forEach((el,n)=>{{v['v'+n]=(el.tagName==='SELECT'&&el.multiple)?Array.from(el.selectedOptions).map(o=>o.value):el.value;}});v.v0=Number(v.v0);v.v1=Number(v.v1);v.v3=Number(v.v3);v.v6=Number(v.v6);
try{{result.textContent=String(({JS})(v));}}catch(e){{error.textContent=e&&e.message?e.message:'Enter valid inputs.';}}}}
document.getElementById('{SLUG}-go').addEventListener('click',run);
els.forEach(el=>{{el.addEventListener('input',run);el.addEventListener('change',run);}});run();
if(typeof gtag==='function')gtag('event','calculator_used',{{calculator_page:location.pathname,calculator_action:'calculate'}});
}})();</script>
<script src="/assets/site-shell.js?v=20261205-locale-sticky-v1" defer></script>
<script src="/assets/site-search.js?v=1" defer></script>
</body></html>"""


def main():
    p = os.path.join(ROOT, "calculators", SLUG + ".html")
    with open(p, "w", encoding="utf-8") as f:
        f.write(page())
    # add to sitemaps if missing
    for sm in ("sitemap.xml", "sitemap-en.xml"):
        sp = os.path.join(ROOT, sm)
        s = open(sp, encoding="utf-8", errors="ignore").read()
        if URL not in s:
            s = s.replace("</urlset>", f'<url><loc>{URL}</loc><lastmod>2026-12-18</lastmod></url></urlset>')
            open(sp, "w", encoding="utf-8").write(s)
            print("added to", sm)
    print("created:", p)


if __name__ == "__main__":
    main()
