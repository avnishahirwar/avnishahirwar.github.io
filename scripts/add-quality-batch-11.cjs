#!/usr/bin/env node
'use strict';
// Quality batch 11: adds calculators that do not already exist in the catalogue.
// Each tool has its own formula, interpretation note and FAQ. Worked examples are
// computed from the default inputs so the published example always matches the maths.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

const DOMAIN = {
  finance: {app: 'FinanceApplication', label: 'Finance', note: 'This tool is educational and informational. It is not tax, investment, lending, accounting, legal or professional advice. Rates, fees, taxes and product terms differ by provider and country, so confirm the figures with the relevant institution before acting.'},
  health: {app: 'HealthApplication', label: 'Health', note: 'This tool gives general informational estimates only. It is not medical advice, a diagnosis or a treatment plan. Individual needs vary with age, health conditions, medicines and activity, so speak with a qualified health professional before changing diet, training or medication.'},
  science: {app: 'EducationalApplication', label: 'Science', note: 'This tool uses idealised textbook formulas for learning and quick estimates. Real systems include friction, losses, tolerances and measurement error. Do not use it as the only basis for safety-critical or regulated engineering design.'},
  math: {app: 'EducationalApplication', label: 'Mathematics', note: 'This tool applies standard textbook formulas to the values you enter. Check units and rounding, and confirm important results with a second method.'},
  business: {app: 'BusinessApplication', label: 'Business', note: 'This tool provides planning estimates from the figures you enter. Definitions vary between companies and accounting standards, so align the inputs with your own policies and verify results with a qualified accountant or adviser before making decisions.'},
  agri: {app: 'BusinessApplication', label: 'Agriculture', note: 'This tool gives planning estimates. Actual requirements depend on soil tests, crop variety, season, local recommendations and input quality. Follow advice from your local agricultural extension service before purchasing inputs.'}
};

