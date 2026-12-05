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
  const localeFiles = fs.readdirSync(root)
    .filter(file => /^sitemap-[a-z]{2,3}\.xml$/.test(file) && file !== 'sitemap-en.xml')
    .sort();
  const expectedFiles = [
    'sitemap.xml',
    ...(hasRecentNews ? ['sitemap-news.xml'] : []),
    ...localeFiles
  ];
  const expectedUrls = expectedFiles.map(file => origin + '/' + file);
  assert.deepEqual(urls, expectedUrls);
  assert.equal(new Set(urls).size, urls.length, 'Sitemap index must not repeat child sitemap URLs.');
  assert.ok(!urls.includes(origin + '/sitemap-en.xml'), 'The root sitemap already covers English canonical URLs.');
  assert.ok(!urls.includes(origin + '/sitemap-uk-us.xml'), 'Country subset sitemap is redundant with the root sitemap.');
  assert.ok(!urls.includes(origin + '/sitemap-architecture.xml'), 'Architecture subset sitemap is redundant with the root sitemap.');
  assert.ok(!urls.includes(origin + '/sitemap-newsroom.xml'), 'Newsroom URL set duplicates pages in the root sitemap.');
  const seenUrls = new Set();
  for (const file of expectedFiles.filter(file => file !== 'sitemap-news.xml')) {
    const child = fs.readFileSync(path.join(root, file), 'utf8');
    assert.match(child, /<urlset\b/, file + ' must be a URL set, not an index.');
    for (const match of child.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      assert.ok(!seenUrls.has(match[1]), 'Duplicate URL across indexed sitemaps: ' + match[1]);
      seenUrls.add(match[1]);
    }
  }
  const englishSitemap = fs.readFileSync(path.join(root, 'sitemap-en.xml'), 'utf8');
  assert.doesNotMatch(englishSitemap, /google09d3278d6d57b1a4\.html/, 'Google verification file must not be listed.');
  const localeIndex = fs.readFileSync(path.join(root, 'sitemap-locales.xml'), 'utf8');
  assert.doesNotMatch(localeIndex, /sitemap-en\.xml/, 'Locale-only index must not repeat the English sitemap.');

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

test('robots declares the top-level sitemap index and keeps crawler policy public', () => {
  assert.match(robots, new RegExp(`Sitemap: ${origin.replace('.', '\.')}/sitemap-index\.xml`));
  assert.match(robots, /User-agent:\s*\*/i);
  assert.match(robots, /Allow:\s*\//i);
  assert.match(robots, /Disallow:\s*\/calculator\/admin\.html/i);
});

test('locale sitemap generator flattens locale URL sets into the root index', () => {
  assert.ok(generator.includes("file !== 'sitemap-en.xml'"), 'Generator must leave English canonical URLs to sitemap.xml.');
  assert.ok(generator.includes("'google09d3278d6d57b1a4.html'"), 'Generator must exclude Google verification HTML from locale sitemaps.');
  assert.ok(generator.includes('buildNewsSitemap'), 'Generator must determine News sitemap eligibility from the rolling 48-hour window');
  assert.ok(generator.includes('...localeSitemapFiles'), 'Generator must list locale URL sets directly.');
  assert.ok(generator.includes('must not reference a nested sitemap index'), 'Generator must reject nested sitemap index references.');
  assert.doesNotMatch(robots, /Sitemap: https:\/\/friendlycalculator\.in\/sitemap-locales\.xml/);
});
