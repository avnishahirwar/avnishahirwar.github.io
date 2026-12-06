'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { audit, conceptPath } = require('../scripts/audit-indexable-seo.cjs');

function write(root, relative, content) {
  const file = path.join(root, relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}
function page({ lang = 'en', canonical, title, description, h1, extraHead = '', body = '' }) {
  return '<!doctype html><html lang="' + lang + '"><head><meta charset="utf-8">' +
    '<title>' + title + '</title><meta name="description" content="' + description + '">' +
    '<link rel="canonical" href="' + canonical + '">' + extraHead +
    '</head><body><main><h1>' + h1 + '</h1>' + body + '</main></body></html>';
}

test('sitewide audit distinguishes indexable pages, noindex routes and verified reciprocal locale pairs', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-indexable-seo-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  write(root, 'config/language-catalogue.json', JSON.stringify({
    defaultLocale: 'en', locales: [{ code: 'en' }, { code: 'hi' }]
  }));
  write(root, 'index.html', page({
    lang: 'en',
    canonical: 'https://friendlycalculator.in/',
    title: 'Friendly Calculator Home',
    description: 'Free calculators for everyday planning and clear calculations.',
    h1: 'Friendly Calculator',
    extraHead: '<link rel="alternate" hreflang="hi" href="https://friendlycalculator.in/hi/"><link rel="alternate" hreflang="x-default" href="https://friendlycalculator.in/">'
  }));
  write(root, 'hi/index.html', page({
    lang: 'hi',
    canonical: 'https://friendlycalculator.in/hi/',
    title: 'मुफ़्त कैलकुलेटर',
    description: 'रोज़मर्रा की गणना के लिए मुफ़्त कैलकुलेटर।',
    h1: 'मुफ़्त कैलकुलेटर',
    extraHead: '<link rel="alternate" hreflang="en" href="https://friendlycalculator.in/"><link rel="alternate" hreflang="x-default" href="https://friendlycalculator.in/">'
  }));
  write(root, 'calculators/solar-panel-size-calculator.html', page({
    canonical: 'https://friendlycalculator.in/calculators/solar-panel-size-calculator.html',
    title: 'Solar Panel Size Calculator',
    description: 'Estimate solar panel size using daily energy use, sunlight hours and system losses.',
    h1: 'Solar Panel Size Calculator',
    extraHead: '<script type="application/ld+json">{"@context":"https://schema.org","@type":"SoftwareApplication"}</script>',
    body: '<p>Formula: required watts = daily use divided by peak sun hours and system efficiency.</p><h2>Assumptions</h2><p>Assumes typical sunlight and excludes shading.</p><h2>Worked example</h2><p>Example: 10 kWh per day at 5 sun hours.</p><a href="/calculators/solar-panel-sizing-calculator.html">Related solar calculator</a><a href="/missing-calculator.html">Broken example link</a>'
  }));
  write(root, 'calculators/solar-panel-sizing-calculator.html', page({
    canonical: 'https://friendlycalculator.in/calculators/solar-panel-sizing-calculator.html',
    title: 'Solar Panel Sizing Calculator',
    description: 'Estimate solar panel size using daily energy use, sunlight hours and system losses.',
    h1: 'Solar Panel Size Calculator',
    extraHead: '<script type="application/ld+json">{"@context":"https://schema.org","@type":"SoftwareApplication"}</script>',
    body: '<p>Formula: required watts = daily use divided by peak sun hours and system efficiency.</p><h2>Assumptions</h2><p>Assumes typical sunlight and excludes shading.</p><h2>Worked example</h2><p>Example: 10 kWh per day at 5 sun hours.</p><a href="/calculators/solar-panel-size-calculator.html">Related solar calculator</a>'
  }));
  write(root, 'draft.html', '<html lang="en"><head><meta name="robots" content="noindex,follow"><link rel="canonical" href="https://friendlycalculator.in/draft.html"></head><body><h1>Draft</h1></body></html>');
  write(root, 'sitemap.xml', '<?xml version="1.0"?><urlset>' +
    ['https://friendlycalculator.in/','https://friendlycalculator.in/hi/','https://friendlycalculator.in/calculators/solar-panel-size-calculator.html','https://friendlycalculator.in/calculators/solar-panel-sizing-calculator.html']
      .map(url => '<url><loc>' + url + '</loc></url>').join('') + '</urlset>');
  write(root, 'assets/calculator-search-index.json', JSON.stringify([
    { name: 'Solar Panel Size Calculator', url: '/calculators/solar-panel-size-calculator.html' },
    { name: 'Solar Panel Sizing Calculator', url: '/calculators/solar-panel-sizing-calculator.html' }
  ]));

  const report = audit(root);
  assert.equal(report.totals.noindexPagesExcluded, 1);
  assert.equal(report.totals.selfCanonicalIndexablePages, 4);
  assert.equal(report.totals.hreflangVerifiedReciprocalLinks, 2);
  assert.equal(report.totals.xDefaultLinksExamined, 2);
  assert.equal(report.totals.xDefaultVerifiedLinks, 2);
  assert.equal(report.totals.sitemapMissingFiles, 0);
  assert.equal(report.totals.calculatorPagesMissingFromSearchIndex, 0);
  assert.ok(report.totals.brokenInternalLinks >= 1);
  assert.ok(report.totals.duplicateCalculatorH1Groups >= 1);
  assert.ok(report.totals.nearDuplicateCalculatorPairs >= 1);
  assert.equal(report.totals.invalidJsonLd, 0);
});

