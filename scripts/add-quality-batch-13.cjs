#!/usr/bin/env node
'use strict';
// Quality batch 13 (rebuilds two pages that could not calculate): adds calculators that do not already exist in the catalogue.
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
  {slug:'bond-yield-calculator',replace:true,name:'Bond Yield Calculator (Current Yield and Yield to Maturity)',desc:'Work out a bond’s current yield and yield to maturity (YTM) from its price, face value, coupon rate, years left and coupon frequency.',domain:'finance',section:'invest',
   fields:[['face','Face value (₹ or $)','1000'],['price','Current market price','950'],['rate','Annual coupon rate (%)','6'],['years','Years to maturity','5'],['fq','Coupons per year (1, 2, 4 or 12)','2']],
   guard:'v.face>0&&v.price>0&&v.rate>=0&&v.rate<=100&&v.years>0&&v.years<=100&&[1,2,4,12].indexOf(v.fq)>=0&&Math.round(v.years*v.fq)>=1',guardMsg:'Check face value and price above 0, coupon 0 to 100%, years 0 to 100 and coupons per year of 1, 2, 4 or 12.',
   calc:"var xn=Math.round(v.years*v.fq);var xc=v.face*v.rate/100/v.fq;var xlo=-0.99,xhi=5;for(var xi=0;xi<200;xi++){var xm=(xlo+xhi)/2;var xp=xc*(1-Math.pow(1+xm,-xn))/xm+v.face*Math.pow(1+xm,-xn);if(Math.abs(xm)<1e-12)xp=xc*xn+v.face;if(xp>v.price)xlo=xm;else xhi=xm;}var xy=(xlo+xhi)/2;v.xcur=v.face*v.rate/100/v.price*100;v.xytm=xy*v.fq*100;v.xeff=(Math.pow(1+xy,v.fq)-1)*100;v.xcoup=xc*xn;v.xgain=v.face-v.price;v.xtot=v.xcoup+v.xgain;",
   formula:'Current yield = annual coupon ÷ market price × 100. Yield to maturity (YTM) is the per-period rate y that makes the present value of all remaining coupons plus the face value equal to the market price: price = coupon × (1 − (1 + y)^−n) ÷ y + face × (1 + y)^−n, where n = years × coupons per year. The page solves it numerically. Nominal YTM = y × coupons per year. Effective annual yield = (1 + y)^coupons per year − 1.',
   rows:[['Current yield (%)','v.xcur'],['Yield to maturity, nominal annual (%)','v.xytm'],['Effective annual yield (%)','v.xeff'],['Total coupons until maturity','v.xcoup'],['Gain or loss from price to face value','v.xgain'],['Total return in money terms if held to maturity','v.xtot']],
   interpret:'A bond bought below face value has a YTM above its coupon rate, and one bought above face value has a YTM below it. YTM assumes you hold to maturity, the issuer pays every coupon on time, and you can reinvest coupons at the same rate. It ignores tax, brokerage and accrued interest, so treat it as a comparison figure.',
   faq:[['What is the difference between current yield and YTM?','Current yield only compares the coupon with today’s price. YTM also counts the gain or loss from buying at a price different from face value, spread over the years left.'],['Why is YTM higher than the coupon rate sometimes?','When you buy a bond below its face value, you earn the coupons and also receive more than you paid at maturity, so your yield exceeds the coupon rate.'],['Does this work for Indian bonds and G-Secs?','The maths is the same. Enter the face value, price, coupon and years left from your platform. Market conventions such as day count and accrued interest may make small differences.'],['Is YTM guaranteed?','No. It is a calculation, not a promise. If the issuer defaults or you sell early, your actual return can differ.']]},
  {slug:'bond-price-calculator',replace:true,name:'Bond Price Calculator (Price from Yield to Maturity)',desc:'Find the fair price of a bond from its face value, coupon rate, required yield, years to maturity and coupon frequency, and see whether it trades at a premium or discount.',domain:'finance',section:'invest',
   fields:[['face','Face value (₹ or $)','1000'],['rate','Annual coupon rate (%)','6'],['ytm','Required yield to maturity (% per year)','7'],['years','Years to maturity','5'],['fq','Coupons per year (1, 2, 4 or 12)','2']],
   guard:'v.face>0&&v.rate>=0&&v.rate<=100&&v.ytm>=0&&v.ytm<=100&&v.years>0&&v.years<=100&&[1,2,4,12].indexOf(v.fq)>=0&&Math.round(v.years*v.fq)>=1',guardMsg:'Check face value above 0, coupon and yield 0 to 100%, years 0 to 100 and coupons per year of 1, 2, 4 or 12.',
   calc:'var xn=Math.round(v.years*v.fq);var xc=v.face*v.rate/100/v.fq;var xy=v.ytm/100/v.fq;v.xprice=xy===0?xc*xn+v.face:xc*(1-Math.pow(1+xy,-xn))/xy+v.face*Math.pow(1+xy,-xn);v.xdiff=v.xprice-v.face;v.xpct=v.xdiff/v.face*100;v.xcur=v.face*v.rate/100/v.xprice*100;v.xcpn=xc;',
   formula:'Bond price = coupon × (1 − (1 + y)^−n) ÷ y + face × (1 + y)^−n, where coupon = face × coupon rate ÷ coupons per year, y = yield ÷ coupons per year and n = years × coupons per year. If yield is 0, price = all coupons + face value.',
   rows:[['Fair price of the bond','v.xprice'],['Premium (+) or discount (−) to face value','v.xdiff'],['Premium or discount (%)','v.xpct'],['Coupon paid each period','v.xcpn'],['Current yield at this price (%)','v.xcur']],
   interpret:'When the required yield is above the coupon rate, the price falls below face value (a discount). When it is below the coupon rate, the price is above face value (a premium). Bond prices fall when market yields rise, and longer bonds react more. The result is a model price: real quotes also include accrued interest and market spreads.',
   faq:[['Why does a bond price fall when yields rise?','New bonds pay more, so an older bond with a lower coupon must sell for less to give a buyer the same overall yield.'],['What is a premium bond?','A bond whose price is above face value, which happens when its coupon is higher than the yield investors now require.'],['Is the result the clean or the dirty price?','It is a price on a coupon date with no accrued interest. Quotes between coupon dates also add accrued interest.'],['Can I use this for zero-coupon bonds?','Yes. Set the coupon rate to 0 and the price is the discounted face value.']]},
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
