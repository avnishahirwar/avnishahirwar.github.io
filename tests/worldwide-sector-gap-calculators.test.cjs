'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');

const newTools = [
  ['stormwater-peak-flow-rational-method-calculator', 'Small-Catchment Stormwater Peak Flow Calculator', 'geometry-construction', 'TxDOT'],
  ['crop-irrigation-interval-scheduler', 'Crop Irrigation Interval Scheduler', 'agriculture-rural', 'FAO'],
  ['battery-storage-round-trip-efficiency-calculator', 'Battery Storage Round-Trip Efficiency Calculator', 'energy-sustainability', 'DOE'],
  ['airline-passenger-load-factor-calculator', 'Airline Passenger Load Factor Calculator', 'home-travel', 'IATA'],
  ['health-workforce-density-calculator', 'Health Workforce Density Calculator', 'health-family', 'WHO'],
  ['ects-credit-workload-estimator', 'ECTS Credit Workload Estimator', 'education-learning', 'European Commission'],
  ['claims-triangle-chain-ladder-reserve-calculator', 'Claims Triangle Chain-Ladder Reserve Estimator', 'insurance-protection', 'CAS'],
  ['retail-inventory-shrink-rate-calculator', 'Retail Inventory Shrink Rate Calculator', 'business-operations', 'National Retail Federation'],
  ['basel-leverage-ratio-calculator', 'Basel Leverage Ratio Calculator', 'savings-investments', 'Basel Framework']
];
const existingEnhancements = [
  ['weibull-distribution-calculator', 'Weibull Distribution Calculator', 'NIST'],
  ['absence-percentage-calculator', 'Absence Percentage Calculator', 'BLS']
];
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const route = slug => `/calculators/${slug}.html`;

function calculate(slug, values) {
  const html = read(route(slug).slice(1));
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
  assert.ok(scripts.length, `${slug} must include an inline calculator runtime`);
  const output = { textContent: '', hidden: true };
  let submit;
  const form = { addEventListener: (event, handler) => { if (event === 'submit') submit = handler; } };
  const document = {
    getElementById(id) {
      if (id === 'calc') return form;
      if (id === 'result') return output;
      return { value: Object.hasOwn(values, id) ? String(values[id]) : '' };
    },
    querySelectorAll() { return []; }
  };
  new vm.Script(scripts.at(-1), { filename: `${slug}-inline.js` }).runInNewContext({ document });
  assert.equal(typeof submit, 'function', `${slug} must register a submit handler`);
  submit({ preventDefault() {} });
  return output.textContent;
}

function valueFrom(output, label) {
  const line = output.split('\n').find(row => row.startsWith(label + ':'));
  assert.ok(line, `missing output line ${label}: ${output}`);
  const match = line.slice(label.length + 1).replace(/,/g, '').match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/i);
  assert.ok(match, `no numeric result in ${line}`);
  return Number(match[0]);
}

function closeTo(actual, expected, tolerance = 0.0001) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `expected ${actual} to be within ${tolerance} of ${expected}`);
}

