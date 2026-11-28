#!/usr/bin/env node
'use strict';
// Quality batch 03: adds calculators that do not already exist in the catalogue.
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
  {slug:'intraday-trade-net-profit-calculator',name:'Intraday Trade Net Profit Calculator',desc:'Work out the net profit or loss of a same-day trade after brokerage and other charges you enter, and the price move needed to break even.',domain:'finance',section:'savings-investments',
   fields:[['buy','Buy price','500'],['sell','Sell price','506'],['qty','Quantity','200'],['brk','Brokerage per order (flat amount)','20'],['oth','Other charges and taxes for the round trip (total)','45']],guard:'(v.buy*v.qty)',guardMsg:'Enter a buy price and quantity above zero.',
   calc:'v.gross=(v.sell-v.buy)*v.qty;v.cost=2*v.brk+v.oth;',
   formula:'Gross profit = (sell − buy) × quantity. Total charges = 2 × brokerage per order + other charges. Net profit = gross profit − total charges. Break-even move per share = total charges ÷ quantity.',
   rows:[['Gross profit or loss','v.gross'],['Total charges','v.cost'],['Net profit or loss','v.gross-v.cost'],['Break-even price move per share','v.cost/v.qty'],['Net return on traded value (%)','(v.gross-v.cost)/(v.buy*v.qty)*100']],
   interpret:'Charges are paid whether the trade wins or loses, so frequent small trades need a larger price move just to break even. Enter the actual charges from your broker contract note, because rates differ by broker, exchange and country.',
   faq:[['Why do I enter charges myself?','Brokerage, exchange fees and taxes change over time and differ by broker and jurisdiction. Using your contract note keeps the result accurate.'],['Does this include tax on profit?','No. Tax on trading profit depends on your country and status and is not included.']]},
  {slug:'theoretical-ex-rights-price-calculator',name:'Theoretical Ex-Rights Price Calculator',desc:'Estimate a share’s price after a rights issue from the cum-rights price, the subscription price and the rights ratio.',domain:'finance',section:'savings-investments',
   fields:[['price','Cum-rights market price','200'],['sub','Rights subscription price','150'],['held','Existing shares in the ratio','4'],['new','New shares offered in the ratio','1']],guard:'(v.held+v.new)',guardMsg:'Enter share counts above zero.',
   formula:'TERP = (existing shares × cum-rights price + new shares × subscription price) ÷ (existing shares + new shares). Value of a right per new share = TERP − subscription price.',
   rows:[['Theoretical ex-rights price','(v.held*v.price+v.new*v.sub)/(v.held+v.new)'],['Value of one right per new share','(v.held*v.price+v.new*v.sub)/(v.held+v.new)-v.sub'],['Fall from cum-rights price (%)','(v.price-(v.held*v.price+v.new*v.sub)/(v.held+v.new))/v.price*100']],
   interpret:'TERP is an estimate. The actual opening price depends on market sentiment and how the funds raised will be used. A rights issue at a discount dilutes the price per share but not the total value of a fully participating holder.',
   faq:[['Does a fall in price after a rights issue mean a loss?','Not by itself. A holder who takes up the rights keeps the same proportional ownership, and the lower price per share is offset by owning more shares.'],['What if I do not subscribe?','Rights can often be sold or may lapse. Check the terms of the specific issue.']]},
  {slug:'bonus-share-adjusted-price-calculator',name:'Bonus Share Adjusted Price Calculator',desc:'Find the share price and number of shares after a bonus issue and see that total holding value is unchanged before market moves.',domain:'finance',section:'savings-investments',
   fields:[['shares','Shares you hold','100'],['price','Price before bonus','1200'],['bonus','Bonus shares per existing block','1'],['block','Existing shares per block','2']],guard:'v.block',guardMsg:'Enter existing shares per block above zero.',
   calc:'v.ratio=v.bonus/v.block;v.newShares=v.shares*(1+v.ratio);',
   formula:'Shares after bonus = shares × (1 + bonus ÷ existing). Adjusted price = price ÷ (1 + bonus ÷ existing). Holding value = shares × price, unchanged by the adjustment itself.',
   rows:[['Shares after bonus','v.newShares'],['Adjusted price per share','v.price/(1+v.ratio)'],['Holding value before','v.shares*v.price'],['Holding value after (before market moves)','v.newShares*v.price/(1+v.ratio)']],
   interpret:'A bonus issue does not create value; it splits the same company into more shares. Per-share figures such as earnings and dividends are adjusted in the same proportion.',
   faq:[['Is a bonus issue the same as a stock split?','Economically similar. Both increase the number of shares and reduce the price per share. They differ in accounting treatment and face value.'],['Will the price really fall by this exact amount?','The mechanical adjustment is exact, but the market price can move for other reasons on the same day.']]},
  {slug:'margin-funding-interest-cost-calculator',name:'Margin Funding Interest Cost Calculator',desc:'Calculate the interest cost of buying shares with borrowed money and the return needed just to cover that cost.',domain:'finance',section:'savings-investments',
   fields:[['value','Total position value','500000'],['own','Your own contribution','200000'],['rate','Annual interest rate on borrowed amount (%)','14'],['days','Days held','45']],guard:'v.value',guardMsg:'Enter a position value above zero.',
   calc:'v.loan=Math.max(0,v.value-v.own);v.int=v.loan*v.rate/100*v.days/365;',
   formula:'Borrowed amount = position value − own contribution. Interest = borrowed amount × annual rate ÷ 100 × days ÷ 365. Break-even price rise = interest ÷ position value.',
   rows:[['Borrowed amount','v.loan'],['Interest cost for the holding period','v.int'],['Price rise needed to cover interest (%)','v.int/v.value*100'],['Interest per day','v.loan*v.rate/100/365']],
   interpret:'Leverage amplifies losses as well as gains, and a fall in price can trigger a margin call. Brokerage and taxes are extra. Use this to see how fast interest eats into returns on a long hold.',
   faq:[['Can I lose more than my own money?','With borrowed funds, losses can exceed your own contribution if the position is not closed in time. Check your broker’s margin rules.'],['Is the interest simple or compounded?','This tool uses simple daily interest. Providers may charge differently.']]},
  {slug:'short-sale-profit-loss-calculator',name:'Short Sale Profit and Loss Calculator',desc:'Calculate the profit or loss on a short sale from the sell price, buy-back price, quantity and borrowing cost.',domain:'finance',section:'savings-investments',
   fields:[['sell','Short sale price','300'],['cover','Buy-back price','270'],['qty','Quantity','100'],['fee','Borrowing cost and charges (total)','150']],guard:'(v.sell*v.qty)',guardMsg:'Enter a sale price and quantity above zero.',
   formula:'Profit = (short sale price − buy-back price) × quantity − borrowing cost and charges. Loss on a short is not capped, because the price can keep rising.',
   rows:[['Gross profit or loss','(v.sell-v.cover)*v.qty'],['Net profit or loss after costs','(v.sell-v.cover)*v.qty-v.fee'],['Net return on sale proceeds (%)','((v.sell-v.cover)*v.qty-v.fee)/(v.sell*v.qty)*100']],
   interpret:'Short selling carries theoretically unlimited risk and may be restricted or taxed differently depending on the market. This tool shows arithmetic only and is not a recommendation to short any security.',
   faq:[['Why is the loss unlimited?','A share price has no upper limit, so the cost of buying back can rise without bound.'],['Is short selling allowed everywhere?','Rules differ by exchange and product. Check your broker and local regulations.']]},
  {slug:'holding-period-annualised-return-calculator',name:'Holding Period Annualised Return Calculator',desc:'Convert a total return over any holding period into an annualised return, including dividends received.',domain:'finance',section:'savings-investments',
   fields:[['buy','Purchase price per share','400'],['now','Current or sale price per share','520'],['div','Dividends received per share','12'],['days','Days held','540']],guard:'(v.buy*v.days)',guardMsg:'Enter a purchase price and days held above zero.',
   calc:'v.tot=(v.now+v.div)/v.buy;',
   formula:'Total return = (current price + dividends − purchase price) ÷ purchase price. Annualised return = (1 + total return)^(365 ÷ days) − 1.',
   rows:[['Total return (%)','(v.tot-1)*100'],['Annualised return (%)','(Math.pow(v.tot,365/v.days)-1)*100'],['Holding period (years)','v.days/365']],
   interpret:'Annualising short periods can exaggerate results, so treat annualised figures from holding periods under a year with caution. The calculation assumes dividends are not reinvested and ignores taxes and charges.',
   faq:[['Why annualise returns?','It lets you compare investments held for different lengths of time on a common yearly basis.'],['How is this different from CAGR?','It is the same compounding idea, applied here to a holding period measured in days and with dividends added to the ending value.']]},
  {slug:'share-buyback-impact-calculator',name:'Share Buyback Impact Calculator',desc:'Estimate how a share buyback changes the number of shares, earnings per share and the cash spent, holding net income constant.',domain:'finance',section:'savings-investments',
   fields:[['shares','Shares outstanding','10000000'],['bb','Shares to be bought back','500000'],['price','Buyback price per share','250'],['ni','Net income','300000000']],guard:'(v.shares-v.bb)',guardMsg:'The buyback must be smaller than the shares outstanding.',
   calc:'v.after=v.shares-v.bb;',
   formula:'Shares after = shares − shares bought back. EPS = net income ÷ shares. Buyback cost = shares bought back × price. This simple view holds net income constant and ignores lost interest on the cash used.',
   rows:[['Shares after buyback','v.after'],['EPS before','v.ni/v.shares'],['EPS after (net income unchanged)','v.ni/v.after'],['Cash spent on buyback','v.bb*v.price'],['EPS increase (%)','(v.shares/v.after-1)*100']],
   interpret:'Higher EPS from a buyback is partly arithmetic. In practice the cash spent would have earned interest or been invested elsewhere, so the real effect on value depends on the price paid versus intrinsic value.',
   faq:[['Does a buyback always create value?','No. It can create value if shares are bought below intrinsic value and destroy value if the price paid is too high.'],['Why hold net income constant?','To isolate the share-count effect. In reality lost interest income on the cash may reduce net income slightly.']]},
  {slug:'flat-to-reducing-interest-rate-calculator',name:'Flat to Reducing Balance Interest Rate Calculator',desc:'Convert a quoted flat interest rate into the effective annual reducing-balance rate you really pay on an instalment loan.',domain:'finance',section:'loans-credit',
   fields:[['p','Loan amount','300000'],['flat','Flat interest rate per year (%)','8'],['years','Tenure (years)','3']],guard:'(v.p*v.years)',guardMsg:'Enter a loan amount and tenure above zero.',
   calc:'v.n=Math.round(v.years*12);v.emi=(v.p+v.p*v.flat/100*v.years)/v.n;var lo=0,hi=1;for(var k=0;k<200;k++){var m=(lo+hi)/2;var pv=m===0?v.p:v.emi*(1-Math.pow(1+m,-v.n))/m;if(pv>v.p)lo=m;else hi=m;}v.mr=(lo+hi)/2;',
   formula:'Flat-rate EMI = (principal + principal × flat rate × years) ÷ number of months. The reducing-balance monthly rate r solves principal = EMI × (1 − (1 + r)^−n) ÷ r. The nominal annual reducing rate is 12 × r.',
   rows:[['Monthly instalment (EMI)','v.emi'],['Total interest paid','v.emi*v.n-v.p'],['Equivalent reducing-balance rate (% per year)','v.mr*1200'],['Effective annual rate (%)','(Math.pow(1+v.mr,12)-1)*100']],
   interpret:'A flat rate charges interest on the original amount for the whole tenure even as you repay, so the true cost is much higher than the quoted figure. Compare loans on reducing-balance or APR terms.',
   faq:[['Why is the reducing rate higher than the flat rate?','Because you repay part of the principal each month but interest keeps being charged on the full original amount.'],['Are fees included?','No. Processing fees and insurance raise the real cost further, so add them separately when comparing offers.']]},
  {slug:'fd-premature-withdrawal-penalty-calculator',name:'FD Premature Withdrawal Penalty Calculator',desc:'Estimate what you receive if you break a fixed deposit early after a penalty reduces the interest rate.',domain:'finance',section:'savings-investments',
   fields:[['p','Deposit amount','500000'],['rate','Contract interest rate (% per year)','7'],['pen','Penalty (percentage points off the rate)','1'],['months','Months completed','18']],guard:'(v.p*v.months)',guardMsg:'Enter an amount and months above zero.',
   calc:'v.r2=Math.max(0,v.rate-v.pen);v.q=v.months/3;',
   formula:'Value at contract rate = principal × (1 + rate ÷ 400)^(months ÷ 3). Value after penalty uses (rate − penalty). Interest lost = difference between the two. Quarterly compounding is assumed.',
   rows:[['Value at contract rate','v.p*Math.pow(1+v.rate/400,v.q)'],['Amount received after penalty','v.p*Math.pow(1+v.r2/400,v.q)'],['Interest lost to penalty','v.p*Math.pow(1+v.rate/400,v.q)-v.p*Math.pow(1+v.r2/400,v.q)'],['Effective interest earned','v.p*Math.pow(1+v.r2/400,v.q)-v.p']],
   interpret:'Banks set their own penalty and some apply the rate for the actual period held rather than the contract rate. Read your deposit terms, because penalties and compounding rules differ.',
   faq:[['Is the penalty always one percentage point?','No. It varies by bank and product, so enter the figure from your deposit terms.'],['Does tax apply?','Interest on deposits may be taxable. This tool shows pre-tax amounts.']]},
  {slug:'loan-foreclosure-charge-calculator',name:'Loan Foreclosure Charge Calculator',desc:'Calculate the charge for closing a loan early and the net interest you save compared with paying all remaining EMIs.',domain:'finance',section:'loans-credit',
   fields:[['out','Outstanding principal','800000'],['pct','Foreclosure charge (% of outstanding)','2'],['emi','Monthly EMI','18000'],['left','Months remaining','60']],guard:'v.out',guardMsg:'Enter an outstanding principal above zero.',
   calc:'v.chg=v.out*v.pct/100;v.rest=v.emi*v.left;',
   formula:'Foreclosure charge = outstanding principal × charge %. Cost to close now = outstanding principal + charge. Interest saved = (EMI × months remaining) − outstanding principal − charge.',
   rows:[['Foreclosure charge','v.chg'],['Total payable to close now','v.out+v.chg'],['Total of remaining EMIs','v.rest'],['Net interest saved by closing now','v.rest-v.out-v.chg']],
   interpret:'Floating-rate loans to individuals often carry no foreclosure charge in some jurisdictions, while fixed-rate loans commonly do. Check your agreement and local rules before assuming a charge applies.',
   faq:[['Should I always foreclose?','Compare the interest saved with what your cash would earn elsewhere and keep an emergency reserve.'],['Does the charge include tax?','This tool does not add taxes on the charge. Add them if your lender applies them.']]},
  {slug:'tier-1-capital-ratio-calculator',name:'Tier 1 Capital Ratio Calculator',desc:'Calculate a bank’s Tier 1 capital ratio from Tier 1 capital and risk-weighted assets, and the surplus over a required minimum.',domain:'finance',section:'loans-credit',
   fields:[['t1','Tier 1 capital','95000'],['rwa','Risk-weighted assets','800000'],['min','Required minimum ratio (%)','9']],guard:'v.rwa',guardMsg:'Enter risk-weighted assets above zero.',
   formula:'Tier 1 capital ratio (%) = Tier 1 capital ÷ risk-weighted assets × 100. Surplus capital = Tier 1 capital − required minimum ratio × risk-weighted assets.',
   rows:[['Tier 1 capital ratio (%)','v.t1/v.rwa*100'],['Surplus or shortfall over the minimum (capital)','v.t1-v.min/100*v.rwa'],['Headroom over the minimum (percentage points)','v.t1/v.rwa*100-v.min']],
   interpret:'Required minimums differ by regulator, bank type and buffers, so enter the figure that applies to the bank you are studying. The calculation is a simplified classroom model of bank capital rules.',
   faq:[['What counts as Tier 1 capital?','Broadly, common equity and certain perpetual instruments as defined by the applicable regulator. Use the bank’s reported figure.'],['Is a higher ratio better for depositors?','A higher ratio indicates a larger loss-absorbing buffer relative to risk, all else equal.']]},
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
