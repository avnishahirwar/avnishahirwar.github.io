'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

test('construction and unincorporated manufacturing reports are linked from hub and sitemap', () => {
  const hub = read('research/index.html');
  const sitemap = read('sitemap.xml');
  for (const slug of [
    'india-construction-sector-real-gva-2025-26.html',
    'india-unincorporated-manufacturing-asuse-2025.html',
  ]) {
    assert.ok(hub.includes('/research/' + slug), 'Research hub must link ' + slug);
    assert.ok(sitemap.includes('<loc>https://friendlycalculator.in/research/' + slug + '</loc>'), 'Canonical sitemap must include ' + slug);
  }
  for (const csv of ['construction-sector-gva-2025-26.csv', 'unincorporated-manufacturing-asuse-2025.csv']) {
    assert.ok(hub.includes('/research/data/' + csv), 'Research hub must link ' + csv);
  }
});

test('construction report uses only the 2022-23 base-year constant-price series', () => {
  const page = read('research/india-construction-sector-real-gva-2025-26.html');
  const csv = read('research/data/construction-sector-gva-2025-26.csv');
  assert.match(page, /base year 2022–23/i);
  assert.match(page, /does not splice the old-base observations/i);
  assert.match(page, /Provisional Estimate/);
  assert.match(page, /2025–26/);
  assert.match(page, /26,70,543/);
  assert.match(page, /RBI/);
  assert.match(csv, /Construction,Real gross value added,2025-26,2670543/);
  assert.match(csv, /All sectors,Total GVA at basic prices,2025-26,29491088/);
  const values = [2109100, 2318266, 2487430, 2670543];
  const actualGrowth = values.slice(1).map((value, index) => (value / values[index] - 1) * 100);
  assert.ok(Math.abs(actualGrowth[0] - 9.92) < 0.01);
  assert.ok(Math.abs(actualGrowth[1] - 7.30) < 0.01);
  assert.ok(Math.abs(actualGrowth[2] - 7.36) < 0.01);
  assert.ok(Math.abs((values[3] / values[0] - 1) * 100 - 26.62) < 0.01);
});

test('ASUSE report stays distinct from registered-factory ASI and discloses survey coverage', () => {
  const page = read('research/india-unincorporated-manufacturing-asuse-2025.html');
  const csv = read('research/data/unincorporated-manufacturing-asuse-2025.csv');
  assert.match(page, /ASUSE 2025/);
  assert.match(page, /construction is explicitly excluded/i);
  assert.match(page, /not a complete census of India's manufacturing industry/i);
  assert.match(page, /not inflation-adjusted/i);
  assert.match(page, /registered factory sector/i);
  assert.match(page, /mospi\.gov\.in/);
  assert.match(csv, /Unincorporated manufacturing,Estimated establishments,ASUSE 2025,2\.14,crore/);
  assert.match(csv, /Unincorporated manufacturing,Worker growth,ASUSE 2023-24_to_ASUSE 2025,3\.60,percent/);
  assert.match(csv, /Manufacturing market establishments,Annual GVA per worker,ASUSE 2025,118274/);
});

test('research report pages include canonical, social and site-shell metadata', () => {
  for (const relative of [
    'research/india-construction-sector-real-gva-2025-26.html',
    'research/india-unincorporated-manufacturing-asuse-2025.html',
  ]) {
    const page = read(relative);
    assert.ok(page.includes('<link rel="canonical" href="https://friendlycalculator.in/research/'));
    assert.match(page, /<meta name="robots" content="index,follow/);
    assert.match(page, /<meta property="og:title"/);
    assert.match(page, /<meta name="twitter:card" content="summary_large_image"/);
    assert.match(page, /\/assets\/site-shell\.css/);
    assert.match(page, /\/assets\/site-shell\.js/);
    assert.match(page, /\/research\/research\.css/);
    assert.match(page, /<a href="https?:\/\//);
  }
});
