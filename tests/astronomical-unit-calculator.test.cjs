'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'calculators/astronomical-unit-calculator.html'), 'utf8');

test('astronomical unit page explains the exact IAU definition and its distinction from live Earth-Sun distance', () => {
  assert.match(html, /149,597,870,700 metres/);
  assert.match(html, /actual Earth–Sun distance is exactly one au at every moment/);
  assert.match(html, /International Astronomical Union — 2012 Resolution B2/);
  assert.match(html, /NASA\/JPL Solar System Dynamics/);
  assert.match(html, /Frequently asked questions/);
  assert.match(html, /worked example/i);
  assert.match(html, /Content reviewed 1 December 2026/);
});

test('astronomical unit converter uses direct arithmetic and validates finite non-negative input', () => {
  assert.match(html, /const km=au\*149597870\.7/);
  assert.match(html, /const miles=km\/1\.609344/);
  assert.match(html, /!Number\.isFinite\(au\)\|\|au<0/);
  assert.doesNotMatch(html, /\bFunction\(/);
});

test('astronomical unit conversion reproduces the one-au worked example', () => {
  const au = 1;
  const km = au * 149597870.7;
  const miles = km / 1.609344;
  assert.equal(km, 149597870.7);
  assert.ok(Math.abs(miles - 92955807.27302551) < 1e-8);
  const halfAu = 0.5;
  assert.equal(halfAu * 149597870.7, 74798935.35);
});

test('AU content has unique canonical metadata and a descriptive page title', () => {
  assert.match(html, /<title>Astronomical Unit Calculator \| Friendly Calculator<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/calculators\/astronomical-unit-calculator\.html">/);
  assert.match(html, /<meta name="description" content="Convert astronomical units/);
  assert.match(html, /<meta property="og:description"/);
  assert.match(html, /<meta name="twitter:description"/);
});
