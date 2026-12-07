const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const origin = 'https://friendlycalculator.in';
const index = fs.readFileSync(path.join(root, 'sitemap-index.xml'), 'utf8');
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
const robots = fs.readFileSync(path.join(root, 'robots.txt'), 'utf8');
const generator = fs.readFileSync(path.join(root, 'scripts', 'generate-locale-sitemaps.cjs'), 'utf8');
const { buildNewsSitemap } = require('../scripts/generate-news-sitemap.cjs');
const hasRecentNews = buildNewsSitemap({ root }).entries.length > 0;

test('top-level sitemap index is valid and points to the canonical sitemap set', () => {
  assert.match(index, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(index, /<sitemapindex\s+xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  const urls = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  const expectedBase = [
    `https://friendlycalculator.in/sitemap.xml`,
    `https://friendlycalculator.in/sitemap-uk-us.xml`,
    `https://friendlycalculator.in/sitemap-architecture.xml`,
    ...(hasRecentNews ? [`https://friendlycalculator.in/sitemap-news.xml`] : []),
    `https://friendlycalculator.in/sitemap-newsroom.xml`
  ];
  assert.deepEqual(urls.slice(0, expectedBase.length), expectedBase);
  assert.ok(urls.length > expectedBase.length, 'Root index includes individual locale URL-set files.');
  assert.ok(!urls.includes(`https://friendlycalculator.in/sitemap-locales.xml`), 'Root index must not include a nested sitemap index.');
  const localeIndex = fs.readFileSync(path.join(root, 'sitemap-locales.xml'), 'utf8');
  assert.ok(generator.includes("outputs.set('sitemap-locales.xml'"), 'Generator must write the legacy locale index separately');
  assert.ok(fs.existsSync(path.join(root, 'sitemap-locales.xml')), 'Legacy locale index remains available');
  for (const url of urls) {
    const filename = new URL(url).pathname.slice(1);
    assert.ok(fs.existsSync(path.join(root, filename)), `Missing referenced sitemap: ${filename}`);
  }
});

test('canonical sitemap gives every public URL a valid lastmod date', () => {
  const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(match => match[1]);
  assert.ok(entries.length > 0, 'canonical sitemap contains URL entries');
  for (const entry of entries) {
    assert.match(entry, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/, 'every canonical URL has an ISO date last modified');
  }
});

test('robots declares the top-level sitemap index and keeps crawler policy public', () => {
  assert.match(robots, new RegExp(`Sitemap: ${origin.replace('.', '\.')}/sitemap-index\.xml`));
  assert.match(robots, /User-agent:\s*\*/i);
  assert.match(robots, /Allow:\s*\//i);
  assert.match(robots, /Disallow:\s*\/calculator\/admin\.html/i);
});

test('locale sitemap generator flattens generated locale URL sets into the root index', () => {
  assert.ok(generator.includes('const localeSitemapFiles = [...outputs.keys()]'), 'Generator must collect generated locale URL-set files');
  assert.ok(generator.includes('const topLevelFiles = topLevelSitemapFiles(localeSitemapFiles);'), 'Generator must select top-level URL-set files');
  assert.ok(generator.includes('const topLevelEntries = topLevelFiles.map(file =>'), 'Generator must create direct root-index entries for each locale URL set');
  assert.ok(generator.includes("outputs.set('sitemap-locales.xml'"), 'Generator must write the legacy locale index separately');
  assert.ok(generator.includes("outputs.set('sitemap-index.xml'"), 'Generator must write the canonical root sitemap index');
  assert.ok(generator.includes("if (topIndex.includes(ORIGIN + '/sitemap-locales.xml'))"), 'Generator must reject a nested locale sitemap index');
  assert.doesNotMatch(index, /sitemap-locales\.xml/, 'Root index must not reference a nested sitemap index');
  assert.match(fs.readFileSync(path.join(root, 'sitemap-locales.xml'), 'utf8'), /<sitemapindex\\b/, 'Legacy locale index remains available');
});
