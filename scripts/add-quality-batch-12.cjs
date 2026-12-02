#!/usr/bin/env node
'use strict';
// Quality batch 12: adds calculators that do not already exist in the catalogue.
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
  {slug:'india-property-tax-annual-value-calculator',name:'Property Tax Calculator India (Annual Rental Value Method)',desc:'Estimate yearly municipal property tax in India from area, rate per square foot, building age, usage factor and the tax rate your city applies.',domain:'finance',section:'tax',
   fields:[['area','Built-up area (sq ft)','1200'],['rent','Base annual rental value rate (₹ per sq ft per year)','60'],['agef','Age depreciation (%)','10'],['usef','Usage factor (1 for self-occupied, 2 for rented or commercial; use your city rule)','1'],['tax','Property tax rate on annual value (%)','12'],['rebate','Rebate or early-payment discount (%)','5']],
   guard:'v.area>0&&v.rent>0&&v.agef>=0&&v.agef<=90&&v.usef>0&&v.usef<=5&&v.tax>0&&v.tax<=60&&v.rebate>=0&&v.rebate<=50',guardMsg:'Check area, rate, depreciation (0 to 90%), usage factor, tax rate (up to 60%) and rebate (up to 50%).',
   calc:'v.xav=v.area*v.rent*v.usef*(1-v.agef/100);v.xtax=v.xav*v.tax/100;v.xdis=v.xtax*v.rebate/100;v.xnet=v.xtax-v.xdis;v.xmon=v.xnet/12;',
   formula:'Annual value = built-up area × base rate per sq ft × usage factor × (1 − depreciation ÷ 100). Gross property tax = annual value × tax rate ÷ 100. Rebate = gross tax × rebate ÷ 100. Payable tax = gross tax − rebate. Every municipal body (nagar nigam, nagar palika, panchayat) sets its own base rates, factors and slabs, so enter the figures from your city notice.',
   rows:[['Annual value of the property','v.xav'],['Gross property tax per year','v.xtax'],['Rebate or discount','v.xdis'],['Property tax payable','v.xnet'],['Equivalent monthly cost','v.xmon']],
   interpret:'Use this to budget for the bill, not to replace it. Some cities charge on capital value, unit area value or a zone-based rate instead of annual rental value, and add cesses such as education, sewer or water. Your municipal demand notice or portal is the authority.',
   faq:[['Is property tax the same in every city in India?','No. Each municipal body sets its own method, rates and rebates, and states have their own municipal laws. Use the numbers from your own city.'],['What is annual rental value?','It is the rent a property could reasonably earn in a year. Many cities derive it from area and a per sq ft rate set by zone, then apply depreciation for age.'],['Can I get a discount for paying early?','Many municipal bodies give a rebate for paying before a deadline, and some add a penalty after it. Enter the rebate your city offers, or zero.'],['Does this cover water and sewer charges?','No. Those are often billed separately or as a cess. Add them yourself if your bill includes them.']]},
  {slug:'stamp-duty-registration-charges-india-calculator',name:'Stamp Duty and Registration Charges Calculator (India)',desc:'Estimate stamp duty, registration fee and total cost of registering a property in India, using the higher of the sale price or the circle rate value.',domain:'finance',section:'tax',
   fields:[['price','Agreement or sale price (₹)','4500000'],['circ','Circle rate or guidance value of the property (₹)','4000000'],['sd','Stamp duty rate (%)','5'],['reg','Registration fee rate (%)','1'],['other','Other charges such as cess, surcharge or flat fees (₹)','5000'],['conc','Concession for women buyers on stamp duty (%)','0']],
   guard:'v.price>0&&v.circ>=0&&v.sd>=0&&v.sd<=15&&v.reg>=0&&v.reg<=10&&v.other>=0&&v.conc>=0&&v.conc<=100',guardMsg:'Check the price, circle rate, stamp duty (up to 15%), registration (up to 10%) and concession (0 to 100%).',
   calc:'v.xbase=Math.max(v.price,v.circ);v.xsd0=v.xbase*v.sd/100;v.xsd=v.xsd0*(1-v.conc/100);v.xreg=v.xbase*v.reg/100;v.xtot=v.xsd+v.xreg+v.other;v.xpct=v.xtot/v.price*100;',
   formula:'Taxable value = the higher of the sale price and the circle rate value. Stamp duty = taxable value × duty rate, reduced by any concession you enter. Registration fee = taxable value × fee rate. Total = stamp duty + registration fee + other charges. Duty and fee rates, concessions and caps are set by each state and can change, so enter the current rates from your state registration department.',
   rows:[['Value on which duty is charged','v.xbase'],['Stamp duty after concession','v.xsd'],['Registration fee','v.xreg'],['Total registration cost','v.xtot'],['Total cost as a share of the price (%)','v.xpct']],
   interpret:'The result shows how much you should keep ready on top of the price. Some states fix registration fees at a flat amount or cap them, and rates differ for urban, rural, new and resale property. Confirm with the sub-registrar office or the official e-registration portal before you pay.',
   faq:[['Is stamp duty charged on the price or the circle rate?','In most states duty is charged on the higher of the two values, which is what this calculator does. Check your state rule.'],['Why do women buyers pay less in some states?','Several states give women buyers a lower stamp duty rate to encourage ownership. Enter the concession your state offers, or zero.'],['Is registration fee the same as stamp duty?','No. Stamp duty is a state tax on the document. The registration fee is a separate charge for recording it with the registrar.'],['Does this include GST?','No. GST on an under-construction property is separate and not part of stamp duty or registration.']]},
  {slug:'land-record-circle-rate-value-calculator',name:'Land Record Calculator (Land Value, Circle Rate and Mutation Cost)',desc:'Estimate the record value of a plot or farm land from its area and circle rate, and the cost of registration and mutation (dakhil-kharij) in India.',domain:'finance',section:'tax',
   fields:[['area','Land area (sq ft)','2000'],['rate','Circle rate or guidance value (₹ per sq ft)','1500'],['mkt','Market rate you expect to pay (₹ per sq ft)','1800'],['sd','Stamp duty and registration together (%)','6'],['mut','Mutation or record update fee (₹)','1000'],['misc','Other costs such as survey, copies and advocate fee (₹)','10000']],
   guard:'v.area>0&&v.rate>=0&&v.mkt>=0&&v.sd>=0&&v.sd<=20&&v.mut>=0&&v.misc>=0',guardMsg:'Check the area, rates, duty and fees (duty up to 20%).',
   calc:'v.xcirc=v.area*v.rate;v.xmkt=v.area*v.mkt;v.xbase=Math.max(v.xcirc,v.xmkt);v.xduty=v.xbase*v.sd/100;v.xtot=v.xmkt+v.xduty+v.mut+v.misc;v.xgap=v.xmkt-v.xcirc;',
   formula:'Record value = area × circle rate. Market value = area × market rate. Duty is charged on the higher of the two values: duty = higher value × (stamp duty + registration) ÷ 100. Total cost = market value + duty + mutation fee + other costs. Convert bigha, acre or hectare to sq ft first, because local units differ by state.',
   rows:[['Land value at circle rate','v.xcirc'],['Land value at market rate','v.xmkt'],['Stamp duty and registration','v.xduty'],['Mutation and other costs','v.mut+v.misc'],['Total cost to buy and record the land','v.xtot'],['Market value minus circle value','v.xgap']],
   interpret:'A large gap between market and circle value is common and is not an error. Duty follows the higher figure in most states. After registration, apply for mutation so the revenue record shows your name. Check ownership, khasra, khatauni or B1 records on your state land records portal before paying.',
   faq:[['What is mutation of land?','It is the update of the revenue record (jamabandi, khatauni, B1 or similar) to show the new owner after a sale, inheritance or gift. In some states it is called dakhil-kharij.'],['What is a circle rate?','It is the minimum value per unit area set by the state or district for registration. It is also called guidance value or ready reckoner rate.'],['Is the land record the same as ownership proof?','Revenue records show who pays tax and is in possession. Title is proved by the registered sale deed and the chain of earlier deeds, so get a legal check on high value purchases.'],['How do I convert bigha to square feet?','The bigha differs from state to state, so use your state or district conversion. This calculator needs the area in sq ft.']]},
  {slug:'rgpv-cgpa-to-percentage-calculator',name:'RGPV CGPA to Percentage Calculator',desc:'Convert RGPV CGPA to percentage with an editable formula, and find the CGPA you need for a target percentage, for Rajiv Gandhi Proudyogiki Vishwavidyalaya students.',domain:'math',section:'education',
   fields:[['cgpa','Your CGPA (out of 10)','7.8'],['off','Offset subtracted from CGPA in the formula','0.75'],['mul','Multiplier in the formula','10'],['target','Target percentage','75']],
   guard:'v.cgpa>0&&v.cgpa<=10&&v.off>=0&&v.off<=3&&v.mul>0&&v.mul<=20&&v.target>0&&v.target<=100',guardMsg:'Check the CGPA (up to 10), offset, multiplier and target percentage (up to 100).',
   calc:'v.xpct=Math.max(0,(v.cgpa-v.off)*v.mul);v.xneed=v.target/v.mul+v.off;v.xgap=v.xneed-v.cgpa;',
   formula:'Percentage = (CGPA − offset) × multiplier. The widely used RGPV conversion for the 10-point scale is (CGPA − 0.75) × 10, which is the default here. CGPA needed for a target = target ÷ multiplier + offset. The offset and multiplier are editable because the university can revise its ordinance and some programmes differ; confirm with your latest RGPV notification or marksheet note.',
   rows:[['Equivalent percentage (%)','v.xpct'],['CGPA needed for your target percentage','v.xneed'],['CGPA still to gain (negative means already above)','v.xgap']],
   interpret:'Employers and other universities may ask for percentage, but they usually accept the conversion printed on your marksheet or given by the university. If your marksheet states a different formula, change the offset and multiplier to match it.',
   faq:[['What is the RGPV formula for CGPA to percentage?','A commonly used formula for the 10-point scale is (CGPA − 0.75) × 10. Check your marksheet or the latest RGPV ordinance, as rules can change.'],['Is SGPA converted the same way?','The same formula is often applied to SGPA for a single semester, but the official percentage is usually based on the overall CGPA. Confirm with the university.'],['Why is there a 0.75 offset?','It reflects how grade points relate to the minimum passing marks in the grading scheme. The exact reason is set by the university, so this tool lets you edit it.'],['Can I use this for other universities?','Yes, if you enter their formula in the offset and multiplier, for example offset 0 and multiplier 9.5 for a 9.5 rule.']]},
  {slug:'pm-surya-ghar-solar-subsidy-calculator',name:'Solar Subsidy Calculator (PM Surya Ghar Rooftop Subsidy)',desc:'Estimate the central subsidy for a home rooftop solar system under PM Surya Ghar from system size, and the net cost you pay after subsidy and any state top-up.',domain:'finance',section:'tax',
   fields:[['kw','Rooftop system size (kW)','3'],['r12','Central subsidy per kW for the first 2 kW (₹)','30000'],['r3','Central subsidy for the third kW (₹)','18000'],['cap','Maximum central subsidy (₹)','78000'],['cost','Total installed system cost (₹)','180000'],['state','State top-up subsidy, if any (₹)','0']],
   guard:'v.kw>0&&v.kw<=10&&v.r12>=0&&v.r3>=0&&v.cap>=0&&v.cost>0&&v.state>=0',guardMsg:'Check the system size (up to 10 kW), subsidy amounts and installed cost.',
   calc:'v.xa=Math.min(v.kw,2)*v.r12;v.xb=Math.min(Math.max(v.kw-2,0),1)*v.r3;v.xc=Math.min(v.xa+v.xb,v.cap);v.xtot=v.xc+v.state;v.xnet=Math.max(0,v.cost-v.xtot);v.xshare=v.xtot/v.cost*100;',
   formula:'Central subsidy = (first 2 kW × rate per kW) + (third kW × its rate), limited to the cap. Systems above 3 kW get the same capped amount. Total subsidy = central subsidy + state top-up. Net cost = installed cost − total subsidy. Defaults are ₹30,000 per kW for the first 2 kW, ₹18,000 for the third kW and a ₹78,000 cap, as announced for the PM Surya Ghar scheme for homes; they are editable because rules can change.',
   rows:[['Central subsidy','v.xc'],['Total subsidy with state top-up','v.xtot'],['Net cost you pay','v.xnet'],['Subsidy as a share of cost (%)','v.xshare']],
   interpret:'Subsidy is paid after installation and inspection by an empanelled vendor, so you usually pay the full cost first and receive the subsidy in your bank account later. Apply through the official PM Surya Ghar national portal and use the scheme rates shown there, since terms and state top-ups change.',
   faq:[['How much subsidy is available under PM Surya Ghar?','For homes, the announced central subsidy is ₹30,000 per kW up to 2 kW and ₹18,000 for the third kW, with a cap of ₹78,000. Check the national portal for the current terms.'],['Do I get the subsidy upfront?','Usually not. The subsidy is credited to your bank account after installation, inspection and commissioning, so plan your cash flow accordingly.'],['Do states add their own subsidy?','Some states do. Enter any state top-up in the field above to see the combined effect.'],['Does a bigger system get more subsidy?','Not beyond the cap. Above 3 kW the central subsidy stays at the cap, though a larger system still saves more on your bill.']]},
  {slug:'rooftop-solar-system-size-calculator',name:'Rooftop Solar Calculator (System Size, Area, Generation and Payback)',desc:'Estimate the rooftop solar size you need from your monthly electricity units, the roof area it takes, yearly generation, bill savings and simple payback in years.',domain:'finance',section:'tax',
   fields:[['units','Monthly electricity use (units or kWh)','350'],['sun','Average daily generation per kW (units)','4'],['area','Roof area needed per kW (sq ft)','100'],['cost','Installed cost per kW (₹)','60000'],['tariff','Average electricity tariff (₹ per unit)','7'],['sub','Total subsidy you expect (₹)','78000']],
   guard:'v.units>0&&v.sun>0&&v.sun<=7&&v.area>0&&v.cost>0&&v.tariff>0&&v.sub>=0',guardMsg:'Check units, daily generation (up to 7), area, cost, tariff and subsidy.',
   calc:'v.xkw=v.units/(v.sun*30);v.xarea=v.xkw*v.area;v.xgen=v.xkw*v.sun*365;v.xcost=v.xkw*v.cost;v.xnet=Math.max(0,v.xcost-v.sub);v.xsave=v.xgen*v.tariff;v.xpay=v.xnet/v.xsave;',
   formula:'System size (kW) = monthly units ÷ (daily generation per kW × 30). Roof area = size × area per kW. Yearly generation = size × daily generation × 365. Installed cost = size × cost per kW. Net cost = installed cost − subsidy. Yearly saving = yearly generation × tariff. Simple payback (years) = net cost ÷ yearly saving. It ignores panel degradation, tariff changes, net-metering rules, loan interest and maintenance.',
   rows:[['Suggested system size (kW)','v.xkw'],['Roof area needed (sq ft)','v.xarea'],['Yearly generation (units)','v.xgen'],['Installed cost','v.xcost'],['Net cost after subsidy','v.xnet'],['Yearly bill saving','v.xsave'],['Simple payback (years)','v.xpay']],
   interpret:'Treat the size as a starting point. Shading, roof direction, tilt, local sunshine and your actual daily load change real output, and net-metering rules decide what you earn for exported power. Ask an empanelled installer for a site survey before you decide.',
   faq:[['How many units does 1 kW of rooftop solar generate?','Roughly 3.5 to 5 units per day in much of India, depending on location, season and system quality. Enter the figure your installer expects.'],['How much roof area is needed for 1 kW?','Commonly about 80 to 120 sq ft of shadow-free area, depending on panel type and layout.'],['Should I size the system for my full bill?','Not always. Many households size to cover most of their use. Check net-metering and sanction-load limits with your electricity distribution company.'],['Does the payback include subsidy?','Yes, if you enter the subsidy amount. Use the subsidy calculator to estimate it, or enter zero for the unsubsidised payback.']]},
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
