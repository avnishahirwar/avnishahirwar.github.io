'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const W = require('../assets/world-top20.js');
const root = path.resolve(__dirname, '..');
const defaults = c => Object.fromEntries(c.fields.map(f => [f.key, f.value]));
test('world list has exactly 20 distinct calculators and all destination pages exist', () => {
  assert.equal(W.CALCS.length, 20);
  assert.equal(new Set(W.CALCS.map(c => c.id)).size, 20);
  for (const c of W.CALCS) assert.ok(fs.existsSync(path.join(root, c.url.slice(1))), c.url + ' must exist');
});
test('all world calculators return valid default results', () => {
  for (const c of W.CALCS) {
    const result = c.calc(defaults(c));
    assert.ok(!result.error, c.id + ': ' + result.error);
    assert.ok(result.rows.length > 0, c.id + ' must return at least one result');
    for (const row of result.rows) assert.ok(row[1] !== undefined && !/NaN|Infinity/.test(String(row[1])), c.id + ' returned an invalid value');
  }
});
test('homepage renders World Top 20 before India Top 20 and keeps crawlable links', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const india = html.indexOf('id="top-20-calculators"');
  const world = html.indexOf('id="world-top-20-calculators"');
  const search = html.indexOf('id="home-tool-search-title"');
  assert.ok(world >= 0 && india > world && india < search);
  const geoTag = html.match(/<script[^>]*fc-geo\.js[^>]*>/);
  assert.ok(geoTag && /\bdefer\b/.test(geoTag[0]), 'homepage loads the country URL helper as a deferred, non-blocking script');
  assert.doesNotMatch(fs.readFileSync(path.join(root, 'assets/fc-geo.js'), 'utf8'), /display\s*:\s*none\s*!important/i, 'country geo script must never hide homepage sections');
  assert.ok(html.includes('data-world20'));
  const lazyLoader = fs.readFileSync(path.join(root, 'assets/homepage-lazy-widgets.js'), 'utf8');
  assert.ok(html.includes('/assets/homepage-lazy-widgets.js'));
  assert.ok(lazyLoader.includes('/assets/world-top20.js'));
  const section = html.slice(world, html.indexOf('</section>', world));
  for (const c of W.CALCS) assert.ok(section.includes('href="' + c.url + '"'), c.id + ' crawlable link missing');
});

test('monthly-payment tools reject terms shorter than one payment period', () => {
  const invalid = { years: 0.01, rate: 0, principal: 1000, target: 1000, current: 0 };
  for (const id of ['mortgage', 'loanEmi', 'savingsGoal']) {
    const calc = W.CALCS.find(c => c.id === id);
    const result = calc.calc({ ...defaults(calc), ...invalid });
    assert.ok(result.error, id + ' must reject a rounded payment count below one');
  }
  const zeroRate = W.CALCS.find(c => c.id === 'mortgage').calc({ principal: 1200, rate: 0, years: 1 });
  assert.equal(zeroRate.rows[0][1], '100.00 (your currency)');
});

test('age calculator handles month ends and leap years without negative day components', () => {
  const age = W.CALCS.find(c => c.id === 'age');
  const result = (dob, asof) => age.calc({ dob, asof }).rows[0][1];
  assert.equal(result('2026-01-31', '2026-03-01'), '0 years, 1 months, 1 days');
  assert.equal(result('2024-01-31', '2024-03-01'), '0 years, 1 months, 1 days');
  assert.equal(result('2024-02-29', '2025-02-28'), '1 years, 0 months, 0 days');
});

test('world calculator keyboard hints use numeric only for integer steps and decimal otherwise', () => {
  assert.equal(W.keypadMode({step: 1}), 'numeric');
  assert.equal(W.keypadMode({step: '1'}), 'numeric');
  assert.equal(W.keypadMode({step: 0.01}), 'decimal');
  assert.equal(W.keypadMode({}), 'decimal');
  const people = W.CALCS.find(c => c.id === 'tip').fields.find(f => f.key === 'people');
  const rate = W.CALCS.find(c => c.id === 'currency').fields.find(f => f.key === 'rate');
  assert.equal(W.keypadMode(people), 'numeric');
  assert.equal(W.keypadMode(rate), 'decimal');
});
