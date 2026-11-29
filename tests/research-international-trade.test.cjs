'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

test('India international trade report and CSV are linked from the hub and sitemap', () => {
  const hub = read('research/index.html');
  const sitemap = read('sitemap.xml');
  assert.ok(hub.includes('/research/india-trade-openness-2015-2025.html'));
  assert.ok(hub.includes('/research/data/india-trade-openness-2015-2025.csv'));
  assert.ok(sitemap.includes('<loc>https://friendlycalculator.in/research/india-trade-openness-2015-2025.html</loc>'));
});

test('India trade report has unique canonical, indexable metadata and shared site shell', () => {
  const page = read('research/india-trade-openness-2015-2025.html');
  assert.match(page, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/research\/india-trade-openness-2015-2025\.html"/);
  assert.match(page, /<meta name="robots" content="index,follow/);
  assert.match(page, /<meta name="description" content="[^"]+"/);
  assert.match(page, /<meta property="og:title" content="[^"]+"/);
  assert.match(page, /<meta name="twitter:card" content="summary_large_image"/);
  assert.match(page, /\/assets\/site-shell\.css/);
  assert.match(page, /\/assets\/site-shell\.js/);
  assert.match(page, /\/research\/research\.css/);
  assert.match(page, /<a href="https?:\/\//);
  assert.match(page, /World Bank WDI/);
  assert.match(page, /CC BY 4\.0/);
  assert.match(page, /46\.27%/);
  assert.match(page, /22\.26%/);
  assert.match(page, /24\.01%/);
  assert.match(page, /not a measure of exports alone/i);
  assert.match(page, /not the nominal rupee value/i);
});

test('World Bank annual India series and selected 2025 comparison are reproducible', () => {
  const csv = read('research/data/india-trade-openness-2015-2025.csv');
  assert.match(csv, /India annual series,India,IND,2015,19\.813189,22\.109725,41\.922914/);
  assert.match(csv, /India annual series,India,IND,2025,22\.263041,24\.005160,46\.268201/);
  assert.match(csv, /Selected economies 2025,Viet Nam,VNM,2025,,,190\.336809/);
  assert.match(csv, /Selected economies 2025,India,IND,2025,22\.263041,24\.005160,46\.268201/);
  const rows = csv.trim().split(/\r?\n/).slice(1).map(line => line.split(','));
  const india = rows.filter(row => row[0] === 'India annual series');
  assert.equal(india.length, 11);
  for (const row of india) {
    const exports = Number(row[4]);
    const imports = Number(row[5]);
    const trade = Number(row[6]);
    assert.ok(Math.abs(exports + imports - trade) < 0.000002, 'Trade should equal exports plus imports for ' + row[3]);
  }
  const byYear = Object.fromEntries(india.map(row => [row[3], Number(row[6])]));
  assert.ok(Math.abs((byYear['2025'] - byYear['2024']) - 0.351510) < 0.00001);
  assert.ok(Math.abs((byYear['2025'] - byYear['2015']) - 4.345287) < 0.00001);
  assert.equal(Math.max(...india.map(row => Number(row[6]))), byYear['2022']);
});

test('international trade report discloses the comparison scope and ratio limitations', () => {
  const page = read('research/india-trade-openness-2015-2025.html');
  assert.match(page, /selected economies/i);
  assert.match(page, /not a complete ranking/i);
  assert.match(page, /not a measure of exports alone/i);
  assert.match(page, /gross flows/i);
  assert.match(page, /current-price share/i);
  assert.match(page, /calendar-year/i);
});
