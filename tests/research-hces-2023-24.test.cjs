'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
test('HCES report and CSV are linked from the Research Hub and sitemap', () => {
 const hub=read('research/index.html'), sitemap=read('sitemap.xml');
 assert.ok(hub.includes('/research/india-household-consumption-expenditure-2023-24.html'));
 assert.ok(hub.includes('/research/data/india-hces-2023-24.csv'));
 assert.ok(sitemap.includes('<loc>https://friendlycalculator.in/research/india-household-consumption-expenditure-2023-24.html</loc>'));
});
test('HCES report contains canonical, sample, imputation and interpretation caveats', () => {
 const p=read('research/india-household-consumption-expenditure-2023-24.html');
 assert.match(p,/rel="canonical" href="https:\/\/friendlycalculator\.in\/research\/india-household-consumption-expenditure-2023-24\.html"/);
 assert.match(p,/261,953/); assert.match(p,/without-imputation/); assert.match(p,/not household income/);
 assert.match(p,/not automatically real purchasing-power growth/);
});
test('HCES published values and calculations are consistent', () => {
 const c=read('research/data/india-hces-2023-24.csv');
 assert.match(c,/All India,2023-24,Rural,4122/); assert.match(c,/All India,2023-24,Urban,6996/);
 assert.match(c,/Madhya Pradesh,2023-24,Rural,3441/); assert.match(c,/Madhya Pradesh,2023-24,Urban,5538/);
 assert.ok(Math.abs((6996-4122)/4122*100-69.7729)<0.001);
 assert.ok(Math.abs(1939/4122*100-47.04)<0.01);
});
