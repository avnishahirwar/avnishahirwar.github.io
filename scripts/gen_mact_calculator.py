#!/usr/bin/env python3
"""Generate the MACT fatal-claim dependency calculator page.

Legal-method boundaries and assumptions:
- Scope: fatal motor-accident loss of dependency only. Injury and disability awards are outside this tool.
- Multiplier: age up to and including 15 -> 15 with a separate Second Schedule-based assessment (not calculated here); ages 16-25 -> 18, 26-30 -> 17, 31-35 -> 16, 36-40 -> 15, 41-45 -> 14, 46-50 -> 13, 51-55 -> 11, 56-60 -> 9, 61-65 -> 7, above 65 -> 5.
- Future prospects (Pranay Sethi, 2017): salaried permanent: <40 +50%, 40-50 +30%, 50-60 +15%; self-employed/fixed salary: <40 +40%, 40-50 +25%, 50-60 +10%; 60+ -> none.
- Personal expenses (Sarla Verma): 1 dependent -> 1/2; 2-3 -> 1/3; 4-6 -> 1/4; more than 6 -> 1/5.
- Conventional heads: 2017 base is ₹15,000 loss of estate, ₹40,000 spousal consortium and ₹15,000 funeral expenses. Hasina Yasmin (2026 INSC 1344) provides ₹77,000 for qualifying disposed matters (31 Oct 2020–30 Oct 2023), ₹84,700 for qualifying disposed matters (31 Oct 2023–30 Oct 2026), and ₹93,170 for qualifying pending matters disposed of (31 Oct 2026–30 Oct 2029); eligibility conditions apply. Parents/siblings are not auto-counted as consortium recipients; separate discretionary loss-of-love-and-affection is excluded here.
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://friendlycalculator.in"
TODAY = "18 December 2026"
SLUG = "mact-claim-compensation-calculator"
URL = f"{BASE}/calculators/{SLUG}.html"
TITLE = "MACT Claim Compensation Calculator (Sarla Verma + Pranay Sethi)"
DESC = ("Estimate fatal motor-accident dependency compensation in India using accepted income, future prospects and the Sarla Verma multiplier. Includes a case-status-aware conventional-head schedule and legal limitations.")

SHARED_JS = """const isLeap=y=>(y%4===0&&y%100!==0)||y%400===0;"""

FIELDS = """
<label class="fc-field" for="{s}-i0">Age of deceased (years)<input id="{s}-i0" type="number" step="1" value="35" min="0" max="120" required><span class="fc-muted">For ages 15 or younger, this simplified dependency calculator stops and explains the separate legal method.</span></label>
<label class="fc-field" for="{s}-i1">Monthly income or legally accepted notional income (₹)<input id="{s}-i1" type="number" step="any" value="30000" min="0" required></label>
<label class="fc-field" for="{s}-i2">Employment type<select id="{s}-i2"><option value="salaried" selected>Salaried (permanent job)</option><option value="self">Self-employed / fixed salary</option></select></label>
<label class="fc-field" for="{s}-i3">Number of dependent family members<input id="{s}-i3" type="number" step="1" value="3" min="1" max="30" required><span class="fc-muted">Enter at least one person who depended on the deceased's income. If there were no dependants, this tool does not estimate loss of dependency.</span></label>
<label class="fc-field" for="{s}-i4">Deceased was married<select id="{s}-i4"><option value="yes" selected>Yes</option><option value="no">No (unmarried)</option></select><span class="fc-muted">Only a surviving spouse may be included for spousal consortium under this schedule.</span></label>
<label class="fc-field" for="{s}-i5">Conventional heads to include<select id="{s}-i5" multiple size="3"><option value="estate" selected>Loss of estate</option><option value="consortium" selected>Spousal consortium (if applicable)</option><option value="funeral" selected>Funeral expenses</option></select><span class="fc-muted">The monetary amounts depend on the applicable case-status schedule below.</span></label>
<label class="fc-field" for="{s}-i6">Conventional-head schedule<select id="{s}-i6"><option value="base2017" selected>2017 base schedule — ₹70,000 total</option><option value="disposed2020">Eligible disposed case: 31 Oct 2020–30 Oct 2023 — ₹77,000 total</option><option value="disposed2023">Eligible disposed case: 31 Oct 2023–30 Oct 2026 — ₹84,700 total</option><option value="pending2026">Eligible pending case: 31 Oct 2026–30 Oct 2029 — ₹93,170 total</option></select><span class="fc-muted">Select by final disposal date. Disposed-case schedules require no 10% enhancement having been applied since 31 Oct 2020, no excluded compromise/settlement, and no conventional-head award above the Pranay Sethi base; no interest is calculated on any enhanced amount. Pending-case schedule requires the matter to have been pending before a Tribunal, High Court or Supreme Court.</span></label>
"""

JS = SHARED_JS + """
const isLeap=y=>(y%4===0&&y%100!==0)||y%400===0;
function multiplier(age){
  if(age<=15) return 15;
  if(age<=25) return 18;
  if(age<=30) return 17;
  if(age<=35) return 16;
  if(age<=40) return 15;
  if(age<=45) return 14;
  if(age<=50) return 13;
  if(age<=55) return 11;
  if(age<=60) return 9;
  if(age<=65) return 7;
  return 5;
}
function prospects(age,emp){
  if(age<=15||age>=60) return 0;
  const sal=emp==='salaried';
  if(age<40) return sal?50:40;
  if(age<50) return sal?30:25;
  return sal?15:10;
}
function deduction(dep){
  if(dep<=1) return 1/2;
  if(dep<=3) return 1/3;
  if(dep<=6) return 1/4;
  return 1/5;
}
const age=Math.round(v.v0),mi=v.v1,emp=v.v2,dep=Math.round(v.v3),married=v.v4==='yes',heads=v.v5,schedule=v.v6;
if(!(age>=0&&age<=120))throw new Error('Enter a valid age from 0 to 120.');
if(age<=15)throw new Error('For a deceased aged 15 or younger, the Supreme Court directs multiplier 15 with a Second Schedule-based assessment (Reshma Kumari). Notional income and statutory adjustments require case-specific legal review; this simplified adult dependency formula does not calculate that assessment.');
if(!(mi>=0&&mi<=100000000))throw new Error('Enter a valid monthly or legally accepted notional income.');
if(!(dep>=1&&dep<=30))throw new Error('Enter at least 1 dependent (up to 30). If there were no dependants, this tool does not estimate loss of dependency; eligible conventional heads are a separate legal question.');
const annual=mi*12;
const fp=prospects(age,emp);
const incomeWithFP=annual*(1+fp/100);
const ded=deduction(dep);
const yearlyDep=incomeWithFP*(1-ded);
const mult=multiplier(age);
const dependency=Math.round(yearlyDep*mult);
const scheduleData={
  base2017:{estate:15000,consortium:40000,funeral:15000,label:'Pranay Sethi 2017 base schedule',note:'2017 base schedule. If the final disposal date or procedural history is later, check whether a Hasina Yasmin schedule applies.'},
  disposed2020:{estate:16500,consortium:44000,funeral:16500,label:'Hasina Yasmin disposed-case band (31 Oct 2020–30 Oct 2023)',note:'Use only for a case finally disposed of in this period where the 10% enhancement had not been applied, conventional heads were not already above the Pranay Sethi base, and the matter was not settled by excluded compromise, Lok Adalat or joint memo. No interest is calculated on the enhanced amount.'},
  disposed2023:{estate:18150,consortium:48400,funeral:18150,label:'Hasina Yasmin disposed-case band (31 Oct 2023–30 Oct 2026)',note:'Use only for a case finally disposed of in this period where the 10% enhancement had not been applied, conventional heads were not already above the Pranay Sethi base, and the matter was not settled by excluded compromise, Lok Adalat or joint memo. No interest is calculated on the enhanced amount.'},
  pending2026:{estate:19965,consortium:53240,funeral:19965,label:'Hasina Yasmin pending-case band (31 Oct 2026–30 Oct 2029)',note:'Use only if the matter was pending before a Tribunal, High Court or Supreme Court and is finally disposed of during this period.'}
};
const selectedSchedule=scheduleData[schedule]||scheduleData.base2017;
const estateAmount=selectedSchedule.estate,consortiumAmount=selectedSchedule.consortium,funeralAmount=selectedSchedule.funeral;
let conv=[],conventionalTotal=0;
if(Array.isArray(heads)){
  if(heads.includes('estate')){conv.push('Loss of estate: ₹'+estateAmount.toLocaleString('en-IN'));conventionalTotal+=estateAmount;}
  if(heads.includes('consortium')){
    if(married){conv.push('Spousal consortium: ₹'+consortiumAmount.toLocaleString('en-IN'));conventionalTotal+=consortiumAmount;}
    else conv.push('Spousal consortium: not included (no surviving spouse selected).');
  }
  if(heads.includes('funeral')){conv.push('Funeral expenses: ₹'+funeralAmount.toLocaleString('en-IN'));conventionalTotal+=funeralAmount;}
}
const convText=conv.length?conv.join(' | '):'(none selected)';
const scheduleLabel=selectedSchedule.label;
const legalNote=selectedSchedule.note;
return [
'Step 1 – Annual income: ₹'+annual.toLocaleString('en-IN'),
'Step 2 – Future prospects ('+fp+'% per Pranay Sethi, age '+age+', '+(emp==='salaried'?'salaried':'self-employed/fixed')+'): ₹'+Math.round(incomeWithFP).toLocaleString('en-IN'),
'Step 3 – Personal expenses deducted: '+Math.round(ded*100)+'% ('+(married?'married':'unmarried')+', '+dep+' dependant'+(dep===1?'':'s')+')',
'Yearly loss of dependency: ₹'+Math.round(yearlyDep).toLocaleString('en-IN'),
'Step 4 – Multiplier (Sarla Verma, age '+age+'): ×'+mult,
'Loss of dependency: ₹'+dependency.toLocaleString('en-IN'),
'Step 5 – Conventional heads ('+scheduleLabel+'): '+convText,
'Conventional heads subtotal: ₹'+conventionalTotal.toLocaleString('en-IN'),
'Estimated total: ₹'+(dependency+conventionalTotal).toLocaleString('en-IN'),
'Legal scope: This tool estimates fatal-claim loss of dependency only; it does not calculate injury/disability awards.',
legalNote,
'Under Hasina Yasmin (2026 INSC 1344), eligible parents/siblings may be considered for a discretionary ₹15,000–₹40,000 loss-of-love-and-affection amount in pending matters only; this tool does not calculate it and no 10% enhancement applies to that amount.',
'Already-disposed matters may seek recalculation only where the Supreme Court conditions are met (including no prior 10% enhancement and no excluded compromise/settlement); this tool does not decide eligibility.'
].join(' | ');
"""

EXAMPLE = ("A 35-year-old salaried employee earning ₹30,000/month with 3 dependants: annual income ₹3,60,000; "
           "future prospects +50% → ₹5,40,000; personal deduction 1/3 → yearly dependency ₹3,60,000; "
           "multiplier ×16 → <strong>loss of dependency ₹57,60,000</strong>, plus ₹70,000 conventional heads at the 2017 base schedule, for a base estimate of ₹58,30,000.")


def ld():
    return json.dumps({"@context": "https://schema.org", "@graph": [
        {"@type": "WebApplication", "name": "MACT Claim Compensation Calculator", "url": URL,
         "applicationCategory": "FinanceApplication", "operatingSystem": "Any",
         "browserRequirements": "Requires JavaScript", "inLanguage": "en", "isAccessibleForFree": True,
         "offers": {"@type": "Offer", "price": "0", "priceCurrency": "INR"},
         "publisher": {"@type": "Organization", "name": "Friendly Calculator", "url": BASE + "/"}},
        {"@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": "Which cases does this calculator cover?",
             "acceptedAnswer": {"@type": "Answer", "text": "Fatal motor-accident dependency claims only. The tool does not calculate injury or disability awards."}},
            {"@type": "Question", "name": "How is the multiplier chosen?",
             "acceptedAnswer": {"@type": "Answer", "text": "For ages up to and including 15, multiplier 15 with a Second Schedule-based assessment applies; ages 16-25 use multiplier 18, then the Sarla Verma table: 17, 16, 15, 14, 13, 11, 9, 7 and 5 above 65."}},
            {"@type": "Question", "name": "What are the conventional heads?",
             "acceptedAnswer": {"@type": "Answer", "text": "Pranay Sethi sets the 2017 base at Rs 15,000 loss of estate, Rs 40,000 spousal consortium and Rs 15,000 funeral expenses. Under Hasina Yasmin (2026 INSC 1344), qualifying disposed-case totals are Rs 77,000 (31 Oct 2020–30 Oct 2023) and Rs 84,700 (31 Oct 2023–30 Oct 2026); qualifying pending cases disposed of 31 Oct 2026–30 Oct 2029 use Rs 93,170. Eligibility conditions apply."}},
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
            "Fatal motor-accident dependency claims only. The tool does not calculate injury or disability awards."),
           ("How is the multiplier chosen?",
            "For ages up to and including 15, multiplier 15 and a Second Schedule-based assessment apply; ages 16–25 use multiplier 18, then reducing stepwise — 17, 16, 15, 14, 13, 11, 9, 7 — and 5 above 65."),
           ("What are the conventional heads?",
            "The 2017 base is ₹15,000 loss of estate, ₹40,000 spousal consortium and ₹15,000 funeral expenses. Hasina Yasmin (2026 INSC 1344) clarifies the escalation bands and that the ₹40,000 Pranay Sethi amount is spousal consortium only."),
           ("What about injury (disablement) cases?",
            "This calculator does not calculate injury or disability awards. Those claims require separate heads such as medical expenses, pain and suffering, loss of amenities and disability-based loss of earning capacity."),
           ("What happens for a deceased aged below 15?",
            "The Supreme Court has directed multiplier 15 for a deceased aged up to and including 15, with a Second Schedule-based assessment. This simplified adult dependency formula does not calculate that separate assessment; notional income and statutory adjustments require legal review."),
           ("Which conventional-head schedule should I select?",
            "Choose the schedule by final disposal date: the 2017 base; 31 October 2020–30 October 2023 (₹77,000); 31 October 2023–30 October 2026 (₹84,700); or eligible pending matters disposed of 31 October 2026–30 October 2029 (₹93,170). The disposed-case bands require that no 10% enhancement was previously applied, the conventional heads were not already above the Pranay Sethi base, and the case was not settled through excluded compromise, Lok Adalat or joint memo. Enhanced amounts do not carry interest."),
           ("Is this a legal advice tool?",
            "No. It is an educational estimator. Tribunals weigh income evidence, deductions and heads case by case; confirm figures with a lawyer before filing.")]
    faq_html = "".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in faq)
    fields = FIELDS.replace("{s}", SLUG)
    return f"""<!doctype html>