test('hreflang concept path comparison only treats locale-prefixed equivalents as the same route', () => {
  const locales = new Set(['hi', 'fr']);
  assert.equal(conceptPath('https://friendlycalculator.in/calculators/emi-calculator.html', locales),
    conceptPath('https://friendlycalculator.in/hi/calculators/emi-calculator.html', locales));
  assert.notEqual(conceptPath('https://friendlycalculator.in/calculators/emi-calculator.html', locales),
    conceptPath('https://friendlycalculator.in/hi/calculators/personal-loan-calculator.html', locales));
});

test('reciprocal hreflang does not certify pages with identical visible English copy', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-untranslated-hreflang-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  write(root, 'config/language-catalogue.json', JSON.stringify({
    defaultLocale: 'en', locales: [{ code: 'en' }, { code: 'hi' }]
  }));
  const sameIntro = '<p>This calculator estimates a result using the same published method and assumptions for every visitor.</p>';
  write(root, 'index.html', page({
    lang: 'en', canonical: 'https://friendlycalculator.in/', title: 'Savings Calculator',
    description: 'Estimate savings growth with a clear calculation method.', h1: 'Savings Calculator',
    extraHead: '<link rel="alternate" hreflang="hi" href="https://friendlycalculator.in/hi/">',
    body: sameIntro
  }));
  write(root, 'hi/index.html', page({
    lang: 'hi', canonical: 'https://friendlycalculator.in/hi/', title: 'Savings Calculator',
    description: 'Estimate savings growth with a clear calculation method.', h1: 'Savings Calculator',
    extraHead: '<link rel="alternate" hreflang="en" href="https://friendlycalculator.in/">',
    body: sameIntro
  }));
  const report = audit(root);
  assert.equal(report.totals.hreflangVerifiedReciprocalLinks, 0);
  assert.equal(report.totals.hreflangUntranslatedContentMatches, 2);
  assert.equal(report.samples.hreflangIssues.filter(item => item.type === 'untranslated-visible-copy').length, 2);
});

test('broken-link inventory retains every occurrence beyond the first 500', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-broken-link-inventory-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  write(root, 'index.html', page({
    lang: 'en', canonical: 'https://friendlycalculator.in/', title: 'Link Inventory',
    description: 'A page used to verify the complete broken link inventory.', h1: 'Link Inventory',
    body: Array.from({ length: 501 }, (_, index) => '<a href="/missing-' + index + '.html">Missing link ' + index + '</a>').join('')
  }));
  const report = audit(root);
  assert.equal(report.totals.brokenInternalLinks, 501);
  assert.equal(report.samples.brokenInternalLinks.length, 501);
});

test('audit flags non-canonical sitemap locs instead of normalizing them to the same file', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-canonical-sitemap-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  write(root, 'config/language-catalogue.json', JSON.stringify({ defaultLocale: 'en', locales: [{ code: 'en' }, { code: 'hi' }] }));
  write(root, 'hi/index.html', page({
    lang: 'hi', canonical: 'https://friendlycalculator.in/hi/index.html',
    title: 'Hindi Home', description: 'Hindi homepage description.', h1: 'हिंदी होमपेज'
  }));
  write(root, 'sitemap-hi.xml', '<urlset><url><loc>https://friendlycalculator.in/hi/</loc></url></urlset>');
  const report = audit(root);
  assert.equal(report.totals.sitemapNonCanonicalTargets, 1);
  assert.equal(report.totals.indexablePagesMissingFromSitemap, 1);
});

test('audit distinguishes unpublished search entries from published calculator pages missing in search', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-search-catalogue-parity-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  write(root, 'config/language-catalogue.json', JSON.stringify({ defaultLocale: 'en', locales: [{ code: 'en' }] }));
  write(root, 'calculators/published-tool.html', page({
    canonical: 'https://friendlycalculator.in/calculators/published-tool.html',
    title: 'Published Tool', description: 'A published calculator tool.', h1: 'Published Tool'
  }));
  write(root, 'calculators/missing-from-search.html', page({
    canonical: 'https://friendlycalculator.in/calculators/missing-from-search.html',
    title: 'Missing Search Tool', description: 'A published calculator missing from search.', h1: 'Missing Search Tool'
  }));
  write(root, 'calculators/noindex-draft.html', '<html lang="en"><head><meta name="robots" content="noindex,follow"><link rel="canonical" href="https://friendlycalculator.in/calculators/noindex-draft.html"></head><body><h1>Draft Tool</h1></body></html>');
  write(root, 'assets/calculator-search-index.json', JSON.stringify([
    {name:'Published Tool',url:'/calculators/published-tool.html'},
    {name:'Draft Tool',url:'/calculators/noindex-draft.html'}
  ]));
  const report = audit(root);
  assert.equal(report.totals.searchIndexEntriesNotInPublishedCatalogue, 1);
  assert.equal(report.totals.publishedCalculatorPagesMissingFromSearchIndex, 1);
  assert.equal(report.samples.searchIndexNonPublishedEntries[0].reason, 'noindex-non-thin');
  assert.deepEqual(report.samples.publishedCalculatorPagesMissingFromSearchIndex, ['calculators/missing-from-search.html']);
});