const tools = [
  {slug:'car-loan-eligibility-calculator',name:'Car Loan Eligibility Calculator (Maximum Loan and Car Price)',desc:'Estimate the car loan a lender may offer from your income, existing EMIs, interest rate and tenure, and the car price your down payment can support.',domain:'finance',section:'loans-credit',
   fields:[['inc','Monthly net income (₹)','80000'],['emi0','Existing monthly EMIs (₹)','5000'],['foir','Share of income lenders allow for EMIs, FOIR (%)','50'],['rate','Interest rate (% per year)','9.5'],['yrs','Loan tenure (years)','5'],['down','Down payment you can pay (₹)','200000'],['ltv','Maximum loan as a percentage of the car price (%)','85']],
   guard:'v.inc>0&&v.emi0>=0&&v.foir>0&&v.foir<=80&&v.rate>=0&&v.rate<=40&&v.yrs>=1&&v.yrs<=10&&v.down>=0&&v.ltv>=50&&v.ltv<=100',guardMsg:'Check the income, FOIR (up to 80%), rate, tenure (1 to 10 years), down payment and loan share (50 to 100%).',
   calc:'v.xemi=Math.max(0,v.inc*v.foir/100-v.emi0);v.xr=v.rate/1200;v.xn=v.yrs*12;v.xloan=v.xr===0?v.xemi*v.xn:v.xemi*(1-Math.pow(1+v.xr,-v.xn))/v.xr;v.xprice=v.xloan+v.down;v.xmin=v.xprice*(1-v.ltv/100);v.xok=v.down>=v.xmin?1:0;',
   formula:'Maximum new EMI = income × FOIR ÷ 100 − existing EMIs. Maximum loan = EMI × (1 − (1 + r)^−n) ÷ r, where r is the monthly rate (annual rate ÷ 1200) and n is the number of months; if the rate is zero, loan = EMI × n. Car price you can afford = maximum loan + down payment. Minimum down payment lenders may ask = car price × (1 − loan share ÷ 100). The last row shows 1 if your down payment meets that minimum.',
   rows:[['Maximum new EMI you can carry','v.xemi'],['Maximum loan by income','v.xloan'],['Car price you can afford (loan + down payment)','v.xprice'],['Minimum down payment lenders may ask at that price','v.xmin'],['Your down payment is enough (1 = yes, 0 = no)','v.xok']],
   interpret:'This is an estimate of capacity, not an approval. Lenders also look at your credit score, job stability, age at the end of the loan and the car itself, and set the rate, tenure and loan share themselves. Insurance, registration and processing fees are usually extra, so check the on-road price. Keep total EMIs comfortably below your FOIR limit: a lower EMI is safer than the maximum you qualify for.',
   faq:[['What is FOIR and why does it matter?','Fixed Obligations to Income Ratio is the share of monthly income a lender lets you spend on EMIs. Many lenders use 40 to 55%. Enter the figure your lender quotes.'],['Does my credit score change the answer?','Yes, though not in this formula. A higher score can win a lower rate or a higher loan share. Enter the rate you were quoted for a better estimate.'],['Why is the down payment checked?','Lenders usually finance only part of the on-road price, so a minimum down payment is needed even if your income supports a bigger loan.'],['Is this an offer from a bank?','No. It is an independent estimate. Only a lender can approve a loan after checking your documents.']]},
  {slug:'credit-card-eligibility-checker',name:'Credit Card Eligibility Checker (Indicative Limit and Readiness)',desc:'Check whether your income, credit score and existing EMIs fit typical credit card criteria, with an indicative credit limit you can compare with issuers.',domain:'finance',section:'loans-credit',
   fields:[['inc','Monthly net income (₹)','50000'],['emi0','Existing monthly EMIs (₹)','5000'],['score','Credit score (300 to 900)','750'],['mult','Credit limit as a multiple of monthly income (often 2 to 5)','3'],['cards','Total limit on your existing credit cards (₹)','0']],
   guard:'v.inc>0&&v.emi0>=0&&v.score>=300&&v.score<=900&&v.mult>0&&v.mult<=10&&v.cards>=0',guardMsg:'Check the income, score (300 to 900), multiple (up to 10) and card limits.',
   calc:'v.xlim=v.inc*v.mult;v.xroom=Math.max(0,v.xlim-v.cards);v.xemip=v.emi0/v.inc*100;v.xsc=v.score>=750?1:0;v.xb=v.xemip<=50?1:0;',
   formula:'Indicative total credit limit = monthly income × the multiple you enter. Room left = that limit minus the total limit on your existing cards (never below zero). Existing EMI share = existing EMIs ÷ income × 100. Two readiness flags show 1 when your score is at least 750 and when your EMI share is at most 50%. These cut-offs are common rules of thumb, not any issuer\'s rule.',
   rows:[['Indicative total credit limit','v.xlim'],['Room left after your existing cards','v.xroom'],['Existing EMIs as a share of income (%)','v.xemip'],['Credit score is 750 or higher (1 = yes, 0 = no)','v.xsc'],['EMIs are 50% of income or less (1 = yes, 0 = no)','v.xb']],
   interpret:'Issuers set their own minimum income, score and limit, and many show an eligibility check on their own site that does not affect your score. Each full application can leave a hard inquiry on your report, so avoid applying to several cards in a short time. If a flag shows 0, a few months of on-time payments and lower card use can improve your chances. A multiple of 2 to 5 is a typical range, not a promise of any limit.',
   faq:[['What credit score do I need for a credit card?','Many issuers prefer 750 or higher for good cards, though some offer cards with a lower score and a smaller limit or a security deposit.'],['How is the credit limit decided?','By the issuer, from your income, score, existing debt and repayment history. This tool uses an income multiple you choose as a rough guide.'],['Does checking eligibility hurt my score?','A soft check on an issuer\'s page usually does not. A full application usually adds a hard inquiry, so apply only when your odds look good.'],['Can this guarantee approval?','No. Only the issuer can approve a card after reviewing your application and documents.']]}
];

// ---------------------------------------------------------------- helpers
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fmt = (n, d) => new Intl.NumberFormat('en-IN', {maximumFractionDigits: d}).format(n);

function evalTool(t) {
  const v = {};
  for (const [k, , val] of t.fields) v[k] = Number(val);
  // eslint-disable-next-line no-new-func
  new Function('v', t.calc || '')(v);
  const guard = new Function('v', 'return (' + (t.guard || '1') + ');')(v);
  if (!(guard > 0)) throw new Error(t.slug + ': default inputs violate the guard');
  const out = t.rows.map(([label, expr]) => {
    const value = new Function('v', 'return (' + expr + ');')(v);
    if (!Number.isFinite(value)) throw new Error(t.slug + ': row "' + label + '" is not finite with default inputs');
    return [label, value];
  });
  return {v, out};
}

