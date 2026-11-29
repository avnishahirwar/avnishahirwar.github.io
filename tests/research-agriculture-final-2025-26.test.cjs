'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

test('Agriculture final estimates report and CSV are linked from Research Hub and sitemap', () => {
  const hub = read('research/index.html');
  const sitemap = read('sitemap.xml');
  assert.ok(hub.includes('/research/india-agriculture-production-2025-26-final.html'));
  assert.ok(hub.includes('/research/data/india-agriculture-production-2025-26.csv'));
  assert.ok(sitemap.includes('<loc>https://friendlycalculator.in/research/india-agriculture-production-2025-26-final.html</loc>'));
});

test('Agriculture report has unique canonical, indexable metadata and official source references', () => {
  const page = read('research/india-agriculture-production-2025-26-final.html');
  assert.match(page, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/research\/india-agriculture-production-2025-26-final\.html"/);
  assert.match(page, /<meta name="robots" content="index,follow/);
  assert.match(page, /<meta property="og:title"/);
  assert.match(page, /<meta name="twitter:card" content="summary_large_image"/);
  assert.match(page, /\/assets\/site-shell\.css/);
  assert.match(page, /\/assets\/site-shell\.js/);
  assert.match(page, /\/research\/research\.css/);
  assert.match(page, /PRID=2342093/);
  assert.match(page, /PRID=2192315/);
  assert.match(page, /three-tier validation and triangulation/i);
  assert.match(page, /not a direct measure of farm income/i);
  assert.match(page, /categories must not be added together/i);
  assert.match(page, /170 kg each/);
  assert.match(page, /180 kg each/);
});

test('Agriculture crop production values and year-on-year calculations are reproducible', () => {
  const csv = read('research/data/india-agriculture-production-2025-26.csv');
  const rows = csv.trim().split(/\r?\n/).slice(1).map(line => line.split(','));
  const find = (name, year) => rows.find(row => row[0] === name && row[1] === year);
  assert.equal(find('Foodgrains','2025-26')[2], '3785.38');
  assert.equal(find('Foodgrains','2024-25')[2], '3577.32');
  assert.equal(find('Maize','2025-26')[2], '550.25');
  assert.equal(find('Total pulses','2025-26')[2], '272.40');
  const foodGrowth = (3785.38 / 3577.32 - 1) * 100;
  const maizeGrowth = (550.25 / 434.09 - 1) * 100;
  assert.ok(Math.abs(foodGrowth - 5.816086) < 0.000001);
  assert.ok(Math.abs(maizeGrowth - 26.759427) < 0.000001);
  assert.equal(find('Cotton','2025-26')[3], 'lakh_bales_170kg');
  assert.equal(find('Jute & mesta','2025-26')[3], 'lakh_bales_180kg');
});

test('Agriculture report labels overlapping crop groups and does not infer causal drivers', () => {
  const page = read('research/india-agriculture-production-2025-26-final.html');
  assert.match(page, /Maize is part of the broader coarse-cereal group/i);
  assert.match(page, /millets are a subset/i);
  assert.match(page, /does not attribute the changes to any one factor/i);
  assert.match(page, /Production is not productivity/i);
  assert.match(page, /Final estimates/i);
});
