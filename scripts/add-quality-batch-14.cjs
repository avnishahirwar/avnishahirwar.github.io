#!/usr/bin/env node
'use strict';
// Quality batch 14 (rebuilds six thin pages that have search demand): adds calculators that do not already exist in the catalogue.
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
  {slug:'subtraction-calculator',replace:true,name:'Subtraction Calculator (Difference, Percent Change and Share)',desc:'Subtract one number from another and see the difference, the size of the gap, the percent change and what the second number is as a share of the first.',domain:'math',section:'basic',
   fields:[['a','First number (minuend)','250'],['b','Number to subtract (subtrahend)','85']],
   guard:'isFinite(v.a)&&isFinite(v.b)',guardMsg:'Enter two valid numbers.',
   calc:'v.xdiff=v.a-v.b;v.xabs=Math.abs(v.xdiff);v.xchg=v.a===0?NaN:(v.xdiff-v.a)/Math.abs(v.a)*100;v.xshare=v.a===0?NaN:v.b/v.a*100;v.xrev=v.b-v.a;',
   formula:'Difference = first number − second number. Gap (absolute difference) = |first − second|. Percent change from the first number to the result = (result − first) ÷ |first| × 100. Share = second ÷ first × 100.',
   rows:[['Difference (first − second)','v.xdiff'],['Size of the gap (always positive)','v.xabs'],['Second number as % of the first','v.xshare'],['Percent change from the first number to the result','v.xchg'],['Reverse difference (second − first)','v.xrev']],
   interpret:'Subtraction is not commutative: 250 − 85 is 165 but 85 − 250 is −165. A negative difference means the second number is larger. The percent figures are undefined when the first number is 0.',
   faq:[['What are the parts of a subtraction?','The minuend is the number you start with, the subtrahend is the number taken away, and the difference is the result.'],['Can the answer be negative?','Yes. If the number being subtracted is larger than the first number, the difference is negative.'],['How do I check a subtraction?','Add the difference back to the subtrahend. You should get the minuend again.'],['How is percent change different from the difference?','The difference is in the same units as your numbers. Percent change compares the amount removed with the starting value.']]},
  {slug:'retirement-date-calculator',replace:true,name:'Retirement Date Calculator (Year, Years Left and Working Weeks)',desc:'Find the year you retire, how many years, months and working weeks are left, and your age at a chosen retirement age.',domain:'finance',section:'retire',
   fields:[['age','Your current age (years)','35'],['ret','Planned retirement age (years)','60'],['yr','Current year','2026'],['life','Expected age to plan to (years)','85']],
   guard:'v.age>=0&&v.age<120&&v.ret>v.age&&v.ret<=100&&v.yr>=1900&&v.yr<=2200&&v.life>v.ret&&v.life<=120',guardMsg:'Check that retirement age is above your current age and the planning age is above retirement age.',
   calc:'v.xleft=v.ret-v.age;v.xyear=v.yr+v.xleft;v.xmonths=v.xleft*12;v.xweeks=v.xleft*52;v.xret=v.life-v.ret;v.xpct=v.xleft/(v.xleft+v.xret)*100;',
   formula:'Retirement year = current year + (retirement age − current age). Years left = retirement age − current age. Months = years × 12 and working weeks = years × 52. Retirement years to fund = planning age − retirement age.',
   rows:[['Years until retirement','v.xleft'],['Retirement year (approximate)','v.xyear'],['Months until retirement','v.xmonths'],['Working weeks until retirement','v.xweeks'],['Years of retirement to fund','v.xret'],['Years left to work as % of the years from now to the planning age','v.xpct']],
   interpret:'The year is approximate because it uses whole ages. The longer your retirement compared with your working years left, the more you need to save each year. Check your employer’s or country’s official retirement age rules because they differ.',
   faq:[['Is the retirement date exact?','It is a year-level estimate from whole ages. Your actual date depends on your birthday and your employer or pension rules.'],['What age should I plan to?','Many planners use 85 to 95 to avoid running out of money. Pick a number you are comfortable with.'],['Does this include pension or savings?','No. It only works out time. Use a retirement corpus or SIP calculator to estimate the money needed.'],['What is the retirement age in India?','It varies by employer. Many government jobs use 60, and the private sector often 58 to 60. Confirm with your own service rules.']]},
  {slug:'real-interest-rate-calculator',replace:true,name:'Real Interest Rate Calculator (Fisher Equation)',desc:'Find the real interest rate after inflation using the exact Fisher equation, plus the simple approximation and what your money is really worth.',domain:'finance',section:'invest',
   fields:[['nom','Nominal interest rate (% per year)','7.5'],['inf','Inflation rate (% per year)','5'],['amt','Amount invested','100000'],['yrs','Years','5']],
   guard:'v.nom>=-50&&v.nom<=1000&&v.inf>-50&&v.inf<=1000&&v.amt>=0&&v.yrs>0&&v.yrs<=100',guardMsg:'Check rates and use years above 0.',
   calc:'v.xreal=((1+v.nom/100)/(1+v.inf/100)-1)*100;v.xapprox=v.nom-v.inf;v.xfv=v.amt*Math.pow(1+v.nom/100,v.yrs);v.xrfv=v.amt*Math.pow(1+v.xreal/100,v.yrs);v.xloss=v.xfv-v.xrfv;',
   formula:'Exact real rate (Fisher) = (1 + nominal) ÷ (1 + inflation) − 1. Approximation = nominal − inflation. Future value in today’s money = amount × (1 + real rate)^years. Future value in future money = amount × (1 + nominal)^years.',
   rows:[['Real interest rate, exact (%)','v.xreal'],['Real interest rate, simple approximation (%)','v.xapprox'],['Future value in future (nominal) money','v.xfv'],['Same value in today’s purchasing power','v.xrfv'],['Amount eaten up by inflation','v.xloss']],
   interpret:'A positive real rate means your money grows faster than prices. A negative real rate means you lose buying power even though the balance rises. The simple approximation is close at low rates and drifts at high ones, so use the exact figure for decisions.',
   faq:[['What is the real interest rate?','It is the interest rate after removing inflation, which shows the true growth of your buying power.'],['Why not just subtract inflation?','Subtraction is a good shortcut at low rates, but the exact Fisher formula divides, which is more accurate when rates are high.'],['Can the real rate be negative?','Yes. If inflation is higher than the interest rate, your money loses purchasing power.'],['Which inflation rate should I use?','Use a figure that matches your own spending, such as official CPI for your country or a personal estimate.']]},
  {slug:'property-price-per-sq-ft-calculator',replace:true,name:'Property Price per Sq Ft Calculator (Also Sq Yard and Sq Metre)',desc:'Work out the price per square foot, square yard and square metre of a flat, plot or house from its total price and area, and compare with a quoted rate.',domain:'finance',section:'property',
   fields:[['price','Total price of the property','6500000'],['area','Area in square feet','1250'],['quote','Rate you are being quoted (per sq ft)','5600']],
   guard:'v.price>0&&v.area>0&&v.quote>=0',guardMsg:'Enter a price and area above 0.',
   calc:'v.xsqft=v.price/v.area;v.xsqyd=v.xsqft*9;v.xsqm=v.xsqft*10.7639;v.xexp=v.quote*v.area;v.xdiff=v.price-v.xexp;v.xdp=v.quote>0?(v.xsqft-v.quote)/v.quote*100:NaN;',
   formula:'Price per sq ft = total price ÷ area in sq ft. Per sq yard = per sq ft × 9. Per sq metre = per sq ft × 10.7639. Price at the quoted rate = quoted rate × area. Difference = actual price − price at the quoted rate.',
   rows:[['Price per sq ft','v.xsqft'],['Price per sq yard','v.xsqyd'],['Price per sq metre','v.xsqm'],['Price at your quoted rate','v.xexp'],['Actual price minus price at the quoted rate (negative means below the quote)','v.xdiff'],['Actual rate compared with the quoted rate (%)','v.xdp']],
   interpret:'Check whether the area is carpet, built-up or super built-up, because rates differ by that basis. Extra charges such as parking, club membership, GST, stamp duty and registration can lift the effective rate above the quote.',
   faq:[['Should I use carpet or super built-up area?','Use the same basis when comparing two properties. Carpet area is the usable floor, while super built-up includes shared space.'],['How many square feet are in a square yard?','There are 9 square feet in a square yard.'],['How many square feet are in a square metre?','There are about 10.7639 square feet in a square metre.'],['Does this include registration and taxes?','No. Add stamp duty, registration, GST and other charges separately to get your true cost.']]},
  {slug:'credit-card-interest-calculator',replace:true,name:'Credit Card Interest Calculator (Billing Cycle and 12-Month Cost)',desc:'Estimate the interest on a credit card balance for one billing cycle and the cost of carrying that balance for a year at your annual rate.',domain:'finance',section:'credit',
   fields:[['bal','Outstanding balance','50000'],['apr','Annual interest rate (% APR)','42'],['days','Days in the billing cycle','30']],
   guard:'v.bal>=0&&v.apr>=0&&v.apr<=200&&v.days>0&&v.days<=366',guardMsg:'Check the balance, rate and days.',
   calc:'v.xdaily=v.apr/365;v.xint=v.bal*v.apr/100/365*v.days;v.xmon=v.apr/12;v.xyear=v.bal*(Math.pow(1+v.apr/1200,12)-1);v.xtot=v.bal+v.xyear;',
   formula:'Daily rate = APR ÷ 365. Interest for the cycle = balance × APR ÷ 100 ÷ 365 × days. Monthly rate = APR ÷ 12. Cost of carrying the balance for 12 months with monthly compounding and no payments = balance × ((1 + APR ÷ 1200)^12 − 1).',
   rows:[['Daily interest rate (%)','v.xdaily'],['Interest for this billing cycle','v.xint'],['Monthly rate (%)','v.xmon'],['Interest if unpaid for 12 months','v.xyear'],['Balance after 12 months with no payments','v.xtot']],
   interpret:'Cards that give an interest-free period charge no interest when the full statement amount is paid by the due date. Once you carry a balance, interest usually starts from the purchase date. Your issuer may also add fees and GST on interest, so check your statement for the exact figure.',
   faq:[['How is credit card interest calculated?','Most issuers apply the annual rate divided by 365 to the daily balance, and add it up over the billing cycle.'],['What is a typical credit card interest rate in India?','Many Indian cards charge about 3 to 3.75 percent a month, roughly 36 to 45 percent a year. Check your own card terms.'],['How can I avoid interest?','Pay the full statement amount by the due date each month so the interest-free period applies.'],['Does this include late fees and GST?','No. Fees, GST and taxes are extra and are shown on your statement.']]},
];

