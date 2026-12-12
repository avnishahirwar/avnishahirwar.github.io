'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const about = fs.readFileSync(path.join(root, 'calculator/about.html'), 'utf8');

test('World Top 20 is statically visible before India Top 20', () => {
  const world = home.indexOf('id="world-top-20-calculators"');
  const india = home.indexOf('id="top-20-calculators"');
  assert.ok(world >= 0, 'World Top 20 section must exist');
  assert.ok(india >= 0, 'India Top 20 section must remain available');
  assert.ok(world < india, 'World Top 20 must appear before India Top 20');
});

test('homepage does not load the geo script that can hide or reorder Top 20 sections', () => {
  assert.doesNotMatch(home, /<script\\b[^>]*\\bsrc\\s*=\\s*["']\\/assets\\/fc-geo\\.js/i);
});

test('homepage is brand-first while founder information remains on About', () => {
  assert.doesNotMatch(home, /Avnish Ahirwar/i, 'founder name must not appear on the homepage');
  assert.match(about, /Avnish Ahirwar/i, 'founder information must remain on About');
});
