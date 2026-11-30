'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const hub = fs.readFileSync(path.join(root, 'in/index.html'), 'utf8');

const featuredIndiaTools = [
  '/calculators/deduction-optimizer-inr.html',
  '/calculators/salary-breakup-calculator.html',
  '/calculators/ctc-salary-calculator.html',
  '/calculators/atal-pension-yojana-calculator.html',
  '/calculators/central-government-retirement-gratuity-calculator.html'
];

test('India hub remains canonical and indexable', () => {
  assert.match(hub, /<meta name="robots" content="index,follow/);
  assert.match(hub, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/in\/">/);
});

test('India hub links to existing India tax, salary and pension calculators', () => {
  for (const href of featuredIndiaTools) {
    assert.ok(hub.includes('href="' + href + '"'), 'missing India hub link: ' + href);
    assert.ok(fs.existsSync(path.join(root, href.slice(1))), 'linked calculator file does not exist: ' + href);
  }
});

test('India hub describes the Section 123 / 80C-equivalent tool with its tax year', () => {
  assert.match(hub, /Section 123 \/ 80C-equivalent Deduction Optimizer/);
  assert.match(hub, /Tax Year 2026–27/);
});
