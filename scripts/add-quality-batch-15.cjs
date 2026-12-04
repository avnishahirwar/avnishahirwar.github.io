#!/usr/bin/env node
'use strict';
// Quality batch 15 (rebuilds eight thin pages that have search demand): adds calculators that do not already exist in the catalogue.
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
  {slug:'kcc-interest-calculator',replace:true,name:'KCC Interest Calculator (Kisan Credit Card Interest and Subvention)',desc:'Estimate Kisan Credit Card interest for a chosen period, and see the effect of an interest subvention and a prompt repayment incentive on the effective rate.',domain:'finance',section:'loan',
   fields:[['p','Amount used or outstanding (₹)','300000'],['r','Interest rate charged by the bank (% per year)','9'],['sub','Interest subvention (% per year)','2'],['inc','Prompt repayment incentive (% per year)','3'],['m','Months the amount is outstanding','12']],
   guard:'v.p>0&&v.r>=0&&v.r<=100&&v.sub>=0&&v.inc>=0&&v.m>0&&v.m<=60',guardMsg:'Check the amount, the rates and the months.',
   calc:'v.xgross=v.p*v.r/100*v.m/12;v.xeff=Math.max(0,v.r-v.sub-v.inc);v.xnet=v.p*v.xeff/100*v.m/12;v.xsave=v.xgross-v.xnet;v.xmon=v.xnet/v.m;',
   formula:'Interest at the bank rate = amount × rate ÷ 100 × months ÷ 12. Effective rate = bank rate − subvention − prompt repayment incentive, never below 0. Interest at the effective rate = amount × effective rate ÷ 100 × months ÷ 12. Benefit = interest at the bank rate − interest at the effective rate.',
   rows:[['Interest at the bank rate','v.xgross'],['Effective rate after benefits (% per year)','v.xeff'],['Interest at the effective rate','v.xnet'],['Benefit from subvention and incentive','v.xsave'],['Average interest cost per month','v.xmon']],
   interpret:'This is a simple-interest estimate on one fixed amount. Banks work on the actual daily balance and may compound at set intervals, and the scheme terms, the subvention and the eligible limit change from time to time, so the default rates here are only examples. Check the current scheme rules with your bank or the official agriculture and finance ministry notices before relying on the figures.',
   faq:[['What is interest subvention?','It is a government support that reduces the interest a farmer pays on a short-term crop loan, usually up to a limit and for a stated repayment period.'],['What is the prompt repayment incentive?','It is an extra reduction in the effective rate for borrowers who repay on or before the due date.'],['Does the bank use simple or compound interest?','Banks compute interest on the daily outstanding balance and may add it at intervals. Your passbook or statement shows the exact method.'],['Are these rates fixed?','No. Scheme rates and limits are revised from time to time. Use the current figures from your bank.']]},
  {slug:'solution-dilution-calculator',replace:true,name:'Solution Dilution Calculator (C1V1 = C2V2)',desc:'Find how much stock solution and how much diluent you need to make a chosen volume at a lower concentration, using C1V1 = C2V2.',domain:'science',section:'chem',
   fields:[['c1','Stock concentration (any unit)','10'],['c2','Target concentration (same unit)','1'],['v2','Final volume needed (any volume unit)','500']],
   guard:'v.c1>0&&v.c2>0&&v.c2<=v.c1&&v.v2>0',guardMsg:'The target concentration must be above 0 and not higher than the stock concentration.',
   calc:'v.xv1=v.c2*v.v2/v.c1;v.xdil=v.v2-v.xv1;v.xfac=v.c1/v.c2;v.xpct=v.xv1/v.v2*100;',
   formula:'C1 × V1 = C2 × V2, so V1 = C2 × V2 ÷ C1. Diluent volume = V2 − V1. Dilution factor = C1 ÷ C2. Here C1 is the stock concentration, V1 the stock volume to take, C2 the target concentration and V2 the final volume.',
   rows:[['Volume of stock solution to take (V1)','v.xv1'],['Volume of diluent to add','v.xdil'],['Dilution factor (stock ÷ target)','v.xfac'],['Stock as % of the final volume','v.xpct']],
   interpret:'Measure the stock volume, then add diluent until the total reaches the final volume. Do not simply add the diluent volume to the stock, because some liquids change volume slightly when mixed. For strong acids, always add the acid to water slowly and follow your laboratory safety rules. This assumes the amounts are additive, which is a good approximation for dilute solutions.',
   faq:[['What does C1V1 = C2V2 mean?','The amount of dissolved substance stays the same when you add solvent, so concentration times volume is equal before and after dilution.'],['Do I need to use particular units?','Use the same concentration unit for C1 and C2, and any volume unit for V2. The results use that volume unit.'],['Can I dilute to a higher concentration?','No. Dilution only lowers concentration. To go higher you need to concentrate the solution or use a stronger stock.'],['What is a 1 in 10 dilution?','One part stock in a total of ten parts, which is a dilution factor of 10.']]},
  {slug:'mixing-ratio-calculator',replace:true,name:'Mixing Ratio Calculator (Parts A to B for Any Total Volume)',desc:'Split a total volume into two components for any mixing ratio such as 1:4, 2:1 or 50:1, for fuel mixes, paint, concentrates, concrete and cleaning solutions.',domain:'math',section:'ratio',
   fields:[['a','Parts of component A','1'],['b','Parts of component B','4'],['total','Total amount needed','1000']],
   guard:'v.a>0&&v.b>=0&&v.total>0',guardMsg:'Enter parts of A above 0, parts of B of 0 or more and a total above 0.',
   calc:'v.xs=v.a+v.b;v.xamt=v.total*v.a/v.xs;v.xbmt=v.total*v.b/v.xs;v.xpa=v.a/v.xs*100;v.xpb=v.b/v.xs*100;v.xperone=v.b/v.a;',
   formula:'Total parts = A + B. Amount of A = total × A ÷ (A + B). Amount of B = total × B ÷ (A + B). Share of A (%) = A ÷ (A + B) × 100. Amount of B per 1 of A = B ÷ A.',
   rows:[['Amount of component A','v.xamt'],['Amount of component B','v.xbmt'],['Share of component A (%)','v.xpa'],['Share of component B (%)','v.xpb'],['Amount of B for each 1 of A','v.xperone']],
   interpret:'A ratio of 1:4 means one part of A for every four parts of B, which is five parts in total, so A is 20 percent of the mix. Always read the product label to see which component is written first, because 1:4 and 4:1 are very different. For fuel and chemicals, follow the manufacturer instructions and measure with a proper container.',
   faq:[['How do I mix at 50:1?','Enter 50 parts for the larger component and 1 for the smaller one. Each litre of mixture then needs about 20 millilitres of the smaller component.'],['Is the ratio by weight or by volume?','It follows the label. This calculator splits whatever unit you use for the total, so use weight or volume as the product states.'],['Can I use decimals?','Yes. Parts such as 0.5 or 2.5 are fine.'],['What if the label gives a percentage?','Enter the percentage as the parts of A and the rest as parts of B, for example 5 and 95.']]},
  {slug:'mileage-reimbursement-calculator',replace:true,name:'Mileage Reimbursement Calculator (Distance × Rate + Extras)',desc:'Work out a travel reimbursement from the distance driven, the rate per mile or kilometre set by your employer or tax authority, and extra costs such as tolls and parking.',domain:'finance',section:'travel',
   fields:[['d','Distance driven for work (miles or km)','250'],['rate','Reimbursement rate per mile or km','0.7'],['extra','Tolls, parking and other approved costs','15'],['trips','Number of equal trips (use 1 if you entered the total)','1']],
   guard:'v.d>=0&&v.rate>=0&&v.extra>=0&&v.trips>=1&&v.trips<=1000',guardMsg:'Enter distance, rate and costs of 0 or more, and trips of at least 1.',
   calc:'v.xbase=v.d*v.trips*v.rate;v.xtot=v.xbase+v.extra;v.xper=v.xtot/v.trips;v.xdist=v.d*v.trips;',
   formula:'Mileage amount = distance per trip × number of trips × rate per unit of distance. Total reimbursement = mileage amount + extra approved costs. Average per trip = total ÷ trips.',
   rows:[['Total distance claimed','v.xdist'],['Mileage amount','v.xbase'],['Total reimbursement including extras','v.xtot'],['Average per trip','v.xper']],
   interpret:'Use the rate your employer or tax authority publishes for the year and the same unit, miles or kilometres, as your distance. The example rate is only a placeholder, so replace it with the current official figure. Keep a log of dates, start and end points and the business reason, because most employers and tax offices ask for it. Commuting between home and a regular workplace is often not claimable.',
   faq:[['Which rate should I use?','Use your employer policy rate or the official rate for your country and year, such as the one published by your tax authority.'],['Do I claim miles or kilometres?','Use the unit your policy uses and enter the rate in that same unit.'],['Can I claim tolls and parking too?','Often yes, if the policy allows, and usually with receipts. Enter them in the extras box.'],['Is a mileage claim taxable?','Rules vary. Amounts within an official rate are often not taxed, but check with your employer or tax office.']]},
  {slug:'meter-converter',replace:true,name:'Meter Converter (m to km, cm, mm, feet, inches, yards and miles)',desc:'Convert metres into kilometres, centimetres, millimetres, feet, inches, yards and miles in one step, with the conversion factors shown.',domain:'math',section:'units',
   fields:[['m','Length in metres','1500']],
   guard:'v.m>=0&&v.m<=1e12',guardMsg:'Enter a length of 0 or more.',
   calc:'v.xkm=v.m/1000;v.xcm=v.m*100;v.xmm=v.m*1000;v.xft=v.m/0.3048;v.xin=v.m/0.0254;v.xyd=v.m/0.9144;v.xmi=v.m/1609.344;',
   formula:'1 km = 1,000 m, 1 m = 100 cm = 1,000 mm. By international agreement 1 foot = 0.3048 m, 1 inch = 0.0254 m, 1 yard = 0.9144 m and 1 mile = 1,609.344 m. Each result is the number of metres divided or multiplied by the matching factor.',
   rows:[['Kilometres','v.xkm'],['Centimetres','v.xcm'],['Millimetres','v.xmm'],['Feet','v.xft'],['Inches','v.xin'],['Yards','v.xyd'],['Miles','v.xmi']],
   interpret:'The metric conversions are exact. The feet, inches, yards and miles are exact too, because these units are defined from the metre, but the displayed values are rounded. In India, civil works and land documents may use feet and inches, while road distances use kilometres.',
   faq:[['How many feet are in a metre?','One metre is about 3.2808 feet, because one foot is exactly 0.3048 metres.'],['How many metres are in a kilometre?','There are 1,000 metres in a kilometre.'],['How many inches are in a metre?','One metre is about 39.37 inches.'],['Is a yard longer than a metre?','No. A metre is about 1.0936 yards, so the metre is slightly longer.']]},
  {slug:'mileage-calculator',replace:true,name:'Mileage Calculator (km per Litre, Litres per 100 km, MPG and Cost per km)',desc:'Calculate your vehicle mileage from distance and fuel used, in km per litre, litres per 100 km and miles per gallon, plus the fuel cost per kilometre.',domain:'finance',section:'fuel',
   fields:[['d','Distance travelled (km)','450'],['f','Fuel used (litres)','30'],['price','Fuel price per litre','100']],
   guard:'v.d>0&&v.f>0&&v.price>=0',guardMsg:'Enter distance and fuel above 0.',
   calc:'v.xkml=v.d/v.f;v.xl100=v.f/v.d*100;v.xmpg=v.xkml*2.352145833;v.xcost=v.f*v.price;v.xcpk=v.xcost/v.d;',
   formula:'Mileage (km per litre) = distance ÷ fuel used. Fuel use (litres per 100 km) = fuel ÷ distance × 100. Miles per US gallon = km per litre × 2.35215. Fuel cost = litres × price per litre. Cost per km = fuel cost ÷ distance.',
   rows:[['Mileage (km per litre)','v.xkml'],['Fuel use (litres per 100 km)','v.xl100'],['Mileage in miles per US gallon','v.xmpg'],['Total fuel cost','v.xcost'],['Fuel cost per km','v.xcpk']],
   interpret:'For the most reliable figure, fill the tank to the same level before and after the trip, use the fuel quantity from the pump and the distance from the odometer, and repeat over a few fills. City driving, air conditioning, tyre pressure, load and driving style all change mileage. Compare your own result over time rather than only against a brochure figure.',
   faq:[['How do I measure mileage correctly?','Fill the tank fully, reset the trip meter, drive normally, then refill and divide the distance by the litres added.'],['Why is my mileage lower than the claimed figure?','Brochure figures come from standard test conditions. Traffic, speed, air conditioning and load usually lower real mileage.'],['How do I convert km per litre to MPG?','Multiply km per litre by 2.35215 for US gallons. UK gallons use a different factor.'],['What is a good mileage?','It depends on the vehicle type and fuel. Compare with similar vehicles and your own past results.']]},
  {slug:'balance-transfer-savings-calculator',replace:true,name:'Balance Transfer Savings Calculator (Interest Saved After Fees)',desc:'Compare the interest on your current card or loan with a lower-rate balance transfer offer, subtract the transfer fee and see your net saving.',domain:'finance',section:'credit',
   fields:[['bal','Balance to transfer','100000'],['cur','Current interest rate (% per year)','36'],['promo','Offer interest rate (% per year)','0'],['fee','Transfer fee (% of balance)','2'],['m','Months the offer rate applies','6']],
   guard:'v.bal>0&&v.cur>=0&&v.cur<=200&&v.promo>=0&&v.promo<=200&&v.fee>=0&&v.fee<=20&&v.m>0&&v.m<=120',guardMsg:'Check the balance, the rates, the fee and the months.',
   calc:'v.xcurint=v.bal*v.cur/100*v.m/12;v.xpromint=v.bal*v.promo/100*v.m/12;v.xfee=v.bal*v.fee/100;v.xnet=v.xcurint-v.xpromint-v.xfee;v.xbe=v.cur>v.promo?v.xfee/(v.bal*(v.cur-v.promo)/100/12):0;',
   formula:'Interest at the current rate = balance × current rate ÷ 100 × months ÷ 12. Interest at the offer rate uses the offer rate in the same way. Transfer fee = balance × fee ÷ 100. Net saving = current interest − offer interest − fee. Break-even months = fee ÷ monthly interest difference.',
   rows:[['Interest if you stay at the current rate','v.xcurint'],['Interest at the offer rate','v.xpromint'],['Transfer fee','v.xfee'],['Net saving from the transfer','v.xnet'],['Months needed to recover the fee','v.xbe']],
   interpret:'This assumes the balance stays the same for the offer period and uses simple interest, which keeps the comparison easy to follow. If you pay the balance down, both interest amounts fall. After the offer period ends, the rate usually rises, so plan to clear the balance before then. A positive net saving means the transfer is worth considering, but check the full terms, including any GST on the fee and a processing charge.',
   faq:[['When is a balance transfer worth it?','When the interest you save over the offer period is larger than the transfer fee and other charges.'],['What happens after the offer period?','The remaining balance is charged at the standard rate, which can be high, so try to repay before the offer ends.'],['Does a transfer affect my credit score?','A new account or a higher utilization can change your score. Read the terms and check how the lender reports it.'],['Is the fee charged again each month?','Usually it is a one-time fee on the transferred amount. Confirm in the offer terms.']]},
  {slug:'stock-average-calculator',replace:true,name:'Stock Average Calculator (Average Buy Price After Multiple Purchases)',desc:'Work out your average buy price, total quantity and total investment after buying the same stock in up to three lots at different prices.',domain:'finance',section:'invest',
   fields:[['q1','Quantity bought in lot 1','100'],['p1','Price per share in lot 1','250'],['q2','Quantity bought in lot 2','50'],['p2','Price per share in lot 2','200'],['q3','Quantity bought in lot 3 (0 if none)','0'],['p3','Price per share in lot 3 (0 if none)','0']],
   guard:'v.q1+v.q2+v.q3>0&&v.p1>=0&&v.p2>=0&&v.p3>=0',guardMsg:'Enter at least one lot with a quantity above 0.',
   calc:'v.xq=v.q1+v.q2+v.q3;v.xinv=v.q1*v.p1+v.q2*v.p2+v.q3*v.p3;v.xavg=v.xinv/v.xq;v.xlast=v.q3>0?v.p3:(v.q2>0?v.p2:v.p1);v.xdiff=v.xlast-v.xavg;',
   formula:'Total quantity = sum of the quantities in all lots. Total investment = sum of quantity × price for each lot. Average buy price = total investment ÷ total quantity. Gap from the latest price = latest lot price − average price.',
   rows:[['Average buy price per share','v.xavg'],['Total quantity held','v.xq'],['Total amount invested','v.xinv'],['Latest lot price minus average price','v.xdiff']],
   interpret:'Averaging down means buying more after the price falls, which lowers your average cost, so the share needs a smaller rise to reach your break-even. It does not reduce the risk that the price keeps falling, and it increases the money you have in one stock. Brokerage, taxes and other charges are not included here, so add them to your investment for the exact figure. This is a calculation, not investment advice.',
   faq:[['What is averaging down?','Buying more of a stock at a lower price so that your average cost falls.'],['Do charges change the average?','Yes. Add brokerage and other charges to the total investment to get your true average cost.'],['What is the break-even price?','It is at least your average price. After charges and taxes it is a little higher.'],['Is averaging always a good idea?','No. If the reason for the fall is a weak business, buying more can increase your loss.']]},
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
