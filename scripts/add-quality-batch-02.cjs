#!/usr/bin/env node
'use strict';
// Quality batch 02: adds calculators that do not already exist in the catalogue.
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
  {slug:'position-size-calculator',name:'Position Size Calculator',desc:'Work out how many shares or units to buy so that a stop-loss exit risks only a fixed percentage of your trading capital.',domain:'finance',section:'savings-investments',
   fields:[['cap','Trading capital','500000'],['risk','Risk per trade (% of capital)','1'],['entry','Entry price','250'],['stop','Stop-loss price','240']],guard:'Math.abs(v.entry-v.stop)',guardMsg:'Entry and stop-loss prices must be different.',
   calc:'v.rps=Math.abs(v.entry-v.stop);v.amt=v.cap*v.risk/100;v.qty=Math.floor(v.amt/v.rps);',
   formula:'Risk amount = capital × risk % ÷ 100. Quantity = risk amount ÷ |entry price − stop-loss price|, rounded down to a whole unit.',
   rows:[['Risk amount','v.amt'],['Risk per share','v.rps'],['Quantity to buy','v.qty'],['Capital deployed','v.qty*v.entry'],['Capital deployed (% of capital)','v.qty*v.entry/v.cap*100']],
   interpret:'Sizing by risk keeps each loss to a planned fraction of capital whatever the share price. Slippage, gaps and brokerage can make the real loss larger than the stop distance suggests.',
   faq:[['What risk percentage do traders use?','Many risk-management guides discuss figures of about 0.5% to 2% of capital per trade. The right level depends on your strategy and tolerance for drawdowns.'],['Why is the quantity rounded down?','You cannot buy a fraction of a share in most markets, and rounding down keeps the risk at or below your limit.']]},
  {slug:'risk-reward-ratio-calculator',name:'Risk Reward Ratio Calculator',desc:'Compare the potential loss and potential gain of a trade and see the win rate needed just to break even.',domain:'finance',section:'savings-investments',
   fields:[['entry','Entry price','250'],['stop','Stop-loss price','240'],['target','Target price','280'],['qty','Quantity','100']],guard:'Math.abs(v.entry-v.stop)',guardMsg:'Entry and stop-loss prices must be different.',
   calc:'v.risk=Math.abs(v.entry-v.stop);v.reward=Math.abs(v.target-v.entry);v.rr=v.reward/v.risk;',
   formula:'Risk per unit = |entry − stop|. Reward per unit = |target − entry|. Risk-reward ratio = reward ÷ risk. Break-even win rate = 1 ÷ (1 + ratio), ignoring costs.',
   rows:[['Risk per share','v.risk'],['Reward per share','v.reward'],['Reward-to-risk ratio','v.rr'],['Potential loss','v.risk*v.qty'],['Potential gain','v.reward*v.qty'],['Break-even win rate (%)','100/(1+v.rr)']],
   interpret:'A higher ratio lets a strategy be profitable with a lower win rate, but a distant target is also less likely to be reached. Brokerage, taxes and slippage raise the real break-even win rate.',
   faq:[['What is a good risk-reward ratio?','There is no universal number. A 1:2 or 1:3 ratio is often cited, but the right figure depends on how often your setups actually hit the target.'],['Does the ratio guarantee profit?','No. It describes one planned trade. Results depend on how often the target is hit before the stop.']]},
  {slug:'stop-loss-price-calculator',name:'Stop Loss Price Calculator',desc:'Find the stop-loss price and the money at risk for a long position from the entry price, quantity and the percentage loss you will accept.',domain:'finance',section:'savings-investments',
   fields:[['entry','Entry price','250'],['pct','Maximum loss accepted (%)','4'],['qty','Quantity','100']],guard:'v.entry',guardMsg:'Enter an entry price above zero.',
   formula:'Stop-loss price = entry price × (1 − loss % ÷ 100). Money at risk = (entry − stop) × quantity. This is for a long position; for a short position the stop sits above entry.',
   rows:[['Stop-loss price','v.entry*(1-v.pct/100)'],['Loss per share','v.entry*v.pct/100'],['Total money at risk','v.entry*v.pct/100*v.qty'],['Position value','v.entry*v.qty']],
   interpret:'A fixed percentage ignores how volatile the share is. A stop that sits inside normal daily movement is often triggered by noise, so many traders base the distance on recent price ranges instead.',
   faq:[['Does a stop-loss guarantee my exit price?','No. In fast markets or after overnight gaps, the order can execute at a worse price than the stop level.'],['Is this valid for short positions?','The formula here is for long positions. For a short, the stop is entry × (1 + loss %).']]},
  {slug:'target-price-calculator',name:'Target Price Calculator',desc:'Calculate the price you need to reach a target percentage return, along with the profit on your position.',domain:'finance',section:'savings-investments',
   fields:[['entry','Entry price','250'],['ret','Target return (%)','12'],['qty','Quantity','100']],guard:'v.entry',guardMsg:'Enter an entry price above zero.',
   formula:'Target price = entry price × (1 + target return % ÷ 100). Profit = (target price − entry price) × quantity, before costs and tax.',
   rows:[['Target price','v.entry*(1+v.ret/100)'],['Profit per share','v.entry*v.ret/100'],['Total profit before costs','v.entry*v.ret/100*v.qty'],['Position value at target','v.entry*(1+v.ret/100)*v.qty']],
   interpret:'Treat the figure as a planning level, not a forecast. Brokerage, taxes and charges reduce the net gain, so set the target slightly above the break-even price.',
   faq:[['How do I include brokerage?','Add round-trip charges to the entry value and see the stock break-even price after fees calculator for the exact break-even level.'],['Does the target mean the price will get there?','No. It is the price at which your chosen return would be achieved, not a prediction.']]},
  {slug:'option-payoff-at-expiry-calculator',name:'Option Payoff at Expiry Calculator',desc:'Compute the profit or loss, break-even price and maximum loss of a bought call or put option at expiry for a given underlying price.',domain:'finance',section:'savings-investments',
   fields:[['strike','Strike price','24000'],['prem','Premium paid per unit','150'],['lot','Lot size (units per lot)','50'],['lots','Number of lots','2'],['spot','Underlying price at expiry','24300']],guard:'(v.strike*v.lot*v.lots)',guardMsg:'Enter strike, lot size and lots above zero.',digits:2,
   formula:'Long call payoff per unit = max(spot − strike, 0) − premium; call break-even = strike + premium. Long put payoff per unit = max(strike − spot, 0) − premium; put break-even = strike − premium. Maximum loss for a bought option = premium × units.',
   rows:[['Call: profit or loss','(Math.max(v.spot-v.strike,0)-v.prem)*v.lot*v.lots'],['Call break-even price','v.strike+v.prem'],['Put: profit or loss','(Math.max(v.strike-v.spot,0)-v.prem)*v.lot*v.lots'],['Put break-even price','v.strike-v.prem'],['Maximum loss (bought option)','v.prem*v.lot*v.lots']],
   interpret:'The payoff shown is at expiry only. Before expiry the option price also depends on time value and volatility. Selling options has a different payoff and can lose more than the premium received.',
   faq:[['Is this payoff before or after charges?','Before. Brokerage, exchange charges and taxes reduce the net result.'],['Why is the maximum loss the premium?','A bought option can expire worthless, so the most you lose is the premium paid. This does not apply to sold options.']]},
  {slug:'futures-profit-loss-calculator',name:'Futures Profit and Loss Calculator',desc:'Calculate the gross profit or loss on a futures trade from the entry price, exit price, lot size and number of lots, for both long and short positions.',domain:'finance',section:'savings-investments',
   fields:[['entry','Entry price','24000'],['exit','Exit price','24150'],['lot','Lot size (units per lot)','50'],['lots','Number of lots','1']],guard:'(v.lot*v.lots)',guardMsg:'Enter lot size and lots above zero.',
   formula:'Long profit = (exit − entry) × lot size × lots. Short profit = (entry − exit) × lot size × lots. Contract value = entry × lot size × lots.',
   rows:[['Long position: profit or loss','(v.exit-v.entry)*v.lot*v.lots'],['Short position: profit or loss','(v.entry-v.exit)*v.lot*v.lots'],['Contract value at entry','v.entry*v.lot*v.lots'],['Move in price (%)','(v.exit-v.entry)/v.entry*100']],
   interpret:'Futures are leveraged, so a small price move can cause a large gain or loss relative to the margin posted. The result excludes brokerage, exchange charges, taxes and any mark-to-market funding costs.',
   faq:[['Do I need to enter the margin?','No. Margin requirements are set by the exchange and broker and change over time, so this tool shows only the price-based profit or loss.'],['Why are both long and short results shown?','So you can see the effect of either direction from the same entry and exit prices.']]},
  {slug:'volatility-scaling-calculator',name:'Volatility Scaling Calculator',desc:'Convert daily volatility to annualised volatility and estimate a one-standard-deviation price range over your holding period.',domain:'finance',section:'savings-investments',
   fields:[['daily','Daily volatility (standard deviation of daily returns, %)','1.2'],['days','Trading days per year','252'],['hold','Holding period (trading days)','10'],['price','Current price','250']],guard:'(v.daily*v.days)',guardMsg:'Enter daily volatility and trading days above zero.',
   calc:'v.hv=v.daily*Math.sqrt(v.hold);',
   formula:'Annualised volatility = daily volatility × √(trading days per year). Volatility over n days = daily volatility × √n. One-standard-deviation range ≈ price × (1 ± volatility over n days ÷ 100).',
   rows:[['Annualised volatility (%)','v.daily*Math.sqrt(v.days)'],['Volatility over the holding period (%)','v.hv'],['Lower end of 1σ range','v.price*(1-v.hv/100)'],['Upper end of 1σ range','v.price*(1+v.hv/100)']],
   interpret:'The square-root-of-time rule assumes returns are independent and equally volatile each day. Real markets show volatility clustering and fat tails, so large moves occur more often than a normal curve implies.',
   faq:[['What does one standard deviation mean?','Under a normal-distribution assumption, roughly two thirds of outcomes fall within one standard deviation. Real returns have heavier tails.'],['Which number of trading days should I use?','Many markets have around 250 to 252 trading days per year, but the exact figure depends on the exchange calendar.']]},
  {slug:'kelly-criterion-calculator',name:'Kelly Criterion Calculator',desc:'Estimate the fraction of capital the Kelly formula suggests risking on a repeated bet from the win probability and the win-to-loss payoff ratio.',domain:'finance',section:'savings-investments',
   fields:[['p','Probability of winning (%)','55'],['b','Win-to-loss payoff ratio (gain per unit risked)','1.5']],guard:'v.b',guardMsg:'Enter a payoff ratio above zero.',
   calc:'v.f=Math.max(0,(v.p/100)-(1-v.p/100)/v.b);',
   formula:'Kelly fraction f* = p − (1 − p) ÷ b, where p is the probability of winning and b is the gain per unit risked. A negative result means no edge, so the fraction is shown as zero.',
   rows:[['Full Kelly fraction of capital (%)','v.f*100'],['Half Kelly (%)','v.f*50'],['Expected gain per unit risked','(v.p/100)*v.b-(1-v.p/100)']],
   interpret:'Kelly maximises long-run growth only if your probability estimates are accurate. Because estimates are uncertain, many practitioners use a fraction such as half Kelly. It is a sizing concept, not a prediction.',
   faq:[['Why use half Kelly?','Full Kelly is very sensitive to estimation error and produces large swings. Fractional Kelly reduces volatility at the cost of some growth.'],['Can I use this for stocks?','It is built for repeated bets with defined odds. Markets rarely give exact probabilities, so treat the output as a rough guide.']]},
  {slug:'credit-deposit-ratio-calculator',name:'Credit Deposit Ratio Calculator',desc:'Calculate a bank’s credit-deposit ratio and how much headroom remains against a target ratio.',domain:'finance',section:'loans-credit',
   fields:[['loans','Total loans and advances','850000'],['dep','Total deposits','1200000'],['target','Target ratio (%)','75']],guard:'v.dep',guardMsg:'Enter deposits above zero.',
   formula:'Credit-deposit ratio (%) = total loans and advances ÷ total deposits × 100. Lending headroom = target ratio × deposits − loans.',
   rows:[['Credit-deposit ratio (%)','v.loans/v.dep*100'],['Lending headroom against target','v.target/100*v.dep-v.loans'],['Deposits not lent out','v.dep-v.loans']],
   interpret:'A high ratio means the bank lends most of its deposits and may rely more on other funding. A low ratio can mean idle funds. Reported ratios depend on how a bank defines loans and deposits.',
   faq:[['Is a higher ratio better?','Not necessarily. It shows how much of the deposit base is lent out, which affects both income and liquidity risk.'],['Can the headroom be negative?','Yes. A negative figure means lending is already above the target ratio.']]},
  {slug:'cost-to-income-ratio-calculator',name:'Cost to Income Ratio Calculator',desc:'Measure how much of a bank’s or business’s operating income is consumed by operating costs.',domain:'finance',section:'loans-credit',
   fields:[['cost','Operating expenses','420000'],['income','Operating income','900000']],guard:'v.income',guardMsg:'Enter operating income above zero.',
   formula:'Cost-to-income ratio (%) = operating expenses ÷ operating income × 100. Operating profit before provisions = operating income − operating expenses.',
   rows:[['Cost-to-income ratio (%)','v.cost/v.income*100'],['Operating profit before provisions','v.income-v.cost'],['Operating profit margin (%)','(v.income-v.cost)/v.income*100']],
   interpret:'A lower ratio indicates greater efficiency. Compare banks of similar size and business mix, because branch-heavy retail banks usually run higher ratios than wholesale lenders.',
   faq:[['What counts as operating income for a bank?','Typically net interest income plus fee and other non-interest income, as defined in the bank’s own financial statements.'],['Is a falling ratio always good?','Usually, but cutting spending on risk controls or technology can lower the ratio while raising future risk.']]},
  {slug:'casa-ratio-calculator',name:'CASA Ratio Calculator',desc:'Calculate a bank’s CASA ratio, the share of deposits held in current and savings accounts.',domain:'finance',section:'loans-credit',
   fields:[['cur','Current account deposits','180000'],['sav','Savings account deposits','420000'],['total','Total deposits','1200000']],guard:'v.total',guardMsg:'Enter total deposits above zero.',
   formula:'CASA ratio (%) = (current account deposits + savings account deposits) ÷ total deposits × 100.',
   rows:[['CASA deposits','v.cur+v.sav'],['CASA ratio (%)','(v.cur+v.sav)/v.total*100'],['Term deposits (remainder)','v.total-v.cur-v.sav']],
   interpret:'CASA deposits usually carry lower interest cost than term deposits, so a higher ratio often supports a bank’s margins. Savings balances can leave quickly when rates elsewhere rise.',
   faq:[['What does CASA stand for?','Current Account Savings Account.'],['Why do banks track it?','It indicates how much of a bank’s funding comes from relatively low-cost deposits.']]},
  {slug:'provision-coverage-ratio-calculator',name:'Provision Coverage Ratio Calculator',desc:'Calculate how much of a bank’s gross non-performing assets is covered by provisions.',domain:'finance',section:'loans-credit',
   fields:[['prov','Provisions held for non-performing assets','60000'],['gnpa','Gross non-performing assets','80000']],guard:'v.gnpa',guardMsg:'Enter gross non-performing assets above zero.',
   formula:'Provision coverage ratio (%) = provisions held against non-performing assets ÷ gross non-performing assets × 100. Net exposure after provisions = gross NPAs − provisions.',
   rows:[['Provision coverage ratio (%)','v.prov/v.gnpa*100'],['Exposure not covered by provisions','Math.max(0,v.gnpa-v.prov)']],
   interpret:'A higher ratio suggests a larger cushion against loan losses. Regulators and banks may define the numerator differently, for example whether technical write-offs are included, so check the definition used in a bank’s report.',
   faq:[['Is a ratio above 100% possible?','Yes, if provisions exceed gross NPAs, although this is uncommon.'],['Is the ratio an official regulatory measure?','Definitions vary by regulator and by bank. Use this tool for comparison and learning, and refer to published disclosures for official figures.']]}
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
