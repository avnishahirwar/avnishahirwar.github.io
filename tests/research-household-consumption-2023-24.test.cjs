'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

test('HCES 2023-24 report, two CSV extracts and sitemap are linked from Research Hub', () => {
  const hub = read('research/index.html');
  const sitemap = read('sitemap.xml');
  const pagePath = '/research/india-household-consumption-expenditure-2023-24.html';
  assert.ok(hub.includes(pagePath));
  assert.ok(hub.includes('/research/data/hces-2023-24-state-mpce.csv'));
  assert.ok(hub.includes('/research/data/hces-2023-24-national-indicators.csv'));
  assert.ok(sitemap.includes('<loc>https://friendlycalculator.in' + pagePath + '</loc>'));
});

test('HCES report documents source, canonical metadata and measurement limitations', () => {
  const page = read('research/india-household-consumption-expenditure-2023-24.html');
  assert.match(page, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/research\/india-household-consumption-expenditure-2023-24\.html"/);
  assert.match(page, /<meta name="robots" content="index,follow/);
  assert.match(page, /PRID=2097601/);
  assert.match(page, /PRID=2109813/);
  assert.match(page, /PRID=2150168/);
  assert.match(page, /not household income/i);
  assert.match(page, /2011–12 prices/i);
  assert.match(page, /without imputation/i);
  assert.match(page, /with imputation/i);
  assert.match(page, /not Bhopal-specific/i);
});

test('State and UT dataset contains unique regions and selected source values', () => {
  const csv = read('research/data/hces-2023-24-state-mpce.csv').trim().split(/\r?\n/);
  assert.equal(csv.length, 38); // header + 36 States/UTs + All-India
  const rows = csv.slice(1).map(line => line.split(','));
  const names = rows.map(row => row[1]);
  assert.equal(new Set(names).size, names.length);
  const mp = rows.find(row => row[1] === 'Madhya Pradesh');
  assert.deepEqual(mp.slice(2, 8), ['3113','4987','3441','5538','10.5','11']);
  const sikkim = rows.find(row => row[1] === 'Sikkim');
  assert.deepEqual(sikkim.slice(2, 6), ['7731','12105','9377','13927']);
  const chhattisgarh = rows.find(row => row[1] === 'Chhattisgarh');
  assert.deepEqual(chhattisgarh.slice(4, 6), ['2739','4927']);
});

test('National HCES indicators reproduce MPCE gap, Gini and expenditure shares', () => {
  const csv = read('research/data/hces-2023-24-national-indicators.csv');
  const rows = csv.trim().split(/\r?\n/).slice(1).map(line => line.split(','));
  const find = (metric, period, sector, category) =>
    rows.find(row => row[0] === metric && row[1] === period && row[2] === sector && row[3] === category);
  assert.equal(find('average_mpce','2023-24','Rural','All-India')[4], '4122');
  assert.equal(find('average_mpce','2023-24','Urban','All-India')[4], '6996');
  assert.equal(find('gini_coefficient','2023-24','Rural','All-India')[4], '0.237');
  assert.equal(find('gini_coefficient','2023-24','Urban','All-India')[4], '0.284');
  assert.equal(find('food_share','2023-24','Rural','Food')[4], '47.04');
  assert.equal(find('food_share','2023-24','Urban','Non-food')[4], '60.32');
  assert.equal(find('percentile_mpce','2023-24','Urban','Top 5 percent')[4], '20310');
  assert.ok(Math.abs((6996 - 4122) / 4122 * 100 - 70) < 0.3);
  assert.ok(Math.abs((3632 - 2079) / 2079 * 100 - 75) < 0.4);
  assert.ok(Math.abs((0.266 - 0.237) - 0.029) < 1e-12);
  assert.ok(Math.abs((0.314 - 0.284) - 0.03) < 1e-12);
});
