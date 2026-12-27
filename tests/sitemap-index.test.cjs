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
    `https://friendlycalculator.in/sitemap-newsroom.xml`,
    `https://friendlycalculator.in/sitemap-additions.xml`
  ];
  assert.deepEqual(urls.slice(0, expectedBase.length), expectedBase);
  assert.ok(urls.length > expectedBase.length, 'Root index includes individual locale URL-set files.');
  assert.ok(!urls.includes(`https://friendlycalculator.in/sitemap-locales.xml`), 'Root index must not include a nested sitemap index.');
  const localeIndex = fs.readFileSync(path.join(root, 'sitemap-locales.xml'), 'utf8');
  assert.match(localeIndex, /<sitemapindex\b/, 'Legacy locale index remains available.');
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

test('sitemap generation preserves historical lastmod values on shallow checkouts', () => {
  const sitemapGenerator = fs.readFileSync(path.join(root, 'scripts', 'generate-sitemaps.cjs'), 'utf8');
  assert.match(sitemapGenerator, /function isShallowGitCheckout\\(\\)/);
  assert.match(sitemapGenerator, /if \\(isShallowGitCheckout\\(\\)\\) return lastmodByFile;/);
  assert.match(sitemapGenerator, /function loadLastmodByLoc\\(\\)/);
  assert.match(sitemapGenerator, /loadLastmodByLoc\\(\\)\\.get\\(loc\\)/);
});

test('UK and US sitemap includes the Scotland and Wales property-tax editions', () => {
  const ukUsSitemap = fs.readFileSync(path.join(root, 'sitemap-uk-us.xml'), 'utf8');
  const urls = [...ukUsSitemap.matchAll(/<loc>([^<]+)<\\/loc>/g)].map(match => match[1]);
  assert.ok(urls.includes('https://friendlycalculator.in/international/scotland-lbtt-calculator.html'));
  assert.ok(urls.includes('https://friendlycalculator.in/international/wales-ltt-calculator.html'));
  assert.equal(urls.length, new Set(urls).size, 'UK/US sitemap URLs are unique');
});

test('robots declares the top-level sitemap index and keeps crawler policy public', () => {
  assert.match(robots, new RegExp(`Sitemap: ${origin.replace('.', '\\.')}/sitemap-index\\.xml`));
  assert.match(robots, /User-agent:\s*\*/i);
  assert.match(robots, /Allow:\s*\//i);
  assert.match(robots, /Disallow:\s*\/calculator\/admin\.html/i);
});

test('robots sitemap source does not advertise obsolete or nested sitemap files', () => {
  const source = fs.readFileSync(path.join(root, 'robots-sitemap-lines.txt'), 'utf8');
  for (const text of [robots, source]) {
    assert.match(text, /Sitemap: https:\/\/friendlycalculator\.in\/sitemap-index\.xml/);
    assert.doesNotMatch(text, /sitemap-urls-1\.xml|sitemap-locales\.xml/);
  }
});

test('locale sitemap generator flattens locale URL sets into the root index', () => {
  assert.ok(generator.includes("'sitemap-newsroom.xml'"), 'Generator must include the newsroom sitemap');
  assert.ok(generator.includes('buildNewsSitemap'), 'Generator must determine News sitemap eligibility from the rolling 48-hour window');
  assert.ok(generator.includes('...localeSitemapFiles'), 'Generator must list locale URL sets directly.');
  assert.ok(generator.includes('must not reference a nested sitemap index'), 'Generator must reject nested sitemap index references.');
  assert.doesNotMatch(robots, /Sitemap: https:\/\/friendlycalculator\.in\/sitemap-locales\.xml/);
});