test('nine new sector tools have one canonical route, citation, search entry, additions record, and directory category', () => {
  const index = JSON.parse(read('assets/calculator-search-index.json'));
  const additions = JSON.parse(read('assets/calculator-search-index-additions.json'));
  const directory = read('calculator/site-directory.html');
  const sitemap = read('sitemap.xml');
  const seen = new Set();
  for (const [slug, title, category, source] of newTools) {
    const url = route(slug);
    assert.equal(seen.has(url), false, `duplicate test route ${url}`);
    seen.add(url);
    const html = read(url.slice(1));
    assert.match(html, new RegExp(`<title>${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\| Friendly Calculator</title>`));
    assert.ok(html.includes(`rel="canonical" href="https://friendlycalculator.in${url}"`), `${url} needs a self-canonical link`);
    assert.match(html, /<h2>Formula and method<\/h2>/);
    assert.match(html, /<h2>Assumptions and limitations<\/h2>/);
    assert.match(html, /<h2>Sources<\/h2>/);
    assert.match(html, new RegExp(source.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
    assert.equal(index.filter(entry => entry.url === url).length, 1, `${url} must appear once in the search index`);
    assert.equal(additions.filter(entry => entry.url === url).length, 1, `${url} must appear once in durable additions`);
    const section = directory.match(new RegExp(`<section class="section calculator-category" id="${category}"[\\s\\S]*?<\\/section>`));
    assert.ok(section && section[0].includes(`href="${url}"`), `${url} missing from ${category}`);
    assert.equal([...sitemap.matchAll(new RegExp(`<loc>https://friendlycalculator\\.in${url.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}<\\/loc>`, 'g'))].length, 1, `${url} must appear once in sitemap.xml`);
    const runtime = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
    assert.doesNotThrow(() => new vm.Script(runtime, { filename: `${slug}.js` }));
  }
});

test('Weibull and absence candidates are upgraded in their existing routes rather than duplicated', () => {
  const index = JSON.parse(read('assets/calculator-search-index.json'));
  for (const [slug, title, source] of existingEnhancements) {
    const url = route(slug);
    const html = read(url.slice(1));
    assert.equal(index.filter(entry => entry.url === url).length, 1, `${url} must remain a single route`);
    assert.ok(html.includes(`data-fc-existing-calculator-enhancement="${slug}"`));
    assert.match(html, new RegExp(`<title>${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\| Friendly Calculator</title>`));
    assert.match(html, /<h2>Formula and method<\/h2>/);
    assert.match(html, new RegExp(source, 'i'));
  }
  assert.equal(index.filter(entry => /cvss/i.test(entry.url + ' ' + entry.name)).length, 0, 'unverified CVSS v4 must remain deferred');
  assert.equal(index.filter(entry => /weibull-reliability-life|workforce-absence-incidence-time-lost/.test(entry.url)).length, 0, 'do not add duplicate routes for existing calculators');
});

test('Rational Method, irrigation scheduling, storage efficiency and airline load factor calculate correctly', () => {
  closeTo(valueFrom(calculate('stormwater-peak-flow-rational-method-calculator', { coefficient: 0.65, intensity: 75, area: 12, units: 'si' }), 'Peak discharge'), 1.625);
  const irrigation = calculate('crop-irrigation-interval-scheduler', { seasonNeed: 718, eventDepth: 40, efficiency: 60, periodDays: 150 });
  closeTo(valueFrom(irrigation, 'Applications in period'), 18);
  closeTo(valueFrom(irrigation, 'Estimated interval'), 150 / 18);
  closeTo(valueFrom(irrigation, 'Gross depth per event'), 40 / 0.6);
  closeTo(valueFrom(calculate('battery-storage-round-trip-efficiency-calculator', { charged: 1000, discharged: 900, energyUnit: 'kWh' }), 'Round-trip efficiency'), 90);
  closeTo(valueFrom(calculate('airline-passenger-load-factor-calculator', { rpk: 200000000, ask: 260000000, scale: 1 }), 'Passenger load factor'), 200 / 260 * 100);
});

test('public-health density, ECTS workload, chain-ladder reserve, retail shrink and Basel ratio use stated formulas', () => {
  closeTo(valueFrom(calculate('health-workforce-density-calculator', { cadre: 'Nurses', workers: 240, population: 80000, scale: 1000 }), 'Workforce density'), 3);
  const ects = calculate('ects-credit-workload-estimator', { credits: 6 });
  closeTo(valueFrom(ects, 'Arithmetic midpoint estimate'), 165);
  assert.match(ects, /Typical workload range: 150–180 hours/);
  const claims = calculate('claims-triangle-chain-ladder-reserve-calculator', { triangle: '100,150,180\n120,180,\n130,,' });
  assert.match(claims, /Volume-weighted link ratios: 1\.5 → 1\.2/);
  closeTo(valueFrom(claims, 'Origin 3'), 130);
  closeTo(valueFrom(claims, 'Total indicated unpaid reserve'), 140);
  closeTo(valueFrom(calculate('retail-inventory-shrink-rate-calculator', { loss: 12000, sales: 600000, unit: 'USD' }), 'Inventory shrink rate'), 2);
  closeTo(valueFrom(calculate('basel-leverage-ratio-calculator', { tier1: 90, exposure: 3000, threshold: '' }), 'Leverage ratio'), 3);
});

test('the existing Weibull and absence routes now return reliable, separate measures', () => {
  const weibull = calculate('weibull-distribution-calculator', { beta: 2, eta: 1000, time: 500, percentile: 90, unit: 'hours' });
  closeTo(valueFrom(weibull, 'Survival probability R(t)'), Math.exp(-0.25) * 100);
  closeTo(valueFrom(weibull, 'Cumulative failure probability F(t)'), (1 - Math.exp(-0.25)) * 100);
  closeTo(valueFrom(weibull, 'Hazard at t'), 0.001);
  closeTo(valueFrom(weibull, 'Mean life'), 886.226925452758);
  closeTo(valueFrom(weibull, 'Failure-time percentile'), 1000 * Math.sqrt(-Math.log(0.1)));
  const absence = calculate('absence-percentage-calculator', { affected: 4, employees: 100, daysAbsent: 40, workdays: 200 });
  closeTo(valueFrom(absence, 'Absence incidence'), 4);
  closeTo(valueFrom(absence, 'Time-lost rate'), 0.2);
  assert.match(absence, /Possible workdays denominator: 20,000 worker-days/);
});

test('calculators reject values that violate their published assumptions', () => {
  assert.match(calculate('battery-storage-round-trip-efficiency-calculator', { charged: 900, discharged: 950, energyUnit: 'kWh' }), /exceeds charged energy/);
  assert.match(calculate('claims-triangle-chain-ladder-reserve-calculator', { triangle: '100,,180\n120,180\n130' }), /contiguous/);
  assert.match(calculate('weibull-distribution-calculator', { beta: 0, eta: 1000, time: 500, percentile: 90, unit: 'hours' }), /β > 0/);
  assert.match(calculate('absence-percentage-calculator', { affected: 101, employees: 100, daysAbsent: 40, workdays: 200 }), /within the eligible workforce/);
});