<html lang="en"><head>
<meta name="google-adsense-account" content="ca-pub-7201974268016404">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>MACT Claim Compensation Calculator | Friendly Calculator</title>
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
<p class="fc-muted">Estimate loss of dependency in fatal motor-accident claims in India. Injury and disability awards are not calculated.</p></header>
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
<p><strong>Step 4 — Multiplier:</strong> ages 15 or younger require multiplier 15 with the separate Second Schedule-based assessment (not calculated here). For this calculator's adult dependency method, age 16–25 uses 18; then 17 (26–30), 16 (31–35), 15 (36–40), 14 (41–45), 13 (46–50), 11 (51–55), 9 (56–60), 7 (61–65) and 5 above 65.</p>
<p><strong>Step 5 — Conventional heads:</strong> the 2017 base is ₹15,000 for loss of estate, ₹40,000 for spousal consortium and ₹15,000 for funeral expenses. A separate schedule is available for qualifying pending cases disposed of from 31 October 2026 to 30 October 2029: ₹19,965, ₹53,240 and ₹19,965 respectively (₹93,170 in total). The ₹40,000 Pranay Sethi consortium amount is for a spouse; parents/siblings are not auto-counted as consortium recipients in this calculator.</p>
<h2>Worked example</h2><p>{EXAMPLE}</p>
<h2>Important limitations</h2>
<p>This tool is limited to fatal-claim loss of dependency; it does not calculate injury or disability awards. For children below 15, multiplier 15 applies with a Second Schedule-based assessment; this simplified formula intentionally stops because notional income and statutory adjustments require separate legal assessment. Under <em>Hasina Yasmin &amp; Others v. National Insurance Co. Ltd.</em> (2026 INSC 1344, 25 November 2026), conventional-head escalation depends on case-disposal period and procedural status, not simply the accident date. Eligible pending matters disposed of between 31 October 2026 and 30 October 2029 use the ₹93,170 schedule shown above. Certain already-disposed matters may apply for recomputation only if the conditions are met; no such eligibility or interest is calculated here. For parents/siblings, the judgment allows a discretionary ₹15,000–₹40,000 loss-of-love-and-affection amount in pending matters only, without 10% escalation; this calculator excludes it from the numeric total. Verify facts and procedural eligibility with your advocate.</p></section>
<section class="fc-content fc-faq"><h2>Frequently asked questions</h2>{faq_html}</section>
<section class="fc-formula-source" data-fc-formula-source="v1" aria-labelledby="{SLUG}-fs">
<h2 id="{SLUG}-fs">Sources and verification</h2>
<p><strong>Formula or method used:</strong> loss of dependency = (annual income + future prospects) − personal expenses, × multiplier; plus Pranay Sethi conventional heads.</p>
<p><strong>Primary judgments:</strong> <a href="https://api.sci.gov.in/supremecourt/2013/38980/38980_2013_Judgement_31-Oct-2017.pdf" target="_blank" rel="noopener noreferrer"><em>National Insurance Co. v. Pranay Sethi</em> (Supreme Court, 31 October 2017)</a>; <a href="https://api.sci.gov.in/supremecourt/2019/34916/34916_2019_6_1502_39151_Judgement_18-Oct-2022.pdf" target="_blank" rel="noopener noreferrer"><em>Divya v. National Insurance Co. Ltd.</em> (Supreme Court, 18 October 2022; applying the age-15 multiplier rule affirmed in Reshma Kumari)</a>; <a href="https://www.livelaw.in/pdf_upload/2026/12/11/507212025310176479judgement25-nov-2026-717103.pdf" target="_blank" rel="noopener noreferrer"><em>Hasina Yasmin v. National Insurance Co. Ltd.</em> (2026 INSC 1344, 25 November 2026)</a>. See the <a href="/calculator/methodology.html">Friendly Calculator calculation methodology</a>. This calculator is informational and not legal advice.</p>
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
els.forEach((el,n)=>{{v['v'+n]=(el.tagName==='SELECT'&&el.multiple)?Array.from(el.selectedOptions).map(o=>o.value):el.value;}});v.v0=Number(v.v0);v.v1=Number(v.v1);v.v3=Number(v.v3);
try{{result.textContent=String((function(v){{{JS}}})(v));}}catch(e){{error.textContent=e&&e.message?e.message:'Enter valid inputs.';}}}}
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
