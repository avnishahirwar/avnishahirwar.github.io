#!/usr/bin/env node
'use strict';
// Quality batch 04: adds calculators that do not already exist in the catalogue.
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
  {slug:'da-arrears-calculator',name:'Dearness Allowance Arrears Calculator',desc:'Calculate the arrears payable when a dearness allowance increase is paid late, from basic pay, the old and new DA rates and the number of months.',domain:'finance',section:'government-schemes',
   fields:[['basic','Monthly basic pay','56100'],['old','Old DA rate (%)','50'],['new','New DA rate (%)','53'],['months','Months of arrears','6']],guard:'(v.basic*v.months)',guardMsg:'Enter basic pay and months above zero.',
   formula:'Monthly increase = basic pay × (new DA % − old DA %) ÷ 100. Arrears = monthly increase × number of months. Arrears are before tax.',
   rows:[['Monthly increase in DA','v.basic*(v.new-v.old)/100'],['Total DA arrears','v.basic*(v.new-v.old)/100*v.months'],['New monthly DA','v.basic*v.new/100']],
   interpret:'Use the DA rates and effective dates in the official order for your employer. If your basic pay changed during the arrears period, calculate each period separately and add them.',
   faq:[['Where do I find DA rates?','Check the official orders of the department of expenditure or your state finance department that apply to you.'],['Are arrears taxable?','Arrears are generally part of income for tax purposes, and relief provisions may exist. Check current law.']]},
  {slug:'pension-commutation-lump-sum-calculator',name:'Pension Commutation Lump Sum Calculator',desc:'Estimate the lump sum received by commuting part of a pension, and the reduced monthly pension afterwards, from the commuted percentage and commutation factor.',domain:'finance',section:'government-schemes',
   fields:[['pen','Gross monthly pension','40000'],['pct','Percentage of pension to commute (%)','40'],['factor','Commutation factor for your age','8.194']],guard:'(v.pen*v.factor)',guardMsg:'Enter pension and factor above zero.',digits:2,
   formula:'Commuted pension per month = pension × commuted % ÷ 100. Lump sum = commuted pension × 12 × commutation factor. Reduced monthly pension = pension − commuted pension.',
   rows:[['Commuted pension per month','v.pen*v.pct/100'],['Lump sum payable','v.pen*v.pct/100*12*v.factor'],['Reduced monthly pension','v.pen-v.pen*v.pct/100']],
   interpret:'The commutation factor comes from a table published by the pension authority and depends on age at the date of commutation. The default shown is only an example, so use the factor that applies to you. The maximum permitted percentage and the date on which commuted pension is restored also depend on the applicable scheme.',
   faq:[['Where can I find my commutation factor?','Look in the official commutation table for your pension scheme, or ask the pension-sanctioning authority.'],['Does commutation stop my pension?','Commutation reduces the pension you receive for a period, and the scheme rules say when and whether the full pension is restored.']]},
  {slug:'dearness-relief-calculator',name:'Dearness Relief Calculator for Pensioners',desc:'Calculate monthly dearness relief and the total pension payable from basic pension and the dearness relief rate.',domain:'finance',section:'government-schemes',
   fields:[['pen','Basic monthly pension','30000'],['dr','Dearness relief rate (%)','53']],guard:'v.pen',guardMsg:'Enter a pension above zero.',
   formula:'Dearness relief = basic pension × DR rate ÷ 100. Total monthly pension = basic pension + dearness relief.',
   rows:[['Monthly dearness relief','v.pen*v.dr/100'],['Total monthly pension','v.pen*(1+v.dr/100)'],['Total yearly pension','v.pen*(1+v.dr/100)*12']],
   interpret:'Dearness relief rates are announced by the government from time to time and differ between central and state pensions. Use the rate in the latest official order that applies to you.',
   faq:[['Is dearness relief the same as dearness allowance?','Dearness allowance is for serving employees and dearness relief is for pensioners. They are normally revised together under the same index-linked method.'],['Why does the rate change?','Rates are revised periodically to offset price increases, according to government orders.']]},
  {slug:'central-government-retirement-gratuity-calculator',name:'Central Government Retirement Gratuity Calculator',desc:'Estimate retirement gratuity for a government employee from last emoluments and completed six-month periods of service, with the statutory limits you enter.',domain:'finance',section:'government-schemes',
   fields:[['emol','Last monthly emoluments (basic pay + dearness allowance)','86000'],['half','Completed six-monthly periods of qualifying service','66'],['maxm','Maximum multiple of emoluments (times)','16.5'],['cap','Overall monetary ceiling','2500000']],guard:'(v.emol*v.half)',guardMsg:'Enter emoluments and service periods above zero.',
   calc:'v.raw=v.emol/4*v.half;v.lim=Math.min(v.maxm*v.emol,v.cap);',
   formula:'Retirement gratuity = ¼ × last emoluments × number of completed six-monthly periods of qualifying service, subject to a maximum of a stated multiple of emoluments and an overall ceiling. You enter both limits because they can be revised.',
   rows:[['Gratuity before limits','v.raw'],['Applicable upper limit','v.lim'],['Estimated retirement gratuity','Math.min(v.raw,v.lim)']],
   interpret:'This follows the structure of the Central Civil Services (Pension) Rules for retirement gratuity. The multiple, ceiling and definition of emoluments can change, so confirm them in the latest official orders. State employees and private-sector workers covered by the Payment of Gratuity Act follow different formulae.',
   faq:[['Is this the same as gratuity under the Payment of Gratuity Act?','No. That Act uses a different formula based on 15 days’ wages per completed year of service. Use a separate gratuity calculator for that.'],['Why do I enter the limits myself?','Limits are revised by official orders. Entering them keeps the calculator correct when the rules change.']]},
  {slug:'epf-epf-eps-contribution-split-calculator',name:'EPF and EPS Contribution Split Calculator',desc:'Split the employer’s provident fund contribution between the EPF account and the pension (EPS) account using the salary ceiling and the standard rates.',domain:'finance',section:'government-schemes',
   fields:[['wage','Monthly basic wage plus dearness allowance','30000'],['ceil','EPS wage ceiling','15000'],['eps','EPS rate (%)','8.33'],['er','Employer contribution rate (%)','12'],['ee','Employee contribution rate (%)','12']],guard:'v.wage',guardMsg:'Enter a wage above zero.',
   calc:'v.epsAmt=Math.min(v.wage,v.ceil)*v.eps/100;v.erAmt=v.wage*v.er/100;',
   formula:'Employee contribution = wage × employee rate. Employer contribution = wage × employer rate. EPS share = lower of wage and the EPS ceiling × EPS rate. EPF share of employer contribution = employer contribution − EPS share.',
   rows:[['Employee contribution to EPF','v.wage*v.ee/100'],['Employer contribution (total)','v.erAmt'],['Employer share to EPS (pension)','v.epsAmt'],['Employer share to EPF','v.erAmt-v.epsAmt'],['Total credited to EPF account','v.wage*v.ee/100+v.erAmt-v.epsAmt']],
   interpret:'Rates and ceilings are set under the Employees’ Provident Funds and Miscellaneous Provisions Act and related schemes and can change, so the defaults shown may not match your situation. Some establishments contribute on a different wage base.',
   faq:[['Why is part of the employer’s share not in my EPF balance?','A portion goes to the Employees’ Pension Scheme, which pays a pension rather than building a withdrawable balance.'],['Where do I confirm current rates?','Check the EPFO website or your establishment’s payroll team for the rates and ceiling that apply.']]}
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
