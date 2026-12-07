'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const page = fs.readFileSync(path.join(root, 'technologies/index.html'), 'utf8');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'integrations/free-technology-catalog.json'), 'utf8'));
const integrations = fs.readFileSync(path.join(root, 'integrations/index.html'), 'utf8');
const llms = fs.readFileSync(path.join(root, 'llms.txt'), 'utf8');

test('free technology directory has canonical, indexable metadata and shared shell', () => {
  assert.match(page, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/technologies\/">/);
  assert.match(page, /name="robots" content="index,follow/);
  assert.match(page, /\/assets\/site-shell\.js/);
  assert.match(page, /<h1>Discover Free &amp; Open-Source Technology<\/h1>/);
});

test('catalogue has seven useful categories and at least forty curated entries', () => {
  assert.equal(catalog.categories.length, 7);
  const entries = catalog.categories.flatMap(category => category.entries);
  assert.ok(entries.length >= 40, 'expected at least 40 catalogue entries');
  assert.equal(new Set(entries).size, entries.length, 'catalogue entries must be unique');
});

test('directory clearly distinguishes discovery examples from implemented integrations', () => {
  assert.match(page, /not a misleading claim that every named platform is natively connected/i);
  assert.match(page, /Requires a separate adapter/);
  assert.match(page, /Already published/);
  assert.match(catalog.integration_policy, /not a claim of native/i);
});

test('integration hub and llms index link to the directory and machine-readable catalogue', () => {
  assert.match(integrations, /href="\/technologies\/">Open free technology directory/);
  assert.match(integrations, /href="\/integrations\/free-technology-catalog\.json"/);
  assert.match(llms, /https:\/\/friendlycalculator\.in\/technologies\//);
  assert.match(llms, /https:\/\/friendlycalculator\.in\/integrations\/free-technology-catalog\.json/);
});

test('technology cards use supported availability classifications and official HTTPS links', () => {
  const cards = [...page.matchAll(/<article class="card" data-category="([^"]+)" data-model="([^"]+)" data-search="[^"]+">([\s\S]*?)<\/article>/g)];
  assert.ok(cards.length >= 40);
  for (const card of cards) {
    assert.ok(['oss', 'free', 'both'].includes(card[2]), 'unknown availability class: ' + card[2]);
    const hrefs = [...card[3].matchAll(/href="([^"]+)"/g)].map(match => match[1]);
    assert.ok(hrefs.length > 0, 'technology card must have a source link');
    for (const href of hrefs) assert.match(href, /^https:\/\//, 'technology source must use HTTPS');
  }
});
