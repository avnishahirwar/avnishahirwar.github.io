'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { auditSite } = require('../scripts/audit-seo-urls.cjs');

function fixture(html, slug = 'loan-emi-calculator') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-seo-url-'));
  fs.writeFileSync(path.join(root, 'sitemap-en.xml'),
    `<?xml version="1.0"?><urlset><url><loc>https://friendlycalculator.in/calculators/${slug}.html</loc></url></urlset>`);
  fs.mkdirSync(path.join(root, 'calculators'));
  fs.writeFileSync(path.join(root, 'calculators', `${slug}.html`), html);
  return root;
}

test('SEO URL audit accepts clean canonical calculator routes and 301 aliases', () => {
  const url = 'https://friendlycalculator.in/calculators/loan-emi-calculator.html';
  const root = fixture(`<html><head><title>Loan EMI Calculator</title><link rel="canonical" href="${url}"></head><body><h1>Loan EMI Calculator</h1></body></html>`);
  try {
    fs.writeFileSync(path.join(root, '_redirects'),
      '/calculators/emi-calculator.html /calculators/loan-emi-calculator.html 301\\n');
    const result = auditSite(root);
    assert.equal(result.totals.rootCalculatorUrls, 1);
    assert.equal(result.totals.issues, 0);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('SEO URL audit flags a non-SEO slug and canonical mismatch', () => {
  const root = fixture('<title>Loan EMI</title><link rel="canonical" href="https://friendlycalculator.in/old.html"><h1>Loan EMI</h1>', 'Loan_EMI');
  try {
    const result = auditSite(root);
    assert.ok(result.issues.some(issue => issue.type === 'non-seo-slug'));
    assert.ok(result.issues.some(issue => issue.type === 'canonical-mismatch'));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('SEO URL audit accepts canonical link attributes in either order', () => {
  const url = 'https://friendlycalculator.in/calculators/loan-emi-calculator.html';
  const root = fixture(`<title>Loan EMI</title><link href="${url}" rel="canonical"><h1>Loan EMI</h1>`);
  try {
    const result = auditSite(root);
    assert.equal(result.totals.issues, 0);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('SEO URL audit flags empty title and H1 content', () => {
  const url = 'https://friendlycalculator.in/calculators/loan-emi-calculator.html';
  const root = fixture(`<title> </title><link rel="canonical" href="${url}"><h1><span></span></h1>`);
  try {
    const result = auditSite(root);
    assert.ok(result.issues.some(issue => issue.type === 'missing-title'));
    assert.ok(result.issues.some(issue => issue.type === 'missing-h1'));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
