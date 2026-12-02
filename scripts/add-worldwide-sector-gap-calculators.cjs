#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const ORIGIN = 'https://friendlycalculator.in';
const NEW_MARKER = 'data-fc-worldwide-sector-gap=';
const REPAIR_MARKER = 'data-fc-existing-calculator-enhancement=';

const newTools = [
  {
    slug: 'stormwater-peak-flow-rational-method-calculator',
    name: 'Small-Catchment Stormwater Peak Flow Calculator',
    category: 'GEOMETRY & CONSTRUCTION',
    keywords: 'small catchment stormwater peak flow rational method runoff discharge rainfall intensity runoff coefficient hectares acres',
    description: 'Estimate preliminary peak runoff for a small catchment with the Rational Method using SI or customary units.',
    formula: 'Rational Method: Q = C × i × A ÷ 360 in m³/s when i is mm/h and A is hectares; Q = 1.008 × C × i × A in ft³/s when i is in/h and A is acres. C is the dimensionless runoff coefficient.',
    example: 'With C = 0.65, i = 75 mm/h and A = 12 ha, Q = 0.65 × 75 × 12 ÷ 360 = 1.625 m³/s.',
    caveat: 'Use only for a small catchment where the Rational Method assumptions are appropriate. Select design rainfall intensity for the locally required return period and a duration consistent with the time of concentration. The coefficient is a design assumption, not a measured guarantee. This is not a detention, pipe-capacity, floodplain or regulatory design approval; obtain local engineering review.',
    refs: [
      ['TxDOT Hydraulics Manual: Rational Method', 'https://www.txdot.gov/manuals/des/hyd/chapter-4--hydrology/section-12--rational-method.html'],
      ['Oregon DOT Hydraulics Manual', 'https://www.oregon.gov/odot/hydraulics/docs_hydraulics_manual/hydraulics-07-f.pdf']
    ],
    form: `<label>Runoff coefficient C (0–1)<input id="coefficient" type="number" min="0" max="1" step="any" value="0.65" required></label><label>Rainfall intensity i<input id="intensity" type="number" min="0.000001" step="any" value="75" required></label><label>Catchment area A<input id="area" type="number" min="0.000001" step="any" value="12" required></label><label>Input units<select id="units"><option value="si">SI: mm/h and hectares</option><option value="us">Customary: in/h and acres</option></select></label>`,
    calculation: `const c=val('coefficient'),i=val('intensity'),a=val('area'),u=document.getElementById('units').value;if(c<0||c>1||i<=0||a<=0)throw Error('Use C from 0 to 1 and positive rainfall intensity and area.');if(u==='si'){const q=c*i*a/360;return [['Peak discharge',fmt(q)+' m³/s'],['Method','Q = C × i × A ÷ 360'],['Inputs','i = '+fmt(i)+' mm/h; A = '+fmt(a)+' ha']];}const q=1.008*c*i*a;return [['Peak discharge',fmt(q)+' ft³/s'],['Method','Q = 1.008 × C × i × A'],['Inputs','i = '+fmt(i)+' in/h; A = '+fmt(a)+' acres']];`
  },
  {
    slug: 'crop-irrigation-interval-scheduler',
    name: 'Crop Irrigation Interval Scheduler',
    category: 'AGRICULTURE & FARMING',
    keywords: 'crop irrigation interval scheduler irrigation applications net depth gross depth efficiency seasonal water requirement',
    description: 'Estimate irrigation application count and interval from seasonal net need, net event depth, field efficiency and the planning period.',
    formula: 'Gross depth per event = net depth per event ÷ application efficiency. Applications = ceiling(seasonal net need ÷ net depth per event). Estimated interval = period days ÷ applications. Gross seasonal depth = seasonal net need ÷ efficiency.',
    example: 'For 718 mm seasonal net need, 40 mm net per event, 60% efficiency and 150 days, schedule 18 applications about 8.33 days apart. Gross depth per event is about 66.67 mm.',
    caveat: 'This is a simple planning estimate. It does not model crop evapotranspiration, effective rainfall, soil-water storage, rooting depth, leaching, water rights, conveyance losses beyond the entered efficiency or weather forecasts. Choose net depths and periods with local agronomic guidance. A calculated interval is not an irrigation prescription.',
    refs: [
      ['FAO: Irrigation Scheduling', 'https://www.fao.org/4/t7202e/t7202e06.htm'],
      ['FAO: Irrigation Water Requirement', 'https://www.fao.org/aquastat/en/data-analysis/irrig-water-use/irrig-water-requirement/']
    ],
    form: `<label>Seasonal net water need (mm)<input id="seasonNeed" type="number" min="0" step="any" value="718" required></label><label>Net depth per event (mm)<input id="eventDepth" type="number" min="0.000001" step="any" value="40" required></label><label>Application efficiency (%)<input id="efficiency" type="number" min="0.000001" max="100" step="any" value="60" required></label><label>Planning period (days)<input id="periodDays" type="number" min="0.000001" step="any" value="150" required></label>`,
    calculation: `const need=val('seasonNeed'),depth=val('eventDepth'),eff=val('efficiency'),days=val('periodDays');if(need<0||depth<=0||eff<=0||eff>100||days<=0)throw Error('Seasonal need must be non-negative; event depth and period must be positive; efficiency must be above 0 and at most 100%.');const apps=Math.ceil(need/depth),grossEvent=depth/(eff/100),grossSeason=need/(eff/100);return [['Applications in period',String(apps)],['Estimated interval',apps?fmt(days/apps)+' days':'Not applicable when seasonal need is zero'],['Gross depth per event',fmt(grossEvent)+' mm'],['Gross seasonal depth',fmt(grossSeason)+' mm']];`
  },
  {
    slug: 'battery-storage-round-trip-efficiency-calculator',
    name: 'Battery Storage Round-Trip Efficiency Calculator',
    category: 'ENERGY & SUSTAINABILITY',
    keywords: 'battery storage round trip efficiency energy charged discharged energy storage system performance',
    description: 'Calculate measured battery storage round-trip efficiency from charged and discharged energy on a consistent measurement boundary.',
    formula: 'Round-trip efficiency (%) = discharged energy ÷ charged energy × 100. Energy difference = charged energy − discharged energy. Use the same units, measurement boundary and reporting interval.',
    example: 'A storage system charged with 1,000 kWh and delivering 900 kWh over the defined test boundary has 90% round-trip efficiency and a 100 kWh difference.',
    caveat: 'This is an energy ratio for the values entered, not a degradation forecast or a promise of future performance. Define AC or DC measurement boundary, auxiliary loads, state-of-charge conditions, test duration and system boundary consistently. If output exceeds input, review measurements and boundaries instead of reporting efficiency above 100%.',
    refs: [
      ['U.S. DOE: Battery Energy Storage System Evaluation Method', 'https://www.energy.gov/sites/default/files/2024-01/bess-evaluation-method.pdf'],
      ['NREL: Battery Storage Performance', 'https://docs.nlr.gov/docs/fy19osti/74426.pdf']
    ],
    form: `<label>Energy charged<input id="charged" type="number" min="0.000001" step="any" value="1000" required></label><label>Energy discharged<input id="discharged" type="number" min="0" step="any" value="900" required></label><label>Energy unit<select id="energyUnit"><option value="kWh">kWh</option><option value="MWh">MWh</option><option value="Wh">Wh</option></select></label>`,
    calculation: `const input=val('charged'),output=val('discharged'),unit=document.getElementById('energyUnit').value;if(input<=0||output<0)throw Error('Charged energy must be positive and discharged energy must be non-negative.');if(output>input)throw Error('Discharged energy exceeds charged energy; check the measurement boundary, period and units.');return [['Round-trip efficiency',fmt(output/input*100)+'%'],['Energy difference',fmt(input-output)+' '+unit],['Energy charged',fmt(input)+' '+unit],['Energy discharged',fmt(output)+' '+unit]];`
  },
  {
    slug: 'airline-passenger-load-factor-calculator',
    name: 'Airline Passenger Load Factor Calculator',
    category: 'TRAVEL & TRANSPORTATION',
    keywords: 'airline passenger load factor passenger kilometres RPK available seat kilometres ASK air transport utilization',
    description: 'Calculate airline passenger load factor from passenger-kilometres (RPK) and available seat-kilometres (ASK) for the same scope and period.',
    formula: 'Revenue passenger-kilometres (RPK) = sum of revenue passengers × distance flown by segment. Available seat-kilometres (ASK) = sum of available seats × distance flown by segment. Passenger load factor (%) = RPK ÷ ASK × 100.',
    example: 'An airline reporting 200 million RPK and 260 million ASK for the same period and network has a passenger load factor of 76.92%.',
    caveat: 'Use matching route scope, periods and distance units. RPK and ASK are aggregate traffic measures; the result is not a seat-occupancy count for one flight, a profitability measure or an emissions estimate. Verify the reporting definitions used by the airline or authority.',
    refs: [
      ['IATA: Understanding RPK and ASK', 'https://www.iata.org/en/publications/newsletters/iata-knowledge-hub/demystifying-key-air-traffic-metrics-understanding-rpks-and-asks/'],
      ['Eurostat: Air Transport Metadata', 'https://ec.europa.eu/eurostat/cache/metadata/en/avia_tp_esms.htm']
    ],
    form: `<label>Revenue passenger-kilometres (RPK)<input id="rpk" type="number" min="0" step="any" value="200000000" required></label><label>Available seat-kilometres (ASK)<input id="ask" type="number" min="0.000001" step="any" value="260000000" required></label><label>Unit scale<select id="scale"><option value="1">Units (e.g. passenger-km)</option><option value="1000000">Millions of units</option><option value="1000000000">Billions of units</option></select></label>`,
    calculation: `const r=val('rpk'),a=val('ask'),s=val('scale');if(r<0||a<=0)throw Error('RPK must be non-negative and ASK must be positive.');const ratio=r/a*100;return [['Passenger load factor',fmt(ratio)+'%'],['Revenue passenger-kilometres',fmt(r/s)],['Available seat-kilometres',fmt(a/s)],['Interpretation',ratio>100?'Above 100%: confirm scope and reporting definitions.':'RPK divided by ASK for the stated scope.']];`
  },
  {
    slug: 'health-workforce-density-calculator',
    name: 'Health Workforce Density Calculator',
    category: 'HEALTH & FAMILY',
    keywords: 'health workforce density health worker population ratio doctors nurses health personnel per 1000 per 10000 public health indicator',
    description: 'Normalize a selected health workforce cadre by population for transparent public-health and planning comparisons.',
    formula: 'Health workforce density = number of workers in the selected cadre ÷ population × chosen population scale. For example, 240 workers ÷ 80,000 people × 1,000 = 3 workers per 1,000 population.',
    example: 'If a district has 240 nurses for a population of 80,000, density is 3 nurses per 1,000 people, or 30 per 10,000.',
    caveat: 'The result depends on the chosen cadre, geographic boundary, reference date, population denominator and worker-count definition. Headcount is not the same as full-time equivalent, availability, distribution, productivity or quality of care. This is a descriptive health-system indicator, not clinical advice or a staffing standard.',
    refs: [
      ['WHO: Health Facility Analysis Guidance and Indicators', 'https://www.who.int/docs/default-source/documents/ddi/facilityanalysisguidance-indicators.pdf']
    ],
    form: `<label>Health worker cadre<input id="cadre" type="text" value="Nurses" maxlength="80" required></label><label>Number of workers<input id="workers" type="number" min="0" step="any" value="240" required></label><label>Population<input id="population" type="number" min="0.000001" step="any" value="80000" required></label><label>Report per<select id="scale"><option value="1000">1,000 people</option><option value="10000">10,000 people</option><option value="100000">100,000 people</option></select></label>`,
    calculation: `const cadre=document.getElementById('cadre').value.trim(),workers=val('workers'),population=val('population'),scale=val('scale');if(!cadre||workers<0||population<=0)throw Error('Enter a cadre, a non-negative worker count and a positive population.');return [['Workforce density',fmt(workers/population*scale)+' '+cadre+' per '+fmt(scale)+' people'],['Workers entered',fmt(workers)],['Population entered',fmt(population)]];`
  },
  {
    slug: 'ects-credit-workload-estimator',
    name: 'ECTS Credit Workload Estimator',
    category: 'EDUCATION & ACADEMIC TOOLS',
    keywords: 'ECTS credit workload estimator student hours European Credit Transfer Accumulation System study workload',
    description: 'Estimate the typical student workload range from ECTS credits using the European Commission’s 25–30 hour range.',
    formula: 'Typical workload range = ECTS credits × 25 to 30 hours. The arithmetic midpoint estimate is credits × 27.5 hours; the midpoint is not a separate official standard.',
    example: 'Six ECTS credits correspond to a typical estimated workload of 150–180 hours; the arithmetic midpoint is 165 hours.',
    caveat: 'ECTS workload represents all learning activities, not only classroom time. The range is typical guidance in the European Higher Education Area, not a universal conversion for non-ECTS systems, a promise of actual workload or a rule for awarding credits. Check the institution’s course information.',
    refs: [
      ['European Commission: ECTS Users’ Guide', 'https://education.ec.europa.eu/sites/default/files/document-library-docs/ects-users-guide_en.pdf'],
      ['European Commission: European Credit Transfer and Accumulation System', 'https://education.ec.europa.eu/education-levels/higher-education/inclusive-and-connected-higher-education/european-credit-transfer-and-accumulation-system']
    ],
    form: `<label>ECTS credits<input id="credits" type="number" min="0" step="any" value="6" required></label>`,
    calculation: `const c=val('credits');if(c<0)throw Error('ECTS credits must be non-negative.');return [['Typical workload range',fmt(c*25)+'–'+fmt(c*30)+' hours'],['Arithmetic midpoint estimate',fmt(c*27.5)+' hours'],['ECTS credits entered',fmt(c)]];`
  },
  {
    slug: 'claims-triangle-chain-ladder-reserve-calculator',
    name: 'Claims Triangle Chain-Ladder Reserve Estimator',
    category: 'INSURANCE & PROTECTION',
    keywords: 'claims triangle chain ladder reserve estimator cumulative claims development factors actuarial reserving insurance',
    description: 'Estimate unpaid claims under a volume-weighted chain-ladder method from a cumulative claims-development triangle.',
    formula: 'For each development age, volume-weighted link ratio = sum of next cumulative claims ÷ sum of prior cumulative claims for origins with both values. Project each origin’s latest cumulative amount through the remaining link ratios. Indicated reserve = projected ultimate claims − latest cumulative claims.',
    example: 'For rows 100,150,180; 120,180; and 130, the link ratios are 1.50 and 1.20. The latest origin projects to 234, an indicated reserve of 104; total indicated reserve across all three origins is 140.',
    caveat: 'Enter cumulative claims on a consistent paid or incurred basis, currency, valuation date and origin-period definition. The volume-weighted chain-ladder method assumes past development is informative about future development. It does not model tail factors, inflation, changes in claims handling, catastrophes, policy changes, discounting or uncertainty. This is an educational estimate, not an actuarial opinion, booked reserve or regulatory filing.',
    refs: [
      ['CAS: Claims Reserving Forum Paper', 'https://www.casact.org/sites/default/files/database/forum_08fforum_22sahasrabuddhe.pdf'],
      ['CAS: Reserving Overview', 'https://www.casact.org/sites/default/files/database/community_affiliates_sccac_1117_reserving.pdf']
    ],
    form: `<label>Cumulative claims triangle<textarea id="triangle" rows="6" spellcheck="false" required>100,150,180\n120,180,\n130,,</textarea></label><p class="muted">One origin period per line; cumulative values separated by commas. Leave only trailing immature development periods blank. Use at least two origin periods and two development ages.</p>`,
    calculation: String.raw`const text=document.getElementById('triangle').value.trim();if(!text)throw Error('Enter a cumulative claims triangle.');const rawRows=text.split(/\r?\n/).map(line=>line.split(',').map(x=>x.trim())).filter(row=>row.some(x=>x!==''));if(rawRows.length<2||rawRows.length>10)throw Error('Use 2–10 origin-period rows.');const parsed=rawRows.map((cells,index)=>{let last=-1;for(let j=0;j<cells.length;j++)if(cells[j]!=='')last=j;if(last<0)throw Error('Every row needs at least one cumulative value.');for(let j=0;j<=last;j++)if(cells[j]==='')throw Error('Each row must be contiguous; only trailing development periods may be blank.');const vals=cells.slice(0,last+1).map(x=>Number(x));if(vals.some(x=>!Number.isFinite(x)||x<0))throw Error('Cumulative claims must be finite non-negative numbers.');return {label:'Origin '+(index+1),values:vals};});const cols=Math.max(...parsed.map(r=>r.values.length));if(cols<2||cols>10)throw Error('Use 2–10 development ages.');const factors=[];for(let age=0;age<cols-1;age++){let prior=0,next=0,pairs=0;for(const row of parsed)if(row.values.length>age+1){prior+=row.values[age];next+=row.values[age+1];pairs++;}if(!pairs||prior<=0)throw Error('Cannot calculate a stable link ratio for development age '+(age+1)+'.');const f=next/prior;if(!Number.isFinite(f)||f<=0)throw Error('A development link ratio is not positive and finite.');factors.push(f);}let total=0;const outputs=parsed.map(row=>{const latestAge=row.values.length-1,latest=row.values[latestAge];let ultimate=latest;for(let age=latestAge;age<cols-1;age++)ultimate*=factors[age];const reserve=ultimate-latest;total+=reserve;return [row.label,'Latest '+fmt(latest)+'; ultimate '+fmt(ultimate)+'; indicated unpaid '+fmt(reserve)];});return [['Volume-weighted link ratios',factors.map(fmt).join(' → ')],...outputs,['Total indicated unpaid reserve',fmt(total)]];`
  },
  {
    slug: 'retail-inventory-shrink-rate-calculator',
    name: 'Retail Inventory Shrink Rate Calculator',
    category: 'BUSINESS, SALES & OPERATIONS',
    keywords: 'retail inventory shrink rate inventory loss sales shrinkage stock loss business operations',
    description: 'Estimate retail inventory shrink as loss divided by sales for the same accounting period.',
    formula: 'Inventory shrink rate (%) = inventory loss amount ÷ same-period sales amount × 100. Compare amounts measured in the same currency and reporting period.',
    example: 'A measured $12,000 inventory loss against $600,000 of same-period sales gives a 2% shrink rate.',
    caveat: 'Use the organization’s stated accounting definition of shrink and consistent sales and inventory-loss periods. Shrink can reflect several forms of inventory loss and should not automatically be described as theft. This ratio is not inventory turnover, gross margin or GMROI.',
    refs: [
      ['National Retail Federation: Reality of Retail Shrink', 'https://nrf.com/blog/reality-retail-shrink']
    ],
    form: `<label>Inventory loss amount<input id="loss" type="number" min="0" step="any" value="12000" required></label><label>Sales amount for the same period<input id="sales" type="number" min="0.000001" step="any" value="600000" required></label><label>Currency or accounting unit<input id="unit" type="text" value="same currency" maxlength="40" required></label>`,
    calculation: `const loss=val('loss'),sales=val('sales'),unit=document.getElementById('unit').value.trim();if(loss<0||sales<=0||!unit)throw Error('Enter non-negative loss, positive same-period sales and a unit label.');return [['Inventory shrink rate',fmt(loss/sales*100)+'%'],['Inventory loss entered',fmt(loss)+' '+unit],['Same-period sales entered',fmt(sales)+' '+unit]];`
  },
  {
    slug: 'basel-leverage-ratio-calculator',
    name: 'Basel Leverage Ratio Calculator',
    category: 'BANKING & FINANCIAL INSTITUTIONS',
    keywords: 'Basel leverage ratio Tier 1 capital total leverage exposure banking capital non-risk-based ratio',
    description: 'Compute a simplified Basel leverage ratio from Tier 1 capital and total leverage exposure, without making a compliance determination.',
    formula: 'Basel leverage ratio (%) = Tier 1 capital ÷ total leverage exposure × 100. Use a total leverage exposure amount calculated under the applicable Basel or local regulatory rules.',
    example: 'Tier 1 capital of 90 and total leverage exposure of 3,000 produce a simple ratio of 3%.',
    caveat: 'This calculator divides two user-entered totals. It does not determine eligible Tier 1 capital, construct total leverage exposure, apply transitional rules, buffers, reporting dates or jurisdictional modifications. A sample threshold is not built in because requirements vary. Do not treat the result as a regulatory filing or compliance conclusion.',
    refs: [
      ['Basel Framework: Leverage Ratio', 'https://www.bis.org/committees/bcbs/basel-framework/standard/lev'],
      ['OSFI: Leverage Requirements Guideline', 'https://www.osfi-bsif.gc.ca/en/guidance/guidance-library/leverage-requirements-guideline-2023']
    ],
    form: `<label>Tier 1 capital<input id="tier1" type="number" min="0" step="any" value="90" required></label><label>Total leverage exposure (already calculated under applicable rules)<input id="exposure" type="number" min="0.000001" step="any" value="3000" required></label><label>Optional local comparison threshold (%)<input id="threshold" type="number" min="0.000001" step="any" placeholder="Leave blank unless verified locally"></label>`,
    calculation: `const capital=val('tier1'),exposure=val('exposure'),raw=document.getElementById('threshold').value.trim();if(capital<0||exposure<=0)throw Error('Tier 1 capital must be non-negative and exposure must be positive.');const ratio=capital/exposure*100,rows=[['Leverage ratio',fmt(ratio)+'%'],['Tier 1 capital entered',fmt(capital)],['Total leverage exposure entered',fmt(exposure)]];if(raw!==''){const target=Number(raw);if(!Number.isFinite(target)||target<=0)throw Error('Optional threshold must be a positive percentage.');rows.push(['Comparison with entered threshold',ratio>=target?'At or above '+fmt(target)+'%':'Below '+fmt(target)+'% by '+fmt(target-ratio)+' percentage points']);}return rows;`
  }
];

