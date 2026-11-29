'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');

test('research hub lists the new agriculture and education reports and datasets', () => {
  const hub = read('research/index.html');
  assert.match(hub, /india-horticulture-production-2025-26\.html/);
  assert.match(hub, /india-school-education-indicators-udise-2024-25\.html/);
  assert.match(hub, /horticulture-2025-26\.csv/);
  assert.match(hub, /udise-2024-25\.csv/);
});

test('horticulture report has canonical metadata, estimate status, methodology and official source', () => {
  const page = read('research/india-horticulture-production-2025-26.html');
  assert.match(page, /rel="canonical" href="https:\/\/friendlycalculator\.in\/research\/india-horticulture-production-2025-26\.html"/);
  assert.match(page, /name="robots" content="index,follow/);
  assert.match(page, /Third Advance Estimates/);
  assert.match(page, /3,869\.15/);
  assert.match(page, /297\.21/);
  assert.match(page, /Percentage change =/);
  assert.match(page, /PRID=2337293/);
  assert.match(page, /estimate.*not final|not final.*estimate/i);
});

test('UDISE report keeps stage-specific values and interpretation caveats', () => {
  const page = read('research/india-school-education-indicators-udise-2024-25.html');
  assert.match(page, /rel="canonical" href="https:\/\/friendlycalculator\.in\/research\/india-school-education-indicators-udise-2024-25\.html"/);
  assert.match(page, /1,01,22,420/);
  assert.match(page, /64\.7%/);
  assert.match(page, /63\.5%/);
  assert.match(page, /8\.2%/);
  assert.match(page, /percentage points/i);
  assert.match(page, /do not, by themselves, establish why a value changed/i);
  assert.match(page, /PRID=2161543/);
});

test('new CSV extracts have source references and expected selected observations', () => {
  const horticulture = read('research/data/horticulture-2025-26.csv');
  const udise = read('research/data/udise-2024-25.csv');
  assert.match(horticulture, /Total horticulture production,All India,2025-26,3869\.15/);
  assert.match(horticulture, /Potato production,All India,2025-26,655\.70/);
  assert.match(horticulture, /third_advance_estimate/);
  assert.match(udise, /Dropout rate,Secondary,13\.8,10\.9,8\.2,percent/);
  assert.match(udise, /Internet access,All schools,49\.7,53\.9,63\.5,percent/);
  assert.match(udise, /PRID 2161543/);
});

test('reported percentage changes are reproducible within source rounding', () => {
  const total = (3869.15 - 3707.38) / 3707.38 * 100;
  const area = (297.21 - 301.36) / 301.36 * 100;
  const zeroSchool = (7993 - 12954) / 12954 * 100;
  assert.ok(Math.abs(total - 4.36) < 0.02);
  assert.ok(Math.abs(area - (-1.38)) < 0.02);
  assert.ok(Math.abs(zeroSchool - (-38.3)) < 0.1);
});
