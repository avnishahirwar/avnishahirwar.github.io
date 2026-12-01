#!/usr/bin/env node
'use strict';
// Quality batch 10: adds calculators that do not already exist in the catalogue.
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
  {slug:'kisan-credit-card-interest-calculator',name:'Kisan Credit Card (KCC) Interest Calculator',desc:'Estimate the simple interest on a Kisan Credit Card withdrawal for the days it stays outstanding, with an optional interest subvention.',domain:'agri',section:'loans-credit',
   fields:[['amt','Amount drawn (₹)','300000'],['rate','Annual interest rate charged by the bank (%)','7'],['sub','Interest subvention or concession you receive (% per year, 0 if none)','0'],['days','Days the amount stays outstanding','300']],
   guard:'v.amt>0&&v.days>=1&&v.days<=3650&&v.rate<=50&&v.sub<=v.rate',guardMsg:'Check the amount, days, rate and that the subvention does not exceed the rate.',
   calc:'v.xeff=v.rate-v.sub;v.xint=v.amt*v.xeff/100*v.days/365;v.xtot=v.amt+v.xint;v.xdaily=v.amt*v.xeff/100/365;v.xint0=v.amt*v.rate/100*v.days/365;',
   formula:'Effective rate = bank rate minus any subvention. Interest = amount × effective rate ÷ 100 × days ÷ 365, treated as simple interest on one withdrawal that is outstanding for the whole period. Interest per day = amount × effective rate ÷ 100 ÷ 365. Banks usually calculate on the daily balance, so a limit with several withdrawals and repayments needs each period worked out separately.',
   rows:[['Effective annual rate (%)','v.xeff'],['Interest for the period','v.xint'],['Amount plus interest','v.xtot'],['Interest per day','v.xdaily'],['Interest at the full bank rate with no subvention','v.xint0']],
   interpret:'Enter the rate your bank actually quotes and any concession you qualify for, such as an interest subvention for timely repayment. Subvention schemes and their conditions change, so confirm with your branch before relying on the lower rate. The result is an estimate for one withdrawal; your bank statement will differ if you withdraw or repay in parts.',
   faq:[['Is KCC interest simple or compound?','It is usually charged as simple interest on the daily outstanding balance and may be compounded at intervals set by the bank. This calculator shows simple interest for one withdrawal.'],['What is an interest subvention?','A government concession that reduces the interest you effectively pay when you repay on time. Its percentage and conditions are set by government orders, so check them with your bank.'],['Why enter the rate myself?','Banks set the lending rate and it changes. Entering your own rate keeps the answer correct for your loan.'],['Can I use this for several withdrawals?','Run it once for each period and amount, then add the interest. The result will be close to your bank statement when balances change.']]},
  {slug:'gold-value-calculator',name:'Gold Value Calculator (Weight, Karat, Making Charges, GST)',desc:'Estimate the price of a gold item from its weight, karat, the rate per gram of 24K gold, making charges and GST.',domain:'finance',section:'savings-investments',
   fields:[['wt','Weight of the item (grams)','10'],['kt','Karat (24, 22, 18 or 14)','22'],['rate','Rate per gram of 24K gold today (₹), enter the current market rate','10000'],['mk','Making charges (% of gold value)','8'],['gg','GST on gold value (%)','3'],['gm','GST on making charges (%)','5']],
   guard:'v.wt>0&&v.kt>0&&v.kt<=24&&v.rate>0&&v.mk<=100&&v.gg<=30&&v.gm<=30',guardMsg:'Check the weight, karat and rates.',
   calc:'v.xpure=v.wt*v.kt/24;v.xgold=v.xpure*v.rate;v.xmake=v.xgold*v.mk/100;v.xgst=v.xgold*v.gg/100+v.xmake*v.gm/100;v.xtotal=v.xgold+v.xmake+v.xgst;',
   formula:'Pure gold content = weight × karat ÷ 24. Gold value = pure gold content × the rate per gram of 24K gold you enter. Making charges = gold value × making percentage. GST = gold value × GST on gold + making charges × GST on making. Total = gold value + making charges + GST. The calculator does not fetch a live price, so use today\'s rate from your jeweller or an official source.',
   rows:[['Pure gold content (grams)','v.xpure'],['Gold value','v.xgold'],['Making charges','v.xmake'],['GST','v.xgst'],['Estimated total price','v.xtotal']],
   interpret:'The total is an estimate of what a jeweller may charge. Stone, hallmarking and handling fees, wastage and the jeweller\'s own rate can change it. When you sell, expect a lower figure because making charges are usually not refunded and buyers deduct for purity testing. The rate default is only an example; replace it with the current rate.',
   faq:[['Why do I enter the gold rate?','Gold prices change through the day. A fixed number on this page would soon be wrong, so you enter the current 24K rate per gram.'],['How is 22K gold priced?','22K gold is 22 parts gold in 24, so its pure content is 22 ÷ 24 of the weight. The calculator applies that before multiplying by the 24K rate.'],['What GST applies?','GST rates for gold and for making charges are set by the GST Council, and the calculator lets you edit both. Confirm the current rates on your bill.'],['Will I get this value if I sell?','Usually less. Making charges and GST are not normally returned, and buyers value only the pure gold after testing.']]},
  {slug:'neet-score-calculator',name:'NEET UG Score Calculator (Marks, Accuracy, Unattempted)',desc:'Work out your NEET UG score from correct and wrong answers using +4 and -1 marking, with accuracy and unattempted questions.',domain:'math',section:'business-operations',
   fields:[['cor','Correct answers','130'],['wr','Wrong answers','30']],
   guard:'v.cor+v.wr<=180',guardMsg:'Correct plus wrong answers cannot exceed 180 questions.',
   calc:'v.xscore=4*v.cor-v.wr;v.xun=180-v.cor-v.wr;v.xacc=(v.cor+v.wr)>0?v.cor/(v.cor+v.wr)*100:0;v.xpct=v.xscore/720*100;',
   formula:'Under the marking scheme this tool assumes, each correct answer gives 4 marks and each wrong answer takes away 1 mark, out of 180 questions and 720 marks. Score = 4 × correct − wrong. Unattempted = 180 − correct − wrong. Accuracy = correct ÷ (correct + wrong) × 100. Score percentage = score ÷ 720 × 100. Always check the current official information bulletin from the exam authority, since the pattern can change.',
   rows:[['Your score (out of 720)','v.xscore'],['Unattempted questions','v.xun'],['Accuracy on attempted questions (%)','v.xacc'],['Score as a percentage of 720','v.xpct']],
   interpret:'This gives marks only. It does not predict rank or percentile, which depend on how everyone else scores in that year, and it does not tell you which college you will get. Each wrong answer costs one mark plus the four you did not gain, so guessing helps only when you are fairly sure.',
   faq:[['What is the NEET UG marking scheme?','This tool assumes +4 for a correct answer and −1 for a wrong one, with no marks for unattempted questions, out of 180 questions. Confirm with the official bulletin for your year.'],['Can this calculator tell my rank?','No. Rank and percentile depend on the scores of all candidates that year. Use the exam authority\'s result and counselling information.'],['Should I guess when unsure?','A guess gains 4 marks if right and loses 1 if wrong, so the break-even chance is 20%. If you can rule out options and your chance is above that, guessing raises the expected score.'],['How is accuracy measured?','Correct answers divided by attempted answers (correct plus wrong), shown as a percentage.']]},
  {slug:'upsc-prelims-score-calculator',name:'UPSC Prelims Score Calculator (GS Paper I and CSAT)',desc:'Estimate your UPSC Civil Services Prelims GS Paper I score with negative marking and check the 33% CSAT qualifying mark.',domain:'math',section:'business-operations',
   fields:[['gc','GS Paper I correct answers (out of 100 questions)','60'],['gw','GS Paper I wrong answers','20'],['cc','CSAT correct answers (out of 80 questions)','50'],['cw','CSAT wrong answers','10']],
   guard:'v.gc+v.gw<=100&&v.cc+v.cw<=80',guardMsg:'GS Paper I has 100 questions and CSAT has 80; correct plus wrong cannot exceed them.',
   calc:'v.xgs=2*v.gc-2/3*v.gw;v.xgun=100-v.gc-v.gw;v.xcs=2.5*v.cc-2.5/3*v.cw;v.xq=v.xcs>=66?1:0;',
   formula:'This tool assumes GS Paper I has 100 questions of 2 marks each with one-third negative marking, so score = 2 × correct − (2 ÷ 3) × wrong, out of 200. It assumes CSAT has 80 questions of 2.5 marks each with one-third negative marking, so score = 2.5 × correct − (2.5 ÷ 3) × wrong, out of 200, and a qualifying mark of 33% (66 marks). Check the current notification for the exam year.',
   rows:[['GS Paper I score (out of 200)','v.xgs'],['GS Paper I unattempted','v.xgun'],['CSAT score (out of 200)','v.xcs'],['CSAT meets the 66-mark qualifying level (1 = yes, 0 = no)','v.xq']],
   interpret:'Only the GS Paper I score is used for the cut-off, and CSAT counts only as a pass or fail at the qualifying mark. The cut-off changes each year with difficulty and category, so compare your GS score with the official cut-off for your category once it is published, not with a fixed number. Negative marks mean each wrong answer cancels a third of a right one.',
   faq:[['How is UPSC Prelims negative marking applied?','One-third of the marks for a question is deducted for each wrong answer, which is 0.67 for GS Paper I and about 0.83 for CSAT in this tool\'s assumptions.'],['Does CSAT count toward the cut-off?','No. CSAT is qualifying: you need at least 33% (66 of 200), but its marks are not added to the GS Paper I score used for the cut-off.'],['What is the cut-off?','It varies each year and by category. The commission publishes it after the result, so no calculator can state it in advance.'],['Is this an official result?','No. It is an estimate from the marking scheme. The commission\'s result is the only official score.']]},
  {slug:'election-vote-share-calculator',name:'Election Vote Share and Margin Calculator',desc:'Calculate a candidate\'s vote share, the winning margin in votes and percent, and voter turnout from the vote counts.',domain:'math',section:'business-operations',
   fields:[['cand','Winning candidate votes','85000'],['sec','Runner-up votes','70000'],['tot','Total valid votes polled','200000'],['ele','Registered electors in the constituency','350000']],
   guard:'v.tot>0&&v.cand+v.sec<=v.tot&&v.tot<=v.ele&&v.cand>=v.sec',guardMsg:'Check that winner plus runner-up does not exceed total votes, total does not exceed electors, and the winner has at least the runner-up\'s votes.',
   calc:'v.xs1=v.cand/v.tot*100;v.xs2=v.sec/v.tot*100;v.xm=v.cand-v.sec;v.xmp=v.xm/v.tot*100;v.xto=v.tot/v.ele*100;',
   formula:'Vote share = candidate votes ÷ total valid votes × 100. Margin = winner votes − runner-up votes. Margin percent = margin ÷ total valid votes × 100. Turnout = total valid votes ÷ registered electors × 100, which ignores rejected and NOTA-adjusted differences and postal ballots counted separately, so official turnout may differ slightly.',
   rows:[['Winner vote share (%)','v.xs1'],['Runner-up vote share (%)','v.xs2'],['Winning margin (votes)','v.xm'],['Winning margin (% of valid votes)','v.xmp'],['Turnout (% of registered electors)','v.xto']],
   interpret:'Use the final figures published by the election commission, not partial counting-day numbers. A narrow margin percent means a small swing could have changed the result. Vote share shows support among those who voted, not among all electors, so compare it with turnout.',
   faq:[['What is vote share?','The candidate\'s votes divided by the total valid votes polled, as a percentage.'],['How is turnout different from vote share?','Turnout is the share of registered electors who voted. Vote share is each candidate\'s part of the votes that were counted as valid.'],['Does this work for any election?','Yes, for any contest with vote counts. It gives arithmetic only and does not model seat conversion.'],['Where do I get official figures?','From the election commission\'s published results for the constituency.']]}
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