// ---------------------------------------------------------------- helpers
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fmt = (n, d, l) => new Intl.NumberFormat('en-IN', {maximumFractionDigits: d, useGrouping: !/^(Retirement year|Current year)/.test(l || '')}).format(n);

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
  const inputs = t.fields.map(([, label, val]) => label.replace(/\s*\(.*?\)\s*$/, '').replace(/:.*$/, '') + ' ' + fmt(Number(val), 6, label)).join(', ');
  const results = out.map(([l, val]) => l + ' = ' + fmt(val, d, l)).join('; ');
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
    + 'o.innerHTML=\'<h3>Your result</h3>\'+rows.map(([l,fn])=>\'<p><strong>\'+l+\':</strong> \'+new Intl.NumberFormat(\'en-IN\',{maximumFractionDigits:' + d + ',useGrouping:!/^(Retirement year|Current year)/.test(l)}).format(fn(v))+\'</p>\').join(\'\');o.hidden=false;}catch(err){o.textContent=err.message;o.hidden=false;}});})();</script>'
    + '<script src="/assets/site-shell.js" defer></script><script src="/assets/site-chrome.js?v=1" defer></script></body></html>';
}

// ---------------------------------------------------------------- run
const callDir = path.join(root, 'calculators');
const added = [];
const skipped = [];
for (const t of tools) {
  const file = path.join(callDir, t.slug + '.html');
  if (fs.existsSync(file) && !t.replace) { skipped.push(t.slug); continue; }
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
