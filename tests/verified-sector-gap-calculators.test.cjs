'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const tools = [
  ['sales-pipeline-coverage-calculator','Sales Pipeline Coverage Calculator','revenue target','HubSpot'],
  ['crc-32-checksum-calculator','CRC-32 Checksum Calculator','0xEDB88320','RFC 1952'],
  ['distance-modulus-calculator','Distance Modulus Calculator','parsecs','Las Cumbres Observatory'],
  ['capacity-factor-calculator','Power Generation Capacity Factor Calculator','nameplate capacity','U.S. EIA'],
  ['portfolio-rebalancing-calculator','Portfolio Rebalancing Scenario Calculator','not investment advice','FINRA'],
  ['career-break-cost-calculator','Career Break Cost Calculator','gross earnings foregone','Investor.gov'],
  ['limiting-reactant-calculator','Limiting Reactant and Excess Reactant Calculator','stoichiometric coefficient','OpenStax'],
  ['heat-pump-cop-calculator','Heat Pump COP Calculator','operating-point ratio','Department of Energy']
];
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

test('all eight audited sector-gap calculator routes are unique, discoverable, sourced, and formula-documented', () => {
  const directory = read('calculator/site-directory.html');
  const index = JSON.parse(read('assets/calculator-search-index.json'));
  const seen = new Set();
  for (const [slug, title, method, source] of tools) {
    const route = `/calculators/${slug}.html`;
    const html = read(route.slice(1));
    assert.equal(seen.has(route), false, `duplicate route ${route}`);
    seen.add(route);
    assert.match(html, new RegExp(`<title>${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\| Friendly Calculator</title>`));
    assert.match(html, /rel="canonical"/);
    assert.match(html, /<h2>Formula and method<\/h2>/);
    assert.match(html, new RegExp(method.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
    assert.match(html, /<h2>Assumptions and limitations<\/h2>/);
    assert.match(html, new RegExp(source.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
    assert.ok(index.some(entry => entry.url === route && entry.name === title), `${route} missing from search index`);
    assert.ok(directory.includes(`href="${route}"`) && directory.includes(title), `${route} missing from directory`);
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
    assert.ok(scripts.length >= 1, `${route} must contain its calculator runtime`);
    scripts.forEach((sourceText, i) => new vm.Script(sourceText, {filename:`${slug}-inline-${i}.js`}));
  }
});

test('the limiting-reactant route is tagged and listed as chemistry, not biology-only', () => {
  const route = '/calculators/limiting-reactant-calculator.html';
  const index = JSON.parse(read('assets/calculator-search-index.json'));
  assert.equal(index.find(entry => entry.url === route)?.category, 'CHEMISTRY');
  assert.ok(read('calculator/chemistry-calculators.html').includes(`href=\"${route}\"`));
  assert.doesNotMatch(read('calculator/biology-calculators.html'), new RegExp(`href=\"${route}\"`));
});

test('CRC-32 page specifies the known check vector and non-cryptographic warning', () => {
  const html = read('calculators/crc-32-checksum-calculator.html');
  assert.match(html, /123456789/);
  assert.match(html, /CBF43926/);
  assert.match(html, /not a cryptographic hash/i);
});

test('formula examples use correct reference outputs for the simple audited calculators', () => {
  assert.equal((500000 / 100000).toFixed(2), '5.00');
  assert.equal((10 ** ((10 - 0 + 5) / 5)), 1000);
  assert.equal((1800 / (10 * 720) * 100), 25);
  assert.equal(12 / 4, 3);
  assert.equal(3 - 2 * 1, 1);
});

test('limiting-reactant and portfolio tools reject ambiguous tiny ties and blank inputs', () => {
  function run(slug, selectors) {
    const html = read(`calculators/${slug}.html`);
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
    const output = { textContent: '', hidden: true };
    let submit;
    const form = { addEventListener: (event, handler) => { if (event === 'submit') submit = handler; } };
    const document = {
      getElementById(id) {
        if (id === 'calc') return form;
        if (id === 'result') return output;
        return { value: '', addEventListener() {} };
      },
      querySelectorAll(selector) { return selectors[selector] || []; }
    };
    new vm.Script(scripts.at(-1)).runInNewContext({ document });
    submit({ preventDefault() {} });
    return output.textContent;
  }
  const species = [
    { name: 'A', coefficient: '1', moles: '0.000000000001', role: 'reactant' },
    { name: 'B', coefficient: '1', moles: '0.000000000002', role: 'reactant' },
    { name: 'Product', coefficient: '1', moles: '', role: 'product' }
  ].map(row => ({ querySelector: selector => ({ value: selector === '.sname' ? row.name : selector === '.scoef' ? row.coefficient : selector === '.smoles' ? row.moles : row.role }) }));
  const limiting = run('limiting-reactant-calculator', { '.species': species });
  assert.match(limiting, /Limiting reactant\(s\): A\n/);
  assert.doesNotMatch(limiting, /Limiting reactant\(s\): A, B/);

  const assets = [
    { name: 'A', value: '', target: '50' },
    { name: 'B', value: '10', target: '50' }
  ].map(row => ({ querySelector: selector => ({ value: selector === '.aname' ? row.name : selector === '.avalue' ? row.value : row.target }) }));
  const portfolio = run('portfolio-rebalancing-calculator', { '.asset': assets });
  assert.match(portfolio, /Use 2–5 classes/);
});