function exampleText(t) {
  const {out} = evalTool(t);
  const d = t.digits || 2;
  const inputs = t.fields.map(([, label, val]) => label.replace(/\s*\(.*?\)\s*$/, '').replace(/:.*$/, '') + ' ' + fmt(Number(val), 6)).join(', ');
  const results = out.map(([l, val]) => l + ' = ' + fmt(val, d)).join('; ');
  return 'With ' + inputs + ', the calculator gives: ' + results + '.';
}

function page(t) {
  const dom = DOMAIN[t.domain];
  const url = 'https://friendlycalculator.in/calculators/' + t.slug + '.html';
  const d = t.digits || 2;
  const fields = t.fields.map(([k, l, val]) => '<label>' + esc(l) + '<input name="' + k + '" type="number" min="0" step="any" value="' + val + '" required></label>').join('');
  const assigns = t.fields.map(([k]) => 'v.' + k + '=Number(fd.get(\'' + k + '\'));').join('');
  const rowsJs = t.rows.map(([l, e]) => '[' + JSON.stringify(l) + ',v=>' + e + ']').join(',');
  const guard = t.guard || '1';
  const guardMsg = t.guardMsg || 'Enter valid values.';
  const faq = t.faq.map(([q, a]) => '<details><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>').join('');
  const ld = {'@context': 'https://schema.org', '@type': 'WebApplication', name: t.name, applicationCategory: dom.app, operatingSystem: 'Any', isAccessibleForFree: true, url, description: t.desc};
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>' + esc(t.name) + ' | Friendly Calculator</title>'
    + '<meta name="description" content="' + esc(t.desc) + ' Free calculator with formula, worked example and limitations.">'
    + '<meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="' + url + '">'
    + '<link rel="stylesheet" href="/assets/site-shell.css"><link rel="stylesheet" href="/assets/site-chrome.css?v=1">'
    + '<meta property="og:type" content="website"><meta property="og:site_name" content="Friendly Calculator"><meta property="og:title" content="' + esc(t.name) + ' | Friendly Calculator"><meta property="og:description" content="' + esc(t.desc) + '"><meta property="og:url" content="' + url + '">'
    + '<meta property="og:image" content="https://friendlycalculator.in/og-friendly-calculator.png"><meta property="og:image:alt" content="Friendly Calculator — ' + esc(t.name) + '">'
    + '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="' + esc(t.name) + ' | Friendly Calculator"><meta name="twitter:description" content="' + esc(t.desc) + '"><meta name="twitter:image" content="https://friendlycalculator.in/og-friendly-calculator.png">'
    + '<script type="application/ld+json">' + JSON.stringify(ld) + '</script>'
    + '<style>body{margin:0;background:#f5f7f9;color:#172638;font:16px/1.7 system-ui,-apple-system,Segoe UI,sans-serif}.wrap{width:min(920px,92%);margin:auto}.hero{padding:30px 0 10px}.hero h1{font-size:clamp(1.9rem,5vw,2.8rem);line-height:1.12}.muted{color:#596b7c}.panel,.content{background:#fff;border:1px solid #dfe5eb;border-radius:14px;padding:20px;margin:18px 0}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.grid label{display:grid;gap:6px;font-weight:700}.grid input{padding:11px;border:1px solid #b8c5d0;border-radius:8px;font:inherit}.grid button{grid-column:1/-1;padding:12px;background:#174d72;color:#fff;border:0;border-radius:8px;font-weight:750;font:inherit;cursor:pointer}.result{margin-top:16px;padding:14px;background:#edf3f7;border-radius:10px}details{border-top:1px solid #e3e9ee;padding:8px 0}summary{cursor:pointer;font-weight:700}@media(max-width:620px){.grid{grid-template-columns:1fr}}</style></head>'
    + '<body><header class="fc-global-header"><div class="fc-global-nav"><a class="fc-global-brand" href="/" aria-label="Friendly Calculator home"><img class="fc-brand-mark" src="/assets/friendly-calculator-logo.svg" width="34" height="34" alt="Friendly Calculator logo"> <span>FRIENDLY <b>CALCULATOR</b></span></a><nav class="fc-global-links" aria-label="Primary navigation"><a href="/">Home</a><a href="/calculator/finance-calculators.html">Finance</a><a href="/calculator/everyday-calculators.html">Everyday</a><a href="/calculator/site-directory.html">All Calculators</a></nav></div></header>'
    + '<main class="wrap"><nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/calculator/site-directory.html">All calculators</a> / ' + esc(t.name) + '</nav>'
    + '<section class="hero"><p class="muted">FRIENDLY CALCULATOR · ' + esc(dom.label.toUpperCase()) + '</p><h1>' + esc(t.name) + '</h1><p class="muted">' + esc(t.desc) + '</p></section>'
    + '<section class="panel"><h2>Enter your values</h2><form id="calcForm" class="grid">' + fields + '<button type="submit">Calculate</button></form><div id="result" class="result" hidden aria-live="polite"></div></section>'
    + '<section class="content"><h2>Formula and methodology</h2><p>' + esc(t.formula) + '</p><h2>Worked example</h2><p>' + esc(exampleText(t)) + '</p><h2>How to read the result</h2><p>' + esc(t.interpret) + '</p></section>'
    + '<section class="content"><h2>Frequently asked questions</h2>' + faq + '</section>'
    + '<section class="content"><h2>Assumptions and limitations</h2><p>' + esc(dom.note) + '</p><p><a href="/calculator/site-directory.html">Browse all calculators</a> · <a href="/calculator/methodology.html">Calculation methodology</a> · <a href="/developers/">Developer guide</a> · <a href="/embed/">Free Embed Builder</a></p></section></main>'
    + '<footer class="fc-global-footer"><div class="fc-global-footer-inner"><a href="/calculator/about.html">About</a><a href="/calculator/methodology.html">Methodology</a><a href="/calculator/contact.html">Contact</a><a href="/calculator/privacy.html">Privacy</a><a href="/calculator/terms.html">Terms</a><a href="/calculator/disclaimer.html">Disclaimer</a><a href="/calculator/site-directory.html">All pages</a></div></footer>'
    + '<script>(()=>{const f=document.getElementById(\'calcForm\'),o=document.getElementById(\'result\'),rows=[' + rowsJs + '];f.addEventListener(\'submit\',e=>{e.preventDefault();const fd=new FormData(f),v={};' + assigns
    + 'if(Object.values(v).some(x=>!Number.isFinite(x)||x<0)){o.textContent=\'Enter valid non-negative values.\';o.hidden=false;return;}'
    + 'try{' + (t.calc || '') + 'const g=(' + guard + ');if(!(g>0))throw Error(' + JSON.stringify(guardMsg) + ');'
    + 'o.innerHTML=\'<h3>Your result</h3>\'+rows.map(([l,fn])=>\'<p><strong>\'+l+\':</strong> \'+new Intl.NumberFormat(\'en-IN\',{maximumFractionDigits:' + d + '}).format(fn(v))+\'</p>\').join(\'\');o.hidden=false;}catch(err){o.textContent=err.message;o.hidden=false;}});})();</script>'
    + '<script src="/assets/site-shell.js" defer></script><script src="/assets/site-chrome.js?v=1" defer></script></body></html>';
}

