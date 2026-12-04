'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const notFound = fs.readFileSync(path.join(__dirname, '../404.html'), 'utf8');

test('GitHub Pages 404 fallback routes old singular calculator and partnership URLs', () => {
  for (const [route, destination] of [
    ['/emi-calculator.html', '/calculators/loan-emi-calculator.html'],
    ['/calculator/emi-calculator.html', '/calculators/loan-emi-calculator.html'],
    ['/calculator/sip-calculator.html', '/calculators/sip-calculator.html'],
    ['/calculator/partner.html', '/business/partnerships.html'],
    ['/partner/', '/business/partnerships.html']
  ]) {
    assert.ok(notFound.includes("'" + route + "': '" + destination + "'"), 'Missing recovery mapping: ' + route);
  }
  assert.match(notFound, /\/calculator\/calculators\//);
  assert.match(notFound, /fetch\(target, \{ method: 'HEAD' \}\)/);
  assert.match(notFound, /location\.search \+ location\.hash/);
});
