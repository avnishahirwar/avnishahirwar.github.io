'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const {calculate} = require('../assets/packing-tape-length-estimator.js');
const page = fs.readFileSync(path.join(root, 'calculators/packing-tape-length-estimator.html'), 'utf8');

function closeTo(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} should be within ${tolerance} of ${expected}`);
}

test('perimeter-wrap example returns a total tape estimate in the selected and converted units', () => {
  const result = calculate({length: 40, width: 30, unit: 'cm', boxes: 20, wraps: 3, overlap: 0});
  assert.equal(result.unit, 'cm');
  assert.equal(result.tapePerLoop, 140);
  assert.equal(result.tapePerBox, 420);
  assert.equal(result.totalLength, 8400);
  assert.equal(result.totalMetres, 84);
  closeTo(result.totalFeet, 275.59055118110234);
});

test('lap overlap is added once to each full loop before multiplying by boxes and loops', () => {
  const result = calculate({length: 40, width: 30, unit: 'cm', boxes: 20, wraps: 3, overlap: 2.5});
  assert.equal(result.tapePerLoop, 142.5);
  assert.equal(result.totalLength, 8550);
  assert.equal(result.totalMetres, 85.5);
});

test('inch inputs convert to metric output without changing the selected-unit estimate', () => {
  const result = calculate({length: 16, width: 12, unit: 'in', boxes: 1, wraps: 2, overlap: 0.5});
  assert.equal(result.tapePerLoop, 56.5);
  assert.equal(result.totalLength, 113);
  closeTo(result.totalMetres, 2.8702);
  closeTo(result.totalFeet, 9.416666666666666);
});

test('invalid dimensions, counts, overlap and units are rejected', () => {
  const valid = {length: 40, width: 30, unit: 'cm', boxes: 20, wraps: 3, overlap: 0};
  for (const changed of [
    {length: 0}, {width: -1}, {boxes: 0}, {boxes: 1.5}, {wraps: 0}, {wraps: 2.2},
    {overlap: -0.1}, {unit: 'ft'}, {length: 'not a number'}
  ]) {
    assert.throws(() => calculate({...valid, ...changed}));
  }
});

test('page is indexable, route-specific, accessible and wired to the tested browser runtime', () => {
  const route = 'https://friendlycalculator.in/calculators/packing-tape-length-estimator.html';
  assert.match(page, /<title>Packing Tape Length Estimator \| Friendly Calculator<\/title>/);
  assert.match(page, /<meta name="description" content="[^"]+"/);
  assert.match(page, new RegExp(`<link rel="canonical" href="${route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}">`));
  assert.match(page, /property="og:url" content="https:\/\/friendlycalculator\.in\/calculators\/packing-tape-length-estimator\.html"/);
  assert.match(page, /name="twitter:card" content="summary_large_image"/);
  assert.match(page, /data-fc-native-calculator/);
  assert.match(page, /id="packing-tape-form"/);
  assert.match(page, /id="packing-tape-error" class="fc-error" role="alert"/);
  assert.match(page, /id="packing-tape-result" class="fc-result" aria-live="polite"/);
  assert.match(page, /name="overlap"/);
  assert.match(page, /2 × \(length \+ width\) \+ lap overlap/);
  assert.match(page, /Worked example/);
  assert.match(page, /Assumptions and limitations/);
  assert.match(page, /Carton Tape by the Case/);
  assert.match(page, /\/assets\/packing-tape-length-estimator\.js/);
  assert.doesNotMatch(page, /name="robots" content="noindex/);
});

test('search index, directory and XML/human sitemaps contain the canonical route exactly once', () => {
  const route = '/calculators/packing-tape-length-estimator.html';
  const index = JSON.parse(fs.readFileSync(path.join(root, 'assets/calculator-search-index.json'), 'utf8'));
  assert.equal(index.filter(entry => entry.url === route).length, 1);
  const normalized = value => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  assert.equal(index.filter(entry => normalized(entry.name) === 'packing tape length estimator').length, 1);

  const directory = fs.readFileSync(path.join(root, 'calculator/site-directory.html'), 'utf8');
  assert.equal(directory.split(`href="${route}"`).length - 1, 1);
  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  assert.equal(sitemap.split(`https://friendlycalculator.in${route}`).length - 1, 1);
  const humanSitemap = fs.readFileSync(path.join(root, 'sitemap.html'), 'utf8');
  assert.equal(humanSitemap.split(`href="${route}"`).length - 1, 1);
});
