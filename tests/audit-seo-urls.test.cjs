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
    fs.writeFileSync(path.join(root, '_redirects'), '/calculators/emi-calculator.html /calculators/loan-emi-calculator.html 301\n');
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
  try { assert.equal(auditSite(root).totals.issues, 0); }
  finally { fs.rmSync(root, { recursive: true, force: true }); }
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

test('same URL in separate sitemap files is coverage overlap, not an in-file duplicate', () => {
  const url = 'https://friendlycalculator.in/calculators/loan-emi-calculator.html';
  const root = fixture(`<title>Loan EMI</title><link rel="canonical" href="${url}"><h1>Loan EMI</h1>`);
  try {
    fs.writeFileSync(path.join(root, 'sitemap-fr.xml'), `<urlset><url><loc>${url}</loc></url></urlset>`);
    const result = auditSite(root);
    assert.equal(result.totals.sitemapUrlEntries, 2);
    assert.equal(result.totals.rootCalculatorUrlEntries, 2);
    assert.equal(result.totals.rootCalculatorUrls, 1);
    assert.equal(result.issues.filter(issue => issue.type === 'duplicate-sitemap-url').length, 0);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('repeated URL inside one sitemap file is flagged', () => {
  const url = 'https://friendlycalculator.in/calculators/loan-emi-calculator.html';
  const root = fixture(`<title>Loan EMI</title><link rel="canonical" href="${url}"><h1>Loan EMI</h1>`);
  try {
    fs.appendFileSync(path.join(root, 'sitemap-en.xml'), `<url><loc>${url}</loc></url>`);
    const result = auditSite(root);
    assert.equal(result.issues.filter(issue => issue.type === 'duplicate-sitemap-url').length, 1);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('existing redirect chains are reported as warnings, not blocking URL validation', () => {
  const root = fixture('<title>Loan EMI</title><link rel="canonical" href="https://friendlycalculator.in/calculators/loan-emi-calculator.html"><h1>Loan EMI</h1>');
  try {
    fs.writeFileSync(path.join(root, '_redirects'), '/calculators/ /calculator/ 301\n/calculator/ / 301\n');
    const result = auditSite(root);
    assert.equal(result.issues.length, 0);
    assert.equal(result.warnings.filter(item => item.type === 'redirect-chain').length, 1);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});



test('public calendar calculator pages have page-specific document titles', () => {
  const pages = [
    'bce-ce-year-difference-calculator.html',
    'hijri-gregorian-converter.html',
    'kali-yuga-year-calculator.html',
    'shaka-samvat-gregorian-converter.html',
    'vikram-samvat-gregorian-converter.html',
    'years-since-historical-event-calculator.html'
  ];
  for (const page of pages) {
    const html = fs.readFileSync(path.join(__dirname, '../calculators', page), 'utf8');
    const title = html.match(/<title>\s*([^<]+?)\s*<\/title>/i);
    assert.ok(title && title[1].trim(), page + ' should have a non-empty document title');
    assert.match(html, /<meta\s+property=["']og:title["']/i, page + ' should retain its social title');
  }
});

test('legacy singular calculator and partnership paths are listed in redirect rules', () => {
  const redirects = fs.readFileSync(path.join(__dirname, '../_redirects'), 'utf8');
  for (const [route, target] of [
    ['/calculator/emi-calculator.html', '/calculators/loan-emi-calculator.html'],
    ['/calculator/sip-calculator.html', '/calculators/sip-calculator.html'],
    ['/calculator/calculators/:splat', '/calculators/:splat'],
    ['/partner/', '/business/partnerships.html'],
    ['/calculator/partner.html', '/business/partnerships.html']
  ]) {
    assert.ok(redirects.split(/\r?\n/).some(line => line.trim().startsWith(route + ' ') && line.includes(target) && /\s301(?:\s|$)/.test(line)), 'Missing 301 redirect: ' + route);
  }
});
