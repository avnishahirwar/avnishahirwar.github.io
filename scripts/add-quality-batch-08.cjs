#!/usr/bin/env node
'use strict';
// Quality batch 08: adds calculators that do not already exist in the catalogue.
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
  {slug:'old-vs-new-tax-regime-calculator',name:'Old vs New Tax Regime Calculator (80C, 80D, TDS)',desc:'Compare income tax under the old and new regime for a salaried resident individual, see how much 80C and 80D save, and the estimated monthly TDS on salary.',domain:'finance',section:'tax-payroll',
   fields:[['gross','Annual gross salary (₹)','1500000'],['age','Your age (years)','35'],['c80','80C investments: PPF, ELSS, EPF, life insurance, tuition (₹)','150000'],['dself','80D health insurance premium for self and family (₹)','25000'],['dpar','80D health insurance premium for parents (₹)','30000'],['parsr','Parents are senior citizens (1 = yes, 0 = no)','0'],['nps','Extra NPS contribution, 80CCD(1B) (₹)','50000'],['hl','Home loan interest on a self-occupied house (₹)','200000'],['hra','HRA exemption you can claim (₹)','120000']],guard:'(v.gross<=5000000&&v.gross>0&&v.age>0&&v.age<120)',guardMsg:'This tool supports salary up to ₹50,00,000, because higher incomes attract surcharge. Use the Income Tax Calculator for surcharge cases.',
   calc:'function sl(x,s){var t=0,p=0;for(var i=0;i<s.length;i++){t+=Math.max(0,Math.min(x,s[i][0])-p)*s[i][1];p=s[i][0];if(x<=s[i][0])break;}return t;}var NEW=[[400000,0],[800000,.05],[1200000,.10],[1600000,.15],[2000000,.20],[2400000,.25],[Infinity,.30]];var OLD=v.age>=80?[[500000,0],[1000000,.20],[Infinity,.30]]:v.age>=60?[[300000,0],[500000,.05],[1000000,.20],[Infinity,.30]]:[[250000,0],[500000,.05],[1000000,.20],[Infinity,.30]];v.d80c=Math.min(v.c80,150000);v.d80dself=Math.min(v.dself,v.age>=60?50000:25000);v.d80dpar=Math.min(v.dpar,v.parsr>=1?50000:25000);v.dnps=Math.min(v.nps,50000);v.dhl=Math.min(v.hl,200000);function oldTax(ded){var ti=Math.max(0,v.gross-50000-v.hra-ded);var t=sl(ti,OLD);if(ti<=500000)t=Math.max(0,t-12500);return [ti,t*1.04];}var allOld=v.d80c+v.d80dself+v.d80dpar+v.dnps+v.dhl;var xa=oldTax(allOld);var xb=oldTax(v.dnps+v.dhl);var xc=oldTax(v.dnps+v.dhl+v.d80c);v.oti=xa[0];v.otax=xa[1];v.noded=xb[1];v.no80c=xc[1];var nti=Math.max(0,v.gross-75000);var nt=sl(nti,NEW);if(nti<=1200000)nt=Math.max(0,nt-60000);else nt=Math.min(nt,nti-1200000);v.nti=nti;v.ntax=nt*1.04;v.alld=allOld;',
   formula:'Tax Year 2026–27, resident individual with salary income. New regime: standard deduction ₹75,000; slabs 0–4 lakh nil, 4–8 lakh 5%, 8–12 lakh 10%, 12–16 lakh 15%, 16–20 lakh 20%, 20–24 lakh 25%, above 24 lakh 30%; rebate makes tax nil up to ₹12 lakh of taxable income, with marginal relief just above it. Old regime: standard deduction ₹50,000; slabs for below 60: 0–2.5 lakh nil, 2.5–5 lakh 5%, 5–10 lakh 20%, above 10 lakh 30% (age 60–79 nil to 3 lakh; age 80+ nil to 5 lakh, then 20% to 10 lakh); rebate up to ₹12,500 if taxable income is up to ₹5 lakh. Old-regime deductions allowed here: 80C up to ₹1,50,000; 80D up to ₹25,000 for self and family (₹50,000 if you are 60 or above) plus up to ₹25,000 for parents (₹50,000 if they are senior citizens); extra NPS up to ₹50,000; self-occupied home loan interest up to ₹2,00,000; and the HRA exemption you enter. Tax is increased by 4% health and education cess. Monthly TDS estimate = annual tax ÷ 12. Section 80C and 80D are old-Act numbers; the Income-tax Act, 2025 renumbers them (for example 80C is Section 123) but the deductions work the same way for this estimate.',
   rows:[['Taxable income, old regime','v.oti'],['Tax payable, old regime (with cess)','v.otax'],['Taxable income, new regime','v.nti'],['Tax payable, new regime (with cess)','v.ntax'],['Tax difference, old minus new (positive = new regime is cheaper)','v.otax-v.ntax'],['Deductions allowed under the old regime in total','v.alld'],['80C deduction allowed','v.d80c'],['80D deduction allowed (self plus parents)','v.d80dself+v.d80dpar'],['Tax saved by 80C in the old regime','v.noded-v.no80c'],['Tax saved by 80D in the old regime','v.no80c-v.otax'],['Tax saved by 80C and 80D together in the old regime','v.noded-v.otax'],['Estimated monthly TDS, old regime','v.otax/12'],['Estimated monthly TDS, new regime','v.ntax/12']],
   interpret:'Compare the two tax figures. If the difference is positive, the new regime costs less for the inputs you entered; if it is negative, the old regime costs less. The old regime usually wins only when your total deductions are large, often above roughly ₹3.5 to ₹4.5 lakh at middle incomes, but run the numbers because HRA and home loan interest change the outcome. The monthly TDS figure assumes your employer spreads the estimated annual tax evenly over 12 months and that your salary stays the same all year; your payslip can differ because employers use their own projections and your regime declaration. Other income, capital gains, surcharge and employer NPS are not included.',
   faq:[['Which regime is better for me?','Neither is always better. The new regime has lower slab rates and a higher rebate but allows almost no deductions; the old regime allows deductions such as 80C and 80D. Enter your actual deductions and compare the two tax figures.'],['How much can I save with 80C and 80D?','Under the old regime, 80C allows up to ₹1,50,000 and 80D up to ₹25,000 for self and family plus up to ₹25,000 for parents, with higher limits for senior citizens. The tax saved is your marginal rate times the deduction, plus cess. The result above shows the saving for your inputs.'],['How is TDS on salary decided?','Your employer estimates your tax for the year on your salary and the regime you have chosen, and deducts it across the months. This calculator divides annual tax by 12 as an estimate.'],['Does the new regime allow 80C or 80D?','Generally no. The new regime allows the standard deduction and a few items such as employer NPS contribution, which this tool does not model.'],['Why is the tax nil at ₹12 lakh in the new regime?','Because a rebate of up to ₹60,000 offsets the slab tax for taxable income up to ₹12 lakh. This applies to resident individuals on normal income, and the standard deduction of ₹75,000 means salary up to ₹12.75 lakh can show nil tax.'],['Is this the final tax I will pay?','No. It is an estimate for planning. Final tax depends on your full income, exact deductions and the rules in force. Check with the Income Tax Department or a tax professional.']]},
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