const existingEnhancements = [
  {
    slug: 'weibull-distribution-calculator',
    name: 'Weibull Distribution Calculator',
    category: 'STATISTICS',
    keywords: 'Weibull distribution calculator survival reliability cumulative failure probability hazard mean life percentile life shape scale',
    description: 'Calculate Weibull survival probability, cumulative failure probability, hazard, mean life and percentile life from shape and scale parameters.',
    marker: REPAIR_MARKER,
    expectedOriginalText: 'The Weibull Distribution Calculator page lists 20 inputs',
    formula: 'For shape β > 0 and scale η > 0: survival R(t) = exp(−(t/η)^β); failure probability F(t) = 1 − R(t); hazard h(t) = (β/η)(t/η)^(β−1); mean life = ηΓ(1 + 1/β); pth failure-time percentile = η[−ln(1 − p)]^(1/β).',
    example: 'For β = 2, η = 1,000 hours and t = 500 hours, survival is about 77.88%, failure probability is 22.12%, and hazard is 0.001 per hour. Mean life is about 886.23 hours.',
    caveat: 'This is the two-parameter Weibull life model with a fixed shape and scale. It assumes observations can be represented by that distribution and does not account for competing failure modes, repairs, censoring choices, covariates or changing operating conditions. Use the same time unit for scale, time and hazard. It is not an uptime guarantee or safety approval.',
    refs: [
      ['NIST: Weibull Distribution', 'https://www.itl.nist.gov/div898/handbook/apr/section1/apr162.htm'],
      ['NIST: Weibull Reliability', 'https://www.itl.nist.gov/div898/handbook/apr/section3/apr312.htm'],
      ['NIST: Weibull Life Data', 'https://www.itl.nist.gov/div898/handbook/apr/section4/apr451.htm']
    ],
    form: `<label>Shape parameter β<input id="beta" type="number" min="0.000001" step="any" value="2" required></label><label>Scale parameter η<input id="eta" type="number" min="0.000001" step="any" value="1000" required></label><label>Time t<input id="time" type="number" min="0" step="any" value="500" required></label><label>Time unit<input id="unit" type="text" value="hours" maxlength="30" required></label><label>Failure-time percentile p (%)<input id="percentile" type="number" min="0.000001" max="99.999999" step="any" value="90" required></label>`,
    calculation: String.raw`const beta=val('beta'),eta=val('eta'),t=val('time'),p=val('percentile')/100,unit=document.getElementById('unit').value.trim();if(beta<=0||eta<=0||t<0||p<=0||p>=1||!unit)throw Error('Use β > 0, η > 0, time ≥ 0, percentile between 0 and 100, and a time unit.');const survival=Math.exp(-Math.pow(t/eta,beta)),failure=1-survival;let hazard;if(t===0&&beta<1)hazard='∞';else if(t===0&&beta>1)hazard=0;else if(t===0)hazard=1/eta;else hazard=(beta/eta)*Math.pow(t/eta,beta-1);const coeff=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];function gamma(z){z-=1;let x=coeff[0];for(let i=1;i<coeff.length;i++)x+=coeff[i]/(z+i);const q=z+7.5;return Math.sqrt(2*Math.PI)*Math.pow(q,z+0.5)*Math.exp(-q)*x;}const mean=eta*gamma(1+1/beta),percentileLife=eta*Math.pow(-Math.log(1-p),1/beta);if(!Number.isFinite(mean)||!Number.isFinite(percentileLife)||!Number.isFinite(survival))throw Error('Parameters produced an unbounded result; use a less extreme shape or scale.');return [['Survival probability R(t)',fmt(survival*100)+'%'],['Cumulative failure probability F(t)',fmt(failure*100)+'%'],['Hazard at t',typeof hazard==='number'?fmt(hazard)+' per '+unit:hazard+' per '+unit],['Mean life',fmt(mean)+' '+unit],['Failure-time percentile',fmt(percentileLife)+' '+unit+' at '+fmt(p*100)+'%']];`
  },
  {
    slug: 'absence-percentage-calculator',
    name: 'Absence Percentage Calculator',
    category: 'CAREER & SALARY PLANNING',
    keywords: 'workforce absence percentage absenteeism incidence rate affected employees time lost absence workdays labor force',
    description: 'Calculate workforce absence incidence and time-lost rates for the same defined population and reporting period.',
    marker: REPAIR_MARKER,
    expectedOriginalText: 'Absenteeism_Rate</code>) = <code>100 × Total_days_absent',
    formula: 'Absence incidence (%) = workers with at least one absence ÷ eligible workers × 100. Time-lost rate (%) = absence workdays ÷ total possible workdays × 100. For a simple equal-schedule estimate, possible workdays = employees × scheduled workdays per employee.',
    example: 'Four workers absent at least once among 100 eligible workers is 4% incidence. Forty absence workdays across 100 workers scheduled for 200 days each is a 0.2% time-lost rate.',
    caveat: 'Incidence and time lost are different measures and must not be substituted for one another. Define the eligible workforce, reasons included, reporting period, part-time treatment and scheduled-workday denominator consistently. The simple denominator assumes the same scheduled days per worker; use actual possible workdays for variable schedules. This is an operational statistic, not a medical conclusion or employment-law determination.',
    refs: [
      ['U.S. BLS: Absence from Work Statistics', 'https://www.bls.gov/cps/cpsaat46.htm'],
      ['U.S. BLS: Glossary', 'https://www.bls.gov/bls/glossary.htm'],
      ['ILO: Measurement of Working Time Lost', 'https://researchrepository.ilo.org/view/pdfCoverPage?instCode=41ILO_INST&filePid=13123950230002676&download=true']
    ],
    form: `<label>Workers with at least one absence<input id="affected" type="number" min="0" step="any" value="4" required></label><label>Eligible workers in the same period<input id="employees" type="number" min="0.000001" step="any" value="100" required></label><label>Total absence workdays in the period<input id="daysAbsent" type="number" min="0" step="any" value="40" required></label><label>Scheduled workdays per worker in the period<input id="workdays" type="number" min="0.000001" step="any" value="200" required></label>`,
    calculation: `const affected=val('affected'),employees=val('employees'),days=val('daysAbsent'),workdays=val('workdays');if(affected<0||employees<=0||days<0||workdays<=0||affected>employees||days>employees*workdays)throw Error('Use non-negative absence counts within the eligible workforce and possible workdays.');return [['Absence incidence',fmt(affected/employees*100)+'%'],['Time-lost rate',fmt(days/(employees*workdays)*100)+'%'],['Possible workdays denominator',fmt(employees*workdays)+' worker-days']];`
  }
];

