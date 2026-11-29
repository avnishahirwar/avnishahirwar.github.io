#!/usr/bin/env node
'use strict';
// Quality batch 05: adds calculators that do not already exist in the catalogue.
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
  {slug:'human-life-value-calculator',name:'Human Life Value Calculator',desc:'Estimate the life cover suggested by the income-replacement method: the present value of your future income after personal expenses until retirement.',domain:'finance',section:'insurance-protection',
   fields:[['inc','Annual income','1200000'],['exp','Annual personal expenses','300000'],['yrs','Years until retirement','25'],['rate','Discount rate (% per year)','6']],guard:'(v.yrs)',guardMsg:'Enter years until retirement above zero.',
   calc:'v.net=v.inc-v.exp;v.r=v.rate/100;v.pv=v.r===0?v.net*v.yrs:v.net*(1-Math.pow(1+v.r,-v.yrs))/v.r;',
   formula:'Annual contribution to family = income − personal expenses. Human life value = contribution × (1 − (1 + r)^−n) ÷ r, where r is the discount rate and n is the years to retirement. When r = 0 it is simply contribution × n.',
   rows:[['Annual amount available to family','v.net'],['Human life value (suggested cover)','v.pv']],
   interpret:'This is one method used to think about how much life cover your dependants may need. It ignores existing savings, loans and future income growth. A financial adviser can include those, and the result is a guide rather than a recommendation to buy a product.',
   faq:[['Is this the amount I must insure for?','No. It is an estimate under simple assumptions. Existing assets, liabilities and dependants’ needs also matter.'],['How should I pick the discount rate?','A lower rate gives a higher value. Many people use a rate near long-term safe returns, adjusted for inflation.']]},
  {slug:'claim-settlement-ratio-calculator',name:'Claim Settlement Ratio Calculator',desc:'Calculate an insurer’s claim settlement ratio and rejection percentage from claims received and settled.',domain:'finance',section:'insurance-protection',
   fields:[['rec','Claims received','10000'],['set','Claims settled','9700'],['rej','Claims rejected','200']],guard:'v.rec',guardMsg:'Enter claims received above zero.',
   formula:'Claim settlement ratio (%) = claims settled ÷ claims received × 100. Rejection ratio (%) = claims rejected ÷ claims received × 100. Remaining claims are pending or repudiated differently.',
   rows:[['Claim settlement ratio (%)','v.set/v.rec*100'],['Rejection ratio (%)','v.rej/v.rec*100'],['Claims pending or other','v.rec-v.set-v.rej']],
   interpret:'A high ratio is a useful signal but not the only one. Check the period covered, whether counts or amounts are used, and the insurer’s policy terms. Use figures published by the regulator or the insurer.',
   faq:[['Is a higher ratio always better?','Generally yes, but compare the same period and policy type, and also read the exclusions in the policy.'],['Where can I find the figures?','Insurance regulators and insurers publish annual disclosures. Use the official figures for the policy type you are considering.']]},
  {slug:'premium-to-income-ratio-calculator',name:'Insurance Premium to Income Ratio Calculator',desc:'Check what share of your income goes to insurance premiums and how it compares with a limit you choose.',domain:'finance',section:'insurance-protection',
   fields:[['prem','Total annual premiums','60000'],['inc','Annual income','1200000'],['lim','Your comfort limit (% of income)','10']],guard:'v.inc',guardMsg:'Enter income above zero.',
   formula:'Premium-to-income ratio (%) = annual premiums ÷ annual income × 100. Room under your limit = limit % × income − premiums.',
   rows:[['Premium-to-income ratio (%)','v.prem/v.inc*100'],['Room under your limit (amount)','v.lim/100*v.inc-v.prem'],['Premiums per month','v.prem/12']],
   interpret:'There is no single correct percentage. Affordability depends on your other commitments. A negative room figure means your premiums are above the limit you chose.',
   faq:[['What limit should I use?','Choose a figure that leaves enough for essential spending and savings. Guidance varies between advisers.'],['Should savings-linked premiums be included?','Include them if you want the full cash outflow, but consider that part of the premium builds value.']]},
  {slug:'crop-plant-count-by-spacing-calculator',name:'Crop Plant Count by Spacing Calculator',desc:'Calculate how many plants fit in a field from the row spacing and plant spacing, and the plant population per hectare.',domain:'agri',section:'agriculture-rural',
   fields:[['area','Field area (square metres)','4000'],['row','Row spacing (cm)','60'],['plant','Plant spacing within the row (cm)','30']],guard:'(v.row*v.plant)',guardMsg:'Enter spacings above zero.',
   calc:'v.each=(v.row/100)*(v.plant/100);',
   formula:'Area per plant = row spacing × plant spacing (in metres). Plants in the field = field area ÷ area per plant. Plants per hectare = 10,000 ÷ area per plant.',
   rows:[['Area occupied by one plant (m²)','v.each'],['Plants in the field','Math.floor(v.area/v.each)'],['Plants per hectare','Math.floor(10000/v.each)']],
   interpret:'The count assumes a perfect grid and a fully planted field. Bunds, irrigation channels and gaps reduce the actual number, and recommended spacing depends on crop, variety and local advice.',
   faq:[['Where do I find the right spacing?','Use the recommendation from your state agricultural university or extension office for your crop and season.'],['Does this include seed or seedling losses?','No. Add an allowance for gap filling and losses if your practice requires it.']]},
  {slug:'crop-profit-per-acre-calculator',name:'Crop Profit per Acre Calculator',desc:'Work out profit per acre, profit margin and the minimum selling price per quintal from yield, price and the main cultivation costs.',domain:'agri',section:'agriculture-rural',
   fields:[['yield','Yield per acre (quintals)','20'],['price','Selling price per quintal','2400'],['seed','Seed cost per acre','1800'],['fert','Fertiliser and plant protection per acre','6500'],['lab','Labour and machinery per acre','9000'],['other','Irrigation and other costs per acre','4000']],guard:'v.yield',guardMsg:'Enter a yield above zero.',
   calc:'v.cost=v.seed+v.fert+v.lab+v.other;v.rev=v.yield*v.price;',
   formula:'Revenue = yield × price. Cost of cultivation = seed + fertiliser and protection + labour and machinery + other costs. Profit = revenue − cost. Break-even price per quintal = cost ÷ yield.',
   rows:[['Revenue per acre','v.rev'],['Cost of cultivation per acre','v.cost'],['Profit per acre','v.rev-v.cost'],['Profit margin on revenue (%)','(v.rev-v.cost)/v.rev*100'],['Break-even price per quintal','v.cost/v.yield']],
   interpret:'Enter your own costs, since prices differ by region and season. The calculation leaves out land rent, family labour valuation and loan interest unless you include them in the cost fields.',
   faq:[['Why is break-even price useful?','It shows the lowest selling price at which you recover your costs for a given yield.'],['Does this include government support prices?','No. Enter the price you expect to receive, whether market or support price.']]},
  {slug:'property-capital-appreciation-calculator',name:'Property Capital Appreciation Calculator',desc:'Calculate the gain on a property from purchase price, current value and years held, including the average yearly appreciation rate.',domain:'finance',section:'savings-investments',
   fields:[['buy','Purchase price','5000000'],['now','Current market value','7800000'],['yrs','Years held','6']],guard:'(v.buy*v.yrs)',guardMsg:'Enter a purchase price and years above zero.',
   formula:'Capital gain = current value − purchase price. Total appreciation (%) = gain ÷ purchase price × 100. Average yearly appreciation (compound) = (current ÷ purchase)^(1 ÷ years) − 1.',
   rows:[['Capital gain','v.now-v.buy'],['Total appreciation (%)','(v.now-v.buy)/v.buy*100'],['Average yearly appreciation (%)','(Math.pow(v.now/v.buy,1/v.yrs)-1)*100']],
   interpret:'The figures are before purchase costs, loan interest, maintenance, rent received and tax. Market value is an estimate, so use recent comparable sales or a valuation for the current figure.',
   faq:[['Is appreciation the same as total return?','No. Total return also includes rent received and subtracts costs, interest and taxes.'],['How do I estimate current value?','Use recent sale prices of similar properties nearby or a professional valuation.']]},
  {slug:'fiscal-deficit-calculator',name:'Fiscal Deficit Calculator',desc:'Calculate a government’s fiscal deficit, primary deficit and deficit as a percentage of GDP from expenditure, receipts, interest payments and GDP.',domain:'finance',section:'business-operations',
   fields:[['exp','Total expenditure','4500'],['rec','Total receipts excluding borrowing','3000'],['int','Interest payments','1000'],['gdp','Nominal GDP','30000']],guard:'v.gdp',guardMsg:'Enter GDP above zero.',
   formula:'Fiscal deficit = total expenditure − total receipts excluding borrowing. Primary deficit = fiscal deficit − interest payments. Fiscal deficit (% of GDP) = fiscal deficit ÷ GDP × 100. Use the same currency unit for all inputs.',
   rows:[['Fiscal deficit','v.exp-v.rec'],['Fiscal deficit (% of GDP)','(v.exp-v.rec)/v.gdp*100'],['Primary deficit','v.exp-v.rec-v.int'],['Primary deficit (% of GDP)','(v.exp-v.rec-v.int)/v.gdp*100']],
   interpret:'Official definitions differ across countries and budgets, for example in how receipts and certain borrowings are counted. Use the definitions and figures published in the relevant budget documents.',
   faq:[['What does the primary deficit show?','It shows borrowing needed for current operations before paying interest on past debt.'],['Can the result be negative?','Yes, a negative value would mean a surplus.']]},
  {slug:'trade-balance-calculator',name:'Trade Balance Calculator',desc:'Calculate a country’s trade balance, its size relative to GDP and the export-to-import cover ratio.',domain:'finance',section:'business-operations',
   fields:[['ex','Exports of goods','450'],['im','Imports of goods','700'],['gdp','Nominal GDP','3500']],guard:'(v.im*v.gdp)',guardMsg:'Enter imports and GDP above zero.',
   formula:'Trade balance = exports − imports. Trade balance (% of GDP) = balance ÷ GDP × 100. Export cover ratio (%) = exports ÷ imports × 100. Use the same currency and period for all inputs.',
   rows:[['Trade balance','v.ex-v.im'],['Trade balance (% of GDP)','(v.ex-v.im)/v.gdp*100'],['Export cover of imports (%)','v.ex/v.im*100']],
   interpret:'A negative balance is a trade deficit and a positive one is a surplus. A deficit is not automatically harmful, because it depends on what is imported and how it is financed. Services and income flows are covered by the wider current account.',
   faq:[['Does this include services?','Only if you include them in your exports and imports figures. The tool does not separate goods from services.'],['Where can I find data?','Use national statistics offices, central banks or international databases.']]},
  {slug:'negative-marking-exam-score-calculator',name:'Negative Marking Exam Score Calculator',desc:'Calculate your exam score, accuracy and attempts when each wrong answer carries a negative mark.',domain:'math',section:'education-learning',
   fields:[['right','Correct answers','60'],['wrong','Wrong answers','20'],['mc','Marks per correct answer','2'],['mw','Marks deducted per wrong answer','0.5'],['tot','Total questions','100']],guard:'v.tot',guardMsg:'Enter total questions above zero.',digits:2,
   formula:'Score = correct × marks per correct − wrong × marks deducted per wrong answer. Accuracy (%) = correct ÷ (correct + wrong) × 100. Unattempted = total questions − correct − wrong.',
   rows:[['Net score','v.right*v.mc-v.wrong*v.mw'],['Maximum possible score','v.tot*v.mc'],['Accuracy (%)','v.right/(v.right+v.wrong)*100'],['Unattempted questions','v.tot-v.right-v.wrong'],['Net score (% of maximum)','(v.right*v.mc-v.wrong*v.mw)/(v.tot*v.mc)*100']],
   interpret:'Marking schemes differ by exam and year, so enter the scheme printed in your exam notification. Unattempted questions normally carry no penalty.',
   faq:[['Should I guess when there is negative marking?','It depends on the penalty and on how confident you are. The expected value of a guess depends on the chance of being right.'],['Is the scheme the same in every exam?','No. Always check the official instructions of the specific exam.']]}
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
