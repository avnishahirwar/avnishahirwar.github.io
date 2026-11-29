'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

test('Kharif 2026-27 estimate report and CSV are linked from Research Hub and sitemap', () => {
  const hub = read('research/index.html');
  const sitemap = read('sitemap.xml');
  assert.ok(hub.includes('/research/india-kharif-crop-estimates-2026-27.html'));
  assert.ok(hub.includes('/research/data/india-kharif-crop-estimates-2026-27.csv'));
  assert.ok(sitemap.includes('<loc>https://friendlycalculator.in/research/india-kharif-crop-estimates-2026-27.html</loc>'));
});

test('Kharif report has self-canonical metadata, official source and estimate status caveats', () => {
  const page = read('research/india-kharif-crop-estimates-2026-27.html');
  assert.match(page, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/research\/india-kharif-crop-estimates-2026-27\.html"/);
  assert.match(page, /<meta name="robots" content="index,follow/);
  assert.match(page, /PRID=2342093/);
  assert.match(page, /first advance estimate, not final production/i);
  assert.match(page, /crop-cutting experiments/i);
  assert.match(page, /does not isolate the causal contribution/i);
  assert.match(page, /bales with different specified weights/i);
  assert.match(page, /annual baseline values were not reproduced/i);
});

test('Kharif foodgrain estimate, implied five-year average and crop values are reproducible', () => {
  const csv = read('research/data/india-kharif-crop-estimates-2026-27.csv');
  const rows = csv.trim().split(/\r?\n/).slice(1).map(line => line.split(','));
  const find = (name) => rows.find(row => row[0] === name);
  assert.equal(find('Total foodgrains')[3], '1671.43');
  assert.equal(find('Five-year average implied from release')[3], '1573.76');
  assert.equal(find('Difference above five-year average')[3], '97.67');
  assert.equal(find('Rice')[3], '1219.05');
  assert.equal(find('Total pulses')[3], '71.32');
  assert.equal(find('Total oilseeds')[3], '239.47');
  assert.ok(Math.abs(97.67 / 1573.76 * 100 - 6.206156) < 0.000001);
  assert.equal(find('Cotton')[4], 'lakh_bales_170kg');
  assert.equal(find('Jute & mesta')[4], 'lakh_bales_180kg');
});
