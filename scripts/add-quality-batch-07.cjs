#!/usr/bin/env node
'use strict';
// Quality batch 07: adds calculators that do not already exist in the catalogue.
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
  {slug:'gross-npa-ratio-calculator',name:'Gross NPA Ratio Calculator',desc:'Calculate a bank’s gross non-performing assets ratio from gross NPAs and gross advances.',domain:'finance',section:'loans-credit',
   fields:[['gnpa','Gross NPAs','45000'],['adv','Gross advances','1500000']],guard:'v.adv',guardMsg:'Enter gross advances above zero.',
   formula:'Gross NPA ratio (%) = gross NPAs ÷ gross advances × 100. The two figures should use the same date and the same unit, for example both in crore rupees.',
   rows:[['Gross NPA ratio (%)','v.gnpa/v.adv*100'],['Performing advances','v.adv-v.gnpa']],
   interpret:'A lower ratio means a smaller share of loans is not being repaid. Compare banks on the same date and read the bank’s own disclosure, because classification and write-off policies differ.',
   faq:[['What is a gross NPA?','A loan on which interest or principal has stayed overdue beyond the period set by the regulator, so it is classified as non-performing.'],['Where do I find the figures?','In a bank’s quarterly results and annual report.'],['Is gross NPA the same as net NPA?','No. Net NPA deducts the provisions the bank has set aside.'],['Is a ratio of zero possible?','Only if the bank reports no non-performing loans.']]},
  {slug:'net-npa-ratio-calculator',name:'Net NPA Ratio Calculator',desc:'Calculate a bank’s net NPA ratio after deducting provisions from gross NPAs and gross advances.',domain:'finance',section:'loans-credit',
   fields:[['gnpa','Gross NPAs','45000'],['prov','Provisions held against NPAs','30000'],['adv','Gross advances','1500000']],guard:'(v.adv-v.prov)',guardMsg:'Gross advances must be larger than provisions.',
   formula:'Net NPAs = gross NPAs − provisions. Net NPA ratio (%) = net NPAs ÷ (gross advances − provisions) × 100.',
   rows:[['Net NPAs','v.gnpa-v.prov'],['Net NPA ratio (%)','(v.gnpa-v.prov)/(v.adv-v.prov)*100'],['Provision coverage of gross NPAs (%)','v.prov/v.gnpa*100']],
   interpret:'Net NPA shows the stress left after provisioning. A bank with high provisions can have a low net NPA even when gross NPA is high. Use the bank’s published definition of provisions.',
   faq:[['Why is net NPA lower than gross NPA?','Because provisions already set aside are subtracted from the troubled loans.'],['What provisions should I use?','The provisions the bank reports against NPAs, as disclosed in its results.'],['Is a negative net NPA possible?','If provisions exceed gross NPAs the formula gives a negative figure, which is usually shown as zero or nil.'],['Does this include written-off loans?','No. Written-off loans leave the books and are not in gross advances.']]},
  {slug:'foir-calculator',name:'FOIR (Fixed Obligation to Income Ratio) Calculator',desc:'Calculate FOIR from monthly income and EMIs, and see how much room is left under the limit a lender may use.',domain:'finance',section:'loans-credit',
   fields:[['inc','Net monthly income','100000'],['cur','Existing monthly EMIs and obligations','15000'],['new','Proposed new EMI','20000'],['lim','Lender limit (% of income)','50']],guard:'v.inc',guardMsg:'Enter income above zero.',
   formula:'FOIR (%) = (existing obligations + proposed EMI) ÷ net monthly income × 100. Room under the limit = limit % × income − existing obligations − proposed EMI.',
   rows:[['FOIR (%)','(v.cur+v.new)/v.inc*100'],['Total monthly obligations','v.cur+v.new'],['Room under the limit (per month)','v.lim/100*v.inc-v.cur-v.new']],
   interpret:'Lenders set their own FOIR limits, often between about 40% and 60% depending on income and product. A negative room figure means the proposed EMI pushes you above the limit you entered, so a smaller loan or longer tenure may be needed.',
   faq:[['What counts as an obligation?','Existing loan EMIs, credit card minimum dues and other fixed monthly commitments. Lenders decide exactly what to include.'],['Which limit should I use?','Ask your lender. The default here is only an example.'],['Is FOIR the same as debt-to-income?','They are similar. FOIR is usually calculated monthly on net income, in the way Indian lenders describe it.'],['Does rent count?','Some lenders include it and some do not.']]},
  {slug:'book-value-per-share-calculator',name:'Book Value per Share Calculator',desc:'Calculate book value per share and the price-to-book ratio from assets, liabilities, preference capital and shares outstanding.',domain:'finance',section:'savings-investments',
   fields:[['ta','Total assets','800000'],['tl','Total liabilities','500000'],['pref','Preference share capital','0'],['sh','Shares outstanding','10000'],['px','Current share price','45']],guard:'v.sh',guardMsg:'Enter shares outstanding above zero.',
   calc:'v.bv=(v.ta-v.tl-v.pref)/v.sh;',
   formula:'Book value per share = (total assets − total liabilities − preference share capital) ÷ shares outstanding. Price-to-book ratio = share price ÷ book value per share.',
   rows:[['Book value per share','v.bv'],['Price-to-book ratio','v.px/v.bv']],
   interpret:'Book value is an accounting figure from the balance sheet. A price below book value is not automatically a bargain, because assets may be worth less than their recorded value. A negative book value means liabilities exceed assets.',
   faq:[['What is book value per share?','The net asset value that belongs to ordinary shareholders, divided by the number of shares.'],['Why subtract preference capital?','Because preference shareholders rank ahead of ordinary shareholders.'],['Is a low price-to-book good?','It can signal undervaluation or a weak business. Compare it with companies in the same industry.'],['Where do I get the numbers?','From the latest balance sheet in the company’s annual or quarterly report.']]},
  {slug:'rule-of-114-and-144-calculator',name:'Rule of 114 and Rule of 144 Calculator',desc:'Estimate how many years it takes to triple or quadruple money at a given annual return, with the exact compound figure alongside the rule of thumb.',domain:'finance',section:'savings-investments',
   fields:[['rate','Annual return (%)','8']],guard:'v.rate',guardMsg:'Enter a return above zero.',
   formula:'Rule of 114: years to triple ≈ 114 ÷ rate. Rule of 144: years to quadruple ≈ 144 ÷ rate. Exact: years = ln(multiple) ÷ ln(1 + rate ÷ 100).',
   rows:[['Years to triple (rule of 114)','114/v.rate'],['Years to triple (exact)','Math.log(3)/Math.log(1+v.rate/100)'],['Years to quadruple (rule of 144)','144/v.rate'],['Years to quadruple (exact)','Math.log(4)/Math.log(1+v.rate/100)']],
   interpret:'The shortcuts are accurate for returns in the mid single digits to low double digits, and drift at very high or very low rates. They assume the rate is constant and fully reinvested, which real investments rarely deliver.',
   faq:[['What is the rule of 114?','A shortcut: divide 114 by the annual return to estimate how long money takes to triple.'],['What is the rule of 144?','Divide 144 by the annual return to estimate the time to quadruple.'],['How is this different from the rule of 72?','The rule of 72 estimates doubling time. These estimate tripling and quadrupling.'],['Are the results guaranteed?','No. They assume a steady return, and real returns vary.']]},
  {slug:'cost-averaging-calculator',name:'Cost Averaging Calculator',desc:'See the average cost per unit when you invest the same amount at three different prices, compared with the simple average of those prices.',domain:'finance',section:'savings-investments',
   fields:[['amt','Amount invested each time','5000'],['p1','Price at purchase 1','100'],['p2','Price at purchase 2','80'],['p3','Price at purchase 3','125']],guard:'(v.p1*v.p2*v.p3)',guardMsg:'Enter prices above zero.',
   calc:'v.u=v.amt/v.p1+v.amt/v.p2+v.amt/v.p3;v.avg=(v.p1+v.p2+v.p3)/3;v.ac=3*v.amt/v.u;',
   formula:'Units bought = amount ÷ price at each purchase. Average cost = total invested ÷ total units. Simple average price = (p1 + p2 + p3) ÷ 3. Equal-amount buying always gives an average cost at or below the simple average price.',
   rows:[['Total units bought','v.u'],['Average cost per unit','v.ac'],['Simple average of the prices','v.avg'],['Saving per unit versus simple average','v.avg-v.ac']],
   interpret:'Buying a fixed amount each time buys more units when the price is low, so the average cost sits below the simple average price. This is the idea behind a SIP. It does not guarantee a profit, because the final price still decides the outcome.',
   faq:[['What is rupee cost averaging?','Investing a fixed amount at regular intervals so you buy more units when prices fall and fewer when they rise.'],['Does it guarantee profit?','No. It lowers the average cost but cannot protect against a falling market.'],['Why is average cost below the average price?','Because the average cost is a harmonic mean, which is never above the simple average.'],['Can I use more than three purchases?','This tool uses three for clarity. The same method extends to any number.']]},
  {slug:'rd-premature-closure-calculator',name:'RD Premature Closure Calculator',desc:'Estimate the payout when a recurring deposit is closed early, using a reduced interest rate after the penalty your bank applies.',domain:'finance',section:'savings-investments',
   fields:[['p','Monthly instalment','5000'],['m','Months completed','18'],['rate','Contracted RD rate (% per year)','7'],['pen','Penalty (percentage points off the rate)','1']],guard:'(v.m)',guardMsg:'Enter months completed above zero.',
   calc:'v.rr=(v.rate-v.pen)/400;v.t=0;for(var k=1;k<=v.m;k++){v.t+=v.p*Math.pow(1+v.rr,(v.m-k+1)/3);}',
   formula:'Each instalment earns interest for the months it stays in the account at the reduced rate (contracted rate − penalty), compounded quarterly. Maturity value = sum of p × (1 + r ÷ 400)^(months held ÷ 3). The calculator assumes instalments are paid at the start of each month; banks differ in day counts and rounding.',
   rows:[['Total deposited','v.p*v.m'],['Estimated payout','v.t'],['Estimated interest','v.t-v.p*v.m']],
   interpret:'Banks set their own early-closure rules: the penalty, the rate applied and the minimum period before any interest is paid. Treat the result as an estimate and confirm it with your bank before closing the account.',
   faq:[['What penalty applies on closing an RD early?','It depends on the bank. A common arrangement is a reduction of the interest rate by a fixed number of percentage points, but check your bank’s rules.'],['Is interest paid if I close very early?','Some banks pay none before a minimum period. Check the terms.'],['Why does my bank’s figure differ?','Banks use their own day-count, compounding and rounding conventions.'],['Is TDS deducted?','Tax deducted at source may apply when interest crosses the threshold set by the tax rules. This tool does not include it.']]},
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
