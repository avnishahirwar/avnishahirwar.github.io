#!/usr/bin/env node
'use strict';
// Quality batch 09: adds calculators that do not already exist in the catalogue.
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
  {slug:'section-80c-deduction-calculator',name:'Section 80C Deduction Calculator (Tax Saved, Unused Limit)',desc:'Add up your 80C investments, see how much of the ₹1,50,000 limit you use, the tax it saves under the old regime and how much limit is still unused.',domain:'finance',section:'tax-payroll',
   fields:[['epf','EPF or VPF employee contribution (₹)','90000'],['ppf','PPF deposit (₹)','50000'],['elss','ELSS mutual fund investment (₹)','0'],['ins','Life insurance premium (₹)','20000'],['tui','Children tuition fees (₹)','0'],['hlp','Home loan principal repaid (₹)','0'],['oth','NSC, 5-year tax-saver FD, Sukanya Samriddhi and others (₹)','0'],['rate','Your tax slab rate (%) such as 5, 20 or 30','30']],
   guard:'v.rate<=40',guardMsg:'Enter a slab rate between 0 and 40.',
   calc:'v.xtot=v.epf+v.ppf+v.elss+v.ins+v.tui+v.hlp+v.oth;v.xelig=Math.min(v.xtot,150000);v.xhead=150000-v.xelig;v.xsave=v.xelig*v.rate/100*1.04;v.xmore=v.xhead*v.rate/100*1.04;',
   formula:'Old tax regime only. Eligible 80C deduction = the smaller of your total qualifying investments and ₹1,50,000. Tax saved = eligible deduction × your slab rate × 1.04, where 1.04 adds the 4% health and education cess. Unused limit = ₹1,50,000 minus the eligible deduction. The new regime does not allow 80C. Employee EPF counts toward the same limit, so check it before adding more.',
   rows:[['Total qualifying investments','v.xtot'],['Eligible 80C deduction','v.xelig'],['Unused 80C limit','v.xhead'],['Tax saved by this deduction (with cess)','v.xsave'],['Extra tax you could save by filling the unused limit','v.xmore']],
   interpret:'If the unused limit is zero, adding more 80C investments saves no further tax. If it is above zero, the last row shows the most tax you could save by using it, at the slab rate you entered. Choose products for their lock-in, risk and returns first; the tax saving is a bonus, not a reason on its own. Check that the old regime is cheaper for you before investing only for tax, using the Old vs New Tax Regime Calculator.',
   faq:[['What is the 80C limit?','Up to ₹1,50,000 a year in total across all qualifying items such as EPF, PPF, ELSS, life insurance premium, tuition fees and home loan principal. It applies only under the old tax regime.'],['Does employee EPF count toward 80C?','Yes. Your own EPF or VPF contribution is part of the same ₹1,50,000 limit, so many salaried people have used much of it before investing anything else.'],['Is the home loan interest part of 80C?','No. Only the principal repaid counts under 80C. Interest is a separate deduction under section 24(b), up to the limit for a self-occupied house.'],['Which slab rate should I enter?','Enter the highest slab your taxable income reaches under the old regime, for example 30% above ₹10 lakh. Cess of 4% is added by the calculator.']]},
  {slug:'section-80d-health-insurance-calculator',name:'Section 80D Health Insurance Deduction Calculator',desc:'Work out how much of your health insurance premium is deductible under 80D for self, family and parents, and the tax it saves under the old regime.',domain:'finance',section:'tax-payroll',
   fields:[['own','Premium for self, spouse and children (₹)','20000'],['ownsr','Self or spouse is 60 or older (1 = yes, 0 = no)','0'],['par','Premium for parents (₹)','30000'],['parsr','Parents are 60 or older (1 = yes, 0 = no)','0'],['rate','Your tax slab rate (%) such as 5, 20 or 30','30']],
   guard:'v.rate<=40',guardMsg:'Enter a slab rate between 0 and 40.',
   calc:'v.xs=Math.min(v.own,v.ownsr>=1?50000:25000);v.xp=Math.min(v.par,v.parsr>=1?50000:25000);v.xel=v.xs+v.xp;v.xsave=v.xel*v.rate/100*1.04;v.xexc=v.own+v.par-v.xel;',
   formula:'Old tax regime only. Deduction for self, spouse and children = the smaller of the premium and ₹25,000 (₹50,000 if the self or spouse is 60 or older). Deduction for parents = the smaller of the premium and ₹25,000 (₹50,000 if parents are 60 or older). Total deduction is the sum of the two. Tax saved = total deduction × slab rate × 1.04 for cess. The new regime does not allow 80D.',
   rows:[['Deduction for self and family','v.xs'],['Deduction for parents','v.xp'],['Total 80D deduction','v.xel'],['Tax saved (with cess)','v.xsave'],['Premium above the limits, not deductible','v.xexc']],
   interpret:'The total deduction is what reduces your taxable income. The last row shows premium that exceeds the limits and gives no extra saving. The calculator treats the preventive health check-up allowance (up to ₹5,000) as part of these limits, so include that spend in the premium figure you enter. Premium paid in cash does not qualify except for the check-up, so pay by a non-cash mode.',
   faq:[['What are the 80D limits?','₹25,000 for self, spouse and children, or ₹50,000 if the self or spouse is 60 or older, plus ₹25,000 for parents, or ₹50,000 if they are 60 or older. They apply under the old regime.'],['Does the preventive check-up add to the limit?','No. Up to ₹5,000 spent on a preventive health check-up is allowed, but it falls inside the same limits instead of adding to them.'],['Can I claim premium paid for my parents if they are not dependent?','Yes, the deduction for parents does not require them to be dependent, as long as you pay the premium from your own income by a non-cash mode.'],['Is 80D available under the new regime?','No. Like 80C, it is allowed only under the old regime.']]},
  {slug:'seventh-pay-commission-salary-calculator',name:'7th Pay Commission Salary Calculator (Basic, DA, HRA)',desc:'Estimate monthly gross and take-home before tax for a central government employee from the basic pay, DA rate, HRA rate, transport allowance and NPS.',domain:'finance',section:'tax-payroll',
   fields:[['basic','Basic pay from the pay matrix (₹ per month)','56100'],['da','Dearness allowance rate (%), enter the rate currently notified','50'],['hra','HRA rate (%), enter the rate for your city class','30'],['ta','Transport allowance including DA on it (₹ per month)','3600'],['nps','Employee NPS contribution (% of basic plus DA)','10']],
   guard:'v.basic>0&&v.da<=200&&v.hra<=100&&v.nps<=100',guardMsg:'Check the basic pay and percentage values.',
   calc:'v.xda=v.basic*v.da/100;v.xhra=v.basic*v.hra/100;v.xgross=v.basic+v.xda+v.xhra+v.ta;v.xnps=(v.basic+v.xda)*v.nps/100;v.xnet=v.xgross-v.xnps;v.xann=v.xgross*12;',
   formula:'Dearness allowance = basic pay × DA rate. HRA = basic pay × HRA rate. Gross monthly pay = basic + DA + HRA + transport allowance. Employee NPS contribution = (basic + DA) × NPS rate. Estimated pay after NPS = gross minus the NPS contribution. Income tax, CGHS, GPF, licence fee and other deductions are not included. DA and HRA rates change by government order, so you enter them.',
   rows:[['Dearness allowance per month','v.xda'],['HRA per month','v.xhra'],['Gross pay per month','v.xgross'],['Employee NPS contribution per month','v.xnps'],['Pay after NPS, before tax and other deductions','v.xnet'],['Gross pay per year','v.xann']],
   interpret:'Use your pay matrix level and cell for the basic figure, and the DA and HRA rates from the latest office memorandum. The result is a planning estimate: your pay slip also reflects tax, CGHS, group insurance, recoveries and arrears. A new pay commission, if notified, would change the basic pay structure, so check official orders for the current position.',
   faq:[['Where do I find my basic pay?','In the 7th Pay Commission pay matrix, using your pay level and the cell for your years of service. Your latest pay slip also shows it.'],['Why do I enter the DA rate myself?','DA is revised by government order, usually twice a year. Entering it keeps the result correct after each revision without waiting for a site update.'],['Is income tax included?','No. Add your estimated tax using the Old vs New Tax Regime Calculator, then compare with your pay slip.'],['Does NPS apply to everyone?','The employee contribution is typically 10% of basic plus DA for those under the National Pension System. Employees under the old pension scheme can enter 0.']]},
  {slug:'lta-exemption-calculator',name:'LTA Exemption Calculator (Leave Travel Allowance)',desc:'Check how much of your leave travel allowance is exempt from tax under the old regime, how much is taxable and what tax that adds.',domain:'finance',section:'tax-payroll',
   fields:[['lta','LTA received this year (₹)','40000'],['fare','Actual eligible fare spent: economy air, AC first class rail or deluxe bus (₹)','30000'],['rate','Your tax slab rate (%) such as 5, 20 or 30','30']],
   guard:'v.rate<=40',guardMsg:'Enter a slab rate between 0 and 40.',
   calc:'v.xex=Math.min(v.lta,v.fare);v.xtaxable=v.lta-v.xex;v.xcost=v.xtaxable*v.rate/100*1.04;v.xsaved=v.xex*v.rate/100*1.04;',
   formula:'Old tax regime only. Exempt LTA = the smaller of the LTA you received and the eligible travel fare you actually spent on a qualifying domestic journey. Taxable LTA = LTA received minus exempt LTA. Tax on the taxable part = taxable LTA × slab rate × 1.04 for cess. Tax saved by the exemption = exempt LTA × slab rate × 1.04.',
   rows:[['Exempt LTA','v.xex'],['Taxable LTA','v.xtaxable'],['Tax saved by the exemption (with cess)','v.xsaved'],['Tax on the taxable part (with cess)','v.xcost']],
   interpret:'LTA is exempt only up to the fare you actually spent, with tickets as proof, and only for travel within India. If the exempt amount equals the LTA received, the whole allowance is tax free. Any unused part is taxed as salary. The exemption is limited to two journeys in a block of four calendar years, so check your employer\'s record of how many you have already claimed.',
   faq:[['Is LTA exempt under the new regime?','No. LTA exemption is available only under the old tax regime.'],['What fare counts?','For air, the economy fare of the national carrier by the shortest route; for rail, AC first class; for other routes, the deluxe bus fare or the equivalent. Keep tickets and boarding passes.'],['Can I claim LTA for a foreign trip?','No. The exemption covers journeys within India only.'],['How many times can I claim?','Two journeys in a block of four calendar years. If you do not use one in a block, one journey can be carried over to the first year of the next block.']]}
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