// ---------------------------------------------------------------- run
const callDir = path.join(root, 'calculators');
const added = [];
const skipped = [];
for (const t of tools) {
  const file = path.join(callDir, t.slug + '.html');
  if (fs.existsSync(file)) { skipped.push(t.slug); continue; }
  fs.writeFileSync(file, page(t));
  added.push(t);
}

// Follow the repository pipeline: pages go in calculators/, search-index entries go in the
// additions file (merged by scripts/merge-search-index.cjs), and the directory, sitemaps and
// count surfaces are regenerated by their own scripts.
const ap = path.join(root, 'assets/calculator-search-index-additions.json');
const additions = JSON.parse(fs.readFileSync(ap, 'utf8'));
const catName = {finance: 'Finance', health: 'Health', science: 'Physics', math: 'Mathematics, Numbers & Statistics', business: 'Business', agri: 'Agriculture & Rural Finance'};
for (const t of added) {
  const url = '/calculators/' + t.slug + '.html';
  if (!additions.some(x => x.url === url)) additions.push({name: t.name, url, category: catName[t.domain], keywords: (t.name + ' ' + t.desc).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(), description: t.desc});
}
fs.writeFileSync(ap, JSON.stringify(additions, null, 2) + '\n');

console.log('Added ' + added.length + ' calculators; skipped ' + skipped.length + (skipped.length ? ' (' + skipped.join(', ') + ')' : '') + '.');
