'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { visibleMainWords } = require('../scripts/adsense-ad-eligibility-pass.cjs');

const root = path.resolve(__dirname, '..');
const pages = [
  'calculator/everyday.html',
  'calculators/battery-charge-time-calculator.html',
  'calculators/calendar-countdown-calculator.html',
  'calculators/dress-size-calculator.html',
  'calculators/fabric-calculator.html',
  'calculators/month-calculator-month-counter.html',
  'calculators/quarantine-silver-lining-calculator.html',
  'calculators/social-media-ban-impact-calculator.html',
  'calculators/sunglasses-size-calculator.html',
  'calculators/the-witcher-calculator.html',
  'calculators/time-calculator.html',
  'calculators/years-between-two-dates-calculator.html',
  'international/us-home-affordability-calculator.html',
];

test('thin-page remediation adds page-specific guidance and keeps direct ads disabled', () => {
  for (const relative of pages) {
    const html = fs.readFileSync(path.join(root, relative), 'utf8');
    assert.match(html, /data-content-batch="2026-12-14-thin-remediation"/);
    assert.ok(visibleMainWords(html) >= 400, `${relative} should clear the content screening threshold`);
    assert.doesNotMatch(html, /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/i);
  }
});
