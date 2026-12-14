'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { visibleMainWords } = require('../scripts/adsense-ad-eligibility-pass.cjs');

const root = path.resolve(__dirname, '..');
const slugs = [
  'gst-18-percent-on-1-lakh', '1-lakh-salary-take-home-planner', '10-percent-salary-hike-calculator',
  'sbi-home-loan-prepayment-calculator', '7th-pay-commission-fitment-factor-calculator',
  'income-tax-12-lakh-new-regime-scenario', 'ppf-15-year-investment-calculator',
  '8th-pay-commission-salary-hike-calculator', 'fd-5-lakh-5-years', 'fd-1-lakh-5-years',
  'sip-3000-monthly-10-years', 'sip-1000-monthly-10-years', 'sip-10000-monthly-10-years',
  'home-loan-emi-25-years', 'personal-loan-emi-5-years', 'car-loan-emi-5-years',
  'loan-emi-9-percent-20-years', '30-lakh-home-loan-emi-20-years', 'home-loan-emi-10-years',
  '50-lakh-home-loan-emi-20-years', '20-lakh-home-loan-emi-20-years', '20-lakh-home-loan-emi-15-years',
];

test('finance sub-tools have page-specific method notes and no direct ads', () => {
  for (const slug of slugs) {
    const relative = `calculators/sub-tools/${slug}.html`;
    const html = fs.readFileSync(path.join(root, relative), 'utf8');
    assert.match(html, /data-content-batch="2026-12-14-finance-subtools"/);
    assert.ok(visibleMainWords(html) >= 400, `${relative} should clear the content screening threshold`);
    assert.doesNotMatch(html, /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/i);
  }
});
