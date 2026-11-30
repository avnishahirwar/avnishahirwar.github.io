'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { auditSite } = require('../scripts/audit-seo-urls.cjs');

test('SEO URL audit accepts clean canonical calculator routes and 301 aliases', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-seo-url-'));
  try {
    fs.writeFileSync(path.join(root, 'sitemap-en.xml'),
      '<?xml version="1.0"?><urlset><url><loc>https://friendlycalculator.in/calculators/loan-emi-calculator.html</loc></url></urlset>');
    fs.writeFileSync(path.join(root, 'calculators'), '');
    fs.mkdirSync(path.join(root, 'calculators'));
    fs.writeFileSync(path.join(root, 'calculators', 'loan-emi-calculator.html'),
      '<html><head><title>Loan EMI Calculator</title><link rel="canonical" href="https://friendlycalculator.in/calculators/loan-emi-calculator.html"></head><body><h1>Loan EMI Calculator</h1></body></html>');
    fs.writeFileSync(path.join(root, '_redirects'),
      '/calculators/emi-calculator.html /calculators/loan-emi-calculator.html 301\n');
    const result = auditSite(root);
    assert.equal(result.totals.rootCalculatorUrls, 1);
    assert.equal(result.totals.issues, 0);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('SEO URL audit flags a non-SEO slug and canonical mismatch', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-seo-url-'));
  try {
    fs.writeFileSync(path.join(root, 'sitemap-en.xml'),
      '<urlset><url><loc>https://friendlycalculator.in/calculators/Loan_EMI.html</loc></url></urlset>');
    fs.mkdirSync(path.join(root, 'calculators'));
    fs.writeFileSync(path.join(root, 'calculators', 'Loan_EMI.html'),
      '<title>Loan EMI</title><link rel="canonical" href="https://friendlycalculator.in/old.html"><h1>Loan EMI</h1>');
    const result = auditSite(root);
    assert.ok(result.issues.some(issue => issue.type === 'non-seo-slug'));
    assert.ok(result.issues.some(issue => issue.type === 'canonical-mismatch'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
