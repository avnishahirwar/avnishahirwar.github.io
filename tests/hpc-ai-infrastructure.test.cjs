'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tools = require('../assets/hpc-ai-calculators.js');
const root = path.resolve(__dirname, '..');

function value(rows, label) {
  const row = rows.find(item => item.label === label);
  assert.ok(row, `Missing result row: ${label}`);
  return row.value;
}

// TOP500 arithmetic uses matching PFLOP/s inputs and explicitly labels the ratio.
const top = tools.calculate('top500', { rmax: 1.1, rpeak: 1.5 });
assert.match(value(top, 'Rmax ÷ Rpeak'), /^73\.33/);
assert.equal(value(top, 'Rmax in TFLOP/s'), '1,100 TFLOP/s');
assert.match(value(tools.calculate('top500', { rmax: 2, rpeak: 1 }), 'Check'), /verify edition/);

// Strong/weak models remain distinct; 95% parallel, 16 workers gives 6.4x and 15.25x.
const scaling = tools.calculate('hpc-scaling', { baselineHours: 1, workers: 16, parallelPct: 95, mode: 'strong' });
assert.equal(value(scaling, 'Strong-scaling speedup (Amdahl idealized)'), '9.1429×');
assert.equal(value(scaling, 'Weak-scaling speedup (Gustafson model)'), '15.25×');
assert.match(value(scaling, 'Strong-scaling runtime estimate'), /^6\.5625 minutes$/);

// Failure-tolerant capacity includes growth and surviving-node utilization ceiling.
const capacity = tools.calculate('n-plus-one', { demand: 500, growthPct: 20, nodes: 4, failures: 1, utilizationPct: 75 });
assert.equal(value(capacity, 'Planning demand including growth'), '600 workload units');
assert.equal(value(capacity, 'Required capacity per node'), '266.6667 workload units');
assert.throws(() => tools.calculate('n-plus-one', { demand: 100, growthPct: 0, nodes: 2, failures: 2, utilizationPct: 75 }), /At least one node/);

// PUE maps IT energy to facility energy; cost and emissions are user-factor estimates.
const pue = tools.calculate('pue-energy', { itKw: 100, hours: 24, pue: 1.4, tariff: 0.15, emissionFactor: 0.4 });
assert.equal(value(pue, 'IT energy'), '2,400 kWh');
assert.equal(value(pue, 'Estimated facility energy'), '3,360 kWh');
assert.equal(value(pue, 'Estimated emissions'), '1,344 kg CO₂e');
assert.throws(() => tools.calculate('pue-energy', { itKw: 1, hours: 1, pue: 0.9, tariff: 0, emissionFactor: 0 }), /PUE cannot be below 1/);

// AI estimator uses effective sustained throughput and an explicit PUE factor.
const ai = tools.calculate('ai-training', { totalFlops: 2.4e21, sustainedTflops: 100, devices: 8, powerW: 700, pue: 1.5, tariff: 0.15 });
assert.match(value(ai, 'Estimated elapsed compute time'), /34\.7/);
assert.equal(value(ai, 'Facility electricity estimate using entered PUE'), '7,000 kWh');
assert.equal(value(ai, 'Estimated electricity cost'), '1,050 (input currency)');

// Network estimate starts from explicit payload efficiency, not a universal overhead constant.
const network = tools.calculate('network-payload', { sizeGb: 4, lineMbps: 1000, efficiencyPct: 80 });
assert.equal(value(network, 'Assumed payload rate'), '800 Mbps');
assert.equal(value(network, 'Approximate payload rate'), '100 MB/s (decimal)');
assert.equal(value(network, 'Estimated transfer duration'), '40 seconds');
assert.throws(() => tools.calculate('network-payload', { sizeGb: 1, lineMbps: 100, efficiencyPct: 0 }), /Payload efficiency/);

const additions = JSON.parse(fs.readFileSync(path.join(root, 'assets/calculator-search-index-additions.json'), 'utf8'));
const mergedIndex = JSON.parse(fs.readFileSync(path.join(root, 'assets/calculator-search-index.json'), 'utf8'));
const directory = fs.readFileSync(path.join(root, 'calculator/site-directory.html'), 'utf8');
const sitemap = fs.readFileSync(path.join(root, 'sitemap-en.xml'), 'utf8');
const slugs = [
  'top500-performance-ratio-calculator',
  'hpc-parallel-scaling-calculator',
  'n-plus-one-server-capacity-planner',
  'data-center-pue-energy-calculator',
  'ai-training-runtime-energy-estimator',
  'network-payload-transfer-estimator'
];
for (const slug of slugs) {
  const route = `/calculators/${slug}.html`;
  const page = fs.readFileSync(path.join(root, route), 'utf8');
  assert.ok(additions.some(item => item.url === route), `${route} missing from search additions`);
  assert.ok(mergedIndex.some(item => item.url === route), `${route} missing from merged search index`);
  assert.equal((directory.match(new RegExp('href="' + route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"', 'g')) || []).length, 1, `${route} should appear once in the general directory`);
  assert.ok(sitemap.includes('https://friendlycalculator.in' + route), `${route} missing from English sitemap`);
  assert.match(page, /rel="canonical"/);
  assert.match(page, /data-calc-kind=/);
  assert.match(page, /data-calc-result/);
  assert.match(page, /hpc-ai-calculators\.js/);
  assert.match(page, /References and source notes/);
  assert.doesNotMatch(page, /data-fc-enable-auto-ads|adsbygoogle/);
  assert.ok((page.match(/<li>/g) || []).length >= 2, `${route} should cite multiple sources`);
}
for (const hubPath of ['calculator/technology-calculators.html', 'hi/calculator/technology-calculators.html']) {
  const hub = fs.readFileSync(path.join(root, hubPath), 'utf8');
  for (const slug of slugs) assert.ok(hub.includes(`/calculators/${slug}.html`), `${hubPath} missing ${slug}`);
  assert.match(hub, /TOP500 official list/);
  assert.match(hub, /Green500 editions/);
  assert.match(hub, /197 technology calculators|197 technology calculator/i);
  assert.match(hub, /Internet &amp; Networking \(47\)/);
  assert.match(hub, /Computer &amp; Hardware \(92\)/);
  assert.match(hub, /Artificial Intelligence &amp; Machine Learning \(9\)/);
}

console.log('HPC / server / network / data-centre / AI infrastructure tests passed.');
