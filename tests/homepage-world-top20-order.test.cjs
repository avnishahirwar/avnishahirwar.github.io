const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('World Top 20 appears before India Top 20 in the static homepage', () => {
  const world = home.indexOf('id="world-top-20-calculators"');
  const india = home.indexOf('id="top-20-calculators"');
  assert.ok(world >= 0, 'World Top 20 section must exist');
  assert.ok(india >= 0, 'India Top 20 section must remain available');
  assert.ok(world < india, 'World Top 20 must appear before India Top 20');
});

test('homepage does not load the geo script that can hide or reorder Top 20 sections', () => {
  assert.doesNotMatch(home, /<script[^>]+src=["']\\/assets\\/fc-geo\\.js/i);
  assert.match(home, /Homepage country hiding is intentionally disabled/);
});