const esc = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const routeOf = slug => `/calculators/${slug}.html`;
function page(tool, type) {
  const route = routeOf(tool.slug);
  const canonical = ORIGIN + route;
  const refs = tool.refs.map(([label, url]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a></li>`).join('');
  const marker = type === 'new' ? `${NEW_MARKER}"${tool.slug}"` : `${REPAIR_MARKER}"${tool.slug}"`;
  const applicationCategory = /education|ects/i.test(tool.category) ? 'EducationalApplication' : /health/i.test(tool.category) ? 'HealthApplication' : 'UtilitiesApplication';
  const jsonLd = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: tool.name, applicationCategory, operatingSystem: 'Any', isAccessibleForFree: true, url: canonical, description: tool.description }).replace(/</g, '\\u003c');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(tool.name)} | Friendly Calculator</title><meta name="description" content="${esc(tool.description)}"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${canonical}"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta property="og:type" content="website"><meta property="og:site_name" content="Friendly Calculator"><meta property="og:title" content="${esc(tool.name)} | Friendly Calculator"><meta property="og:description" content="${esc(tool.description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${ORIGIN}/og-friendly-calculator.png"><meta property="og:image:alt" content="Friendly Calculator — online calculators and practical tools"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(tool.name)} | Friendly Calculator"><meta name="twitter:description" content="${esc(tool.description)}"><meta name="twitter:image" content="${ORIGIN}/og-friendly-calculator.png"><meta name="twitter:image:alt" content="Friendly Calculator — online calculators and practical tools"><link rel="stylesheet" href="/assets/site-shell.css"><link rel="stylesheet" href="/assets/site-chrome.css?v=1"><style>body{margin:0;background:#f5f6f8;color:#172638;font:16px/1.65 system-ui,sans-serif}.wrap{width:min(900px,92%);margin:auto;padding:24px 0 48px}.panel,.content{background:#fff;border:1px solid #dfe5eb;border-radius:14px;padding:20px;margin:18px 0}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.grid label{display:grid;gap:6px}.grid input,.grid select,.grid textarea{font:inherit;padding:10px;border:1px solid #b8c5d0;border-radius:8px;min-width:0}.grid textarea{grid-column:1/-1}.grid button{grid-column:1/-1;padding:11px 16px;border:0;border-radius:8px;background:#174f82;color:white;font:inherit;cursor:pointer}.result{padding:14px;background:#eef5fa;border-radius:8px;white-space:pre-wrap;margin-top:14px}.muted{color:#5b6b7a}.content li{margin:.35rem 0}@media(max-width:620px){.grid{grid-template-columns:1fr}.panel,.content{padding:15px}}</style><script type="application/ld+json">${jsonLd}</script></head><body><main class="wrap" ${marker}><nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/calculator/site-directory.html">All calculators</a> / ${esc(tool.name)}</nav><header><p class="muted">FRIENDLY CALCULATOR · ${esc(tool.category)}</p><h1>${esc(tool.name)}</h1><p>${esc(tool.description)}</p></header><section class="panel"><h2>Enter your values</h2><form id="calc" class="grid">${tool.form}<button type="submit">Calculate</button></form><div id="result" class="result" aria-live="polite" hidden></div></section><section class="content"><h2>Formula and method</h2><p>${esc(tool.formula)}</p><h3>Worked example</h3><p>${esc(tool.example)}</p><h2>Assumptions and limitations</h2><p>${esc(tool.caveat)}</p><p>Enter only values you are authorized to use. The calculation runs in this browser. It does not replace qualified professional or local regulatory review where applicable.</p><h2>Sources</h2><ul>${refs}</ul><p><a href="/calculator/site-directory.html">Browse all calculators</a> · <a href="/calculator/methodology.html">Methodology</a> · <a href="/calculator/disclaimer.html">Disclaimer</a></p></section></main><script>(()=>{const form=document.getElementById('calc'),out=document.getElementById('result');const val=id=>{const e=document.getElementById(id),raw=e.value.trim(),n=Number(raw);if(raw===''||!Number.isFinite(n))throw Error('Enter valid numeric values.');return n};const fmt=n=>new Intl.NumberFormat(undefined,{maximumFractionDigits:4}).format(n);form.addEventListener('submit',e=>{e.preventDefault();try{const rows=(function(){${tool.calculation}})();out.textContent=rows.map(row=>row[0]+': '+row[1]).join('\\n');out.hidden=false;}catch(error){out.textContent=error.message||'Please check your values.';out.hidden=false;}});})();</script><script src="/assets/site-shell.js?v=20261201-dynamic-count-v1" defer></script></body></html>`;
}

function upsertNewTool(tool, index, additions) {
  const route = routeOf(tool.slug);
  const file = path.join(root, route.slice(1));
  const indexed = index.filter(item => item && item.url === route);
  const added = additions.filter(item => item && item.url === route);
  if (indexed.length > 1 || added.length > 1) throw new Error('Duplicate search entry detected for ' + route);
  const existingHtml = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const alreadyGenerated = existingHtml.includes(`${NEW_MARKER}"${tool.slug}"`);
  if (existingHtml && !alreadyGenerated) throw new Error('Refusing to overwrite an unrecognized existing route: ' + route);
  if ((indexed.length || added.length) && !alreadyGenerated && existingHtml) throw new Error('Route metadata exists for a non-generated page: ' + route);
  const entry = { name: tool.name, url: route, category: tool.category, keywords: tool.keywords, description: tool.description };
  if (indexed.length) {
    if (indexed[0].name !== tool.name) throw new Error('Refusing to replace a different indexed calculator: ' + route);
    Object.assign(indexed[0], entry);
  } else index.push(entry);
  if (added.length) {
    if (added[0].name !== tool.name) throw new Error('Refusing to replace a different additions entry: ' + route);
    Object.assign(added[0], entry);
  } else additions.push(entry);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, page(tool, 'new'));
}

function updateExistingCalculator(tool, index, additions) {
  const route = routeOf(tool.slug);
  const file = path.join(root, route.slice(1));
  if (!fs.existsSync(file)) throw new Error('Expected existing calculator route is missing: ' + route);
  const existingHtml = fs.readFileSync(file, 'utf8');
  const alreadyGenerated = existingHtml.includes(`${REPAIR_MARKER}"${tool.slug}"`);
  if (!alreadyGenerated && !existingHtml.includes(tool.expectedOriginalText)) {
    throw new Error('Existing page no longer matches the verified baseline; refusing to replace: ' + route);
  }
  const indexed = index.filter(item => item && item.url === route);
  const added = additions.filter(item => item && item.url === route);
  if (indexed.length !== 1 || added.length > 1) throw new Error('Expected one existing index entry and at most one additions record for ' + route);
  const entry = { name: tool.name, url: route, category: tool.category, keywords: tool.keywords, description: tool.description };
  Object.assign(indexed[0], entry);
  if (added.length) Object.assign(added[0], entry);
  fs.writeFileSync(file, page(tool, 'repair'));
}

function moveDirectoryRoute(route, categoryId) {
  const assignmentsPath = path.join(root, 'config/site-directory-category-assignments.json');
  const assignments = JSON.parse(fs.readFileSync(assignmentsPath, 'utf8'));
  const target = assignments.categories.find(category => category.id === categoryId);
  if (!target) throw new Error('Missing directory category: ' + categoryId);
  for (const category of assignments.categories) category.urls = category.urls.filter(url => url !== route);
  target.urls.push(route);
  fs.writeFileSync(assignmentsPath, JSON.stringify(assignments, null, 2) + '\n');
}

function main() {
  const indexPath = path.join(root, 'assets/calculator-search-index.json');
  const additionsPath = path.join(root, 'assets/calculator-search-index-additions.json');
  const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  const additions = JSON.parse(fs.readFileSync(additionsPath, 'utf8'));
  if (!Array.isArray(index) || !Array.isArray(additions)) throw new Error('Search index and additions must be JSON arrays.');
  for (const tool of newTools) upsertNewTool(tool, index, additions);
  for (const tool of existingEnhancements) updateExistingCalculator(tool, index, additions);
  moveDirectoryRoute(routeOf('absence-percentage-calculator'), 'career-salary');
  fs.writeFileSync(indexPath, JSON.stringify(index, null, 2) + '\n');
  fs.writeFileSync(additionsPath, JSON.stringify(additions, null, 2) + '\n');
  console.log(`Added or refreshed ${newTools.length} unique routes and upgraded ${existingEnhancements.length} existing routes in place; no duplicate routes created.`);
}

main();
