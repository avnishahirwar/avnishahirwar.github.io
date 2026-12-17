'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { auditSite } = require('../scripts/audit-seo-urls.cjs');

function fixture(pages, sitemapFiles = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-seo-all-pages-'));
  for (const [relative, html] of Object.entries(pages)) {
    const file = path.join(root, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
  }
  const entries = Object.keys(pages).map(relative => {
    if (relative === 'index.html') return 'https://friendlycalculator.in/';
    return 'https://friendlycalculator.in/' + relative.replace(/index\.html$/, '');
  });
  const defaultXml = '<urlset>' + entries.map(url => '<url><loc>' + url + '</loc></url>').join('') + '</urlset>';
  fs.writeFileSync(path.join(root, 'sitemap.xml'), defaultXml);
  for (const [name, xml] of Object.entries(sitemapFiles)) fs.writeFileSync(path.join(root, name), xml);
  return root;
}
function cleanPage(url, title, language = 'en') {
  return '<!doctype html><html lang="' + language + '"><head>' +
    '<title>' + title + '</title>' +
    '<meta name="description" content="A practical page description with a clear explanation and useful details for visitors.">' +
    '<meta name="robots" content="index,follow">' +
    '<link rel="canonical" href="' + url + '">' +
    '<meta property="og:title" content="' + title + '">' +
    '<meta property="og:description" content="A useful social preview description.">' +
    '<meta name="twitter:card" content="summary_large_image">' +
    '<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage"}</script>' +
    '</head><body><main><h1>' + title + '</h1><p>Useful, page-specific content for visitors.</p></main></body></html>';
}

test('all-page audit checks root, localized, blog and news sitemap URLs', () => {
  const pages = {
    'index.html': cleanPage('https://friendlycalculator.in/', 'Friendly Calculator Home'),
    'hi/calculators/basic-calculator.html': cleanPage('https://friendlycalculator.in/hi/calculators/basic-calculator.html', 'मूल कैलकुलेटर', 'hi'),
    'blog/how-to-use-calculators.html': cleanPage('https://friendlycalculator.in/blog/how-to-use-calculators.html', 'How to Use Calculators'),
    'news/index.html': cleanPage('https://friendlycalculator.in/news/', 'Friendly Calculator News')
  };
  const root = fixture(pages);
  try {
    const result = auditSite(root);
    assert.equal(result.totals.sitemapUrlEntries, 4);
    assert.equal(result.totals.pagesAudited, 4);
    assert.equal(result.totals.issues, 0);
    assert.equal(result.byLocale.hi, 1);
    assert.equal(result.byLocale.en, 3);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('all-page audit follows the submitted sitemap index and ignores unreferenced legacy files', () => {
  const pages = {
    'index.html': cleanPage('https://friendlycalculator.in/', 'Friendly Calculator Home'),
    'hi/calculators/basic-calculator.html': cleanPage('https://friendlycalculator.in/hi/calculators/basic-calculator.html', 'मूल कैलकुलेटर', 'hi'),
    'blog/example.html': cleanPage('https://friendlycalculator.in/blog/example.html', 'Calculator Guide Example')
  };
  const root = fixture(pages);
  try {
    fs.writeFileSync(path.join(root, 'sitemap-legacy.xml'),
      '<urlset><url><loc>https://friendlycalculator.in/legacy-not-submitted.html</loc></url></urlset>');
    fs.writeFileSync(path.join(root, 'sitemap-index.xml'),
      '<sitemapindex><sitemap><loc>https://friendlycalculator.in/sitemap.xml</loc></sitemap>' +
      '<sitemap><loc>https://friendlycalculator.in/sitemap-locales.xml</loc></sitemap></sitemapindex>');
    fs.writeFileSync(path.join(root, 'sitemap-locales.xml'),
      '<sitemapindex><sitemap><loc>https://friendlycalculator.in/sitemap-hi.xml</loc></sitemap></sitemapindex>');
    fs.writeFileSync(path.join(root, 'sitemap-hi.xml'),
      '<urlset><url><loc>https://friendlycalculator.in/hi/calculators/basic-calculator.html</loc></url></urlset>');
    const result = auditSite(root);
    assert.equal(result.totals.pagesAudited, 3);
    assert.ok(!result.pages.some(page => page.url.endsWith('/legacy-not-submitted.html')));
    assert.ok(result.pages.some(page => page.url.endsWith('/hi/calculators/basic-calculator.html')));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('all-page audit flags sitemap entries whose local file is missing', () => {
  const root = fixture({ 'index.html': cleanPage('https://friendlycalculator.in/', 'Homepage') });
  try {
    fs.writeFileSync(path.join(root, 'sitemap-news.xml'), '<urlset><url><loc>https://friendlycalculator.in/news/missing-story.html</loc></url></urlset>');
    const result = auditSite(root);
    assert.ok(result.issues.some(issue => issue.type === 'missing-local-file' && issue.url.endsWith('/news/missing-story.html')));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('all-page audit flags noindex URLs in a sitemap', () => {
  const url = 'https://friendlycalculator.in/hi/calculators/basic-calculator.html';
  const html = cleanPage(url, 'मूल कैलकुलेटर', 'hi').replace('index,follow', 'noindex,follow');
  const root = fixture({ 'index.html': cleanPage('https://friendlycalculator.in/', 'Homepage'), 'hi/calculators/basic-calculator.html': html });
  try {
    const result = auditSite(root);
    assert.ok(result.issues.some(issue => issue.type === 'noindex-page-in-sitemap' && issue.url === url));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('all-page audit flags missing description, H1, and canonical mismatch', () => {
  const url = 'https://friendlycalculator.in/blog/example.html';
  const html = '<html lang="en"><head><title>Example page title</title><meta name="description" content=""><link rel="canonical" href="https://friendlycalculator.in/old.html"></head><body><main>No heading</main></body></html>';
  const root = fixture({ 'index.html': cleanPage('https://friendlycalculator.in/', 'Homepage'), 'blog/example.html': html });
  try {
    const result = auditSite(root);
    assert.ok(result.issues.some(issue => issue.type === 'missing-meta-description' && issue.url === url));
    assert.ok(result.issues.some(issue => issue.type === 'missing-h1' && issue.url === url));
    assert.ok(result.issues.some(issue => issue.type === 'canonical-mismatch' && issue.url === url));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('all-page audit flags non-production hosts in a sitemap', () => {
  const root = fixture({ 'index.html': cleanPage('https://friendlycalculator.in/', 'Homepage') });
  try {
    fs.appendFileSync(path.join(root, 'sitemap.xml'),
      '<url><loc>https://external.example/unrelated.html</loc></url>');
    const result = auditSite(root);
    assert.ok(result.issues.some(issue => issue.type === 'off-origin-url' && issue.url === 'https://external.example/unrelated.html'));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('redirect chains are reported as warnings without blocking canonical URL validation', () => {
  const root = fixture({ 'index.html': cleanPage('https://friendlycalculator.in/', 'Homepage') });
  try {
    fs.writeFileSync(path.join(root, '_redirects'), '/old-one /old-two 301\n/old-two / 301\n');
    const result = auditSite(root);
    assert.ok(result.warnings.some(item => item.type === 'redirect-chain'));
    assert.equal(result.issues.filter(item => item.type === 'duplicate-redirect-source').length, 0);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('duplicate redirect sources are reported as issues', () => {
  const root = fixture({ 'index.html': cleanPage('https://friendlycalculator.in/', 'Homepage') });
  try {
    fs.writeFileSync(path.join(root, '_redirects'), '/old-one / 301\n/old-one /old-two 301\n');
    const result = auditSite(root);
    assert.ok(result.issues.some(item => item.type === 'duplicate-redirect-source'));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('same URL in separate sitemap files is audited once without an in-file duplicate error', () => {
  const root = fixture({ 'index.html': cleanPage('https://friendlycalculator.in/', 'Homepage') }, {
    'sitemap-copy.xml': '<urlset><url><loc>https://friendlycalculator.in/</loc></url></urlset>'
  });
  try {
    const result = auditSite(root);
    assert.equal(result.issues.filter(issue => issue.type === 'duplicate-sitemap-url').length, 0);
    assert.equal(result.totals.pagesAudited, 1);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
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
