'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

test('NHB RESIDEX housing report and CSV are linked from Research Hub and sitemap', () => {
  const hub = read('research/index.html');
  const sitemap = read('sitemap.xml');
  assert.ok(hub.includes('/research/india-housing-price-index-nhb-residex-2026.html'));
  assert.ok(hub.includes('/research/data/nhb-residex-housing-price-index-2026.csv'));
  assert.ok(sitemap.includes('<loc>https://friendlycalculator.in/research/india-housing-price-index-nhb-residex-2026.html</loc>'));
});

test('NHB report has self-canonical, indexable metadata, site shell and official NHB sources', () => {
  const page = read('research/india-housing-price-index-nhb-residex-2026.html');
  assert.match(page, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/research\/india-housing-price-index-nhb-residex-2026\.html"/);
  assert.match(page, /<meta name="robots" content="index,follow/);
  assert.match(page, /<meta property="og:title"/);
  assert.match(page, /<meta name="twitter:card" content="summary_large_image"/);
  assert.match(page, /\/assets\/site-shell\.css/);
  assert.match(page, /\/assets\/site-shell\.js/);
  assert.match(page, /\/research\/research\.css/);
  assert.match(page, /residex\.nhbonline\.org\.in/);
  assert.match(page, /four-quarter moving average/i);
  assert.match(page, /not a construction-cost index/i);
  assert.match(page, /does not splice old-base observations/i);
});

test('NHB composite index data and derived rates are reproducible', () => {
  const csv = read('research/data/nhb-residex-housing-price-index-2026.csv');
  const rows = csv.trim().split(/\r?\n/).slice(1).map(line => line.split(','));
  const observed = rows.filter(row => row[0] === 'NHB RESIDEX composite HPI@Assessment Prices');
  assert.equal(observed.length, 5);
  const values = observed.map(row => Number(row[4]));
  assert.deepEqual(values, [100.17, 100.78, 102.46, 104.39, 107.16]);
  assert.ok(Math.abs((values[4] / values[0] - 1) * 100 - 6.978137) < 0.000001);
  assert.ok(Math.abs((values[4] / values[3] - 1) * 100 - 2.653511) < 0.000001);
  assert.match(csv, /Derived annual change,2026-06,FY 2024-25,Index change from June 2025,6\.978137,percent/);
});

test('NHB report keeps assessment-price HPI distinct from registered, market and construction prices', () => {
  const page = read('research/india-housing-price-index-nhb-residex-2026.html');
  assert.match(page, /50 cities/);
  assert.match(page, /population-weighted/i);
  assert.match(page, /valuation information from primary lending institutions/i);
  assert.match(page, /registered prices/i);
  assert.match(page, /under-construction properties/i);
  assert.match(page, /not a house-price quote/i);
  assert.match(page, /not an investment recommendation/i);
});
