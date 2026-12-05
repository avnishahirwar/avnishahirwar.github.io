const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const origin = 'https://friendlycalculator.in';
const index = fs.readFileSync(path.join(root, 'sitemap-index.xml'), 'utf8');
const localeIndex = fs.readFileSync(path.join(root, 'sitemap-locales.xml'), 'utf8');
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
const robots = fs.readFileSync(path.join(root, 'robots.txt'), 'utf8');
const generator = fs.readFileSync(path.join(root, 'scripts', 'generate-locale-sitemaps.cjs'), 'utf8');

test('top-level sitemap index directly lists URL-set files and never nests the locale index', () => {
  assert.match(index, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(index, /<sitemapindex\s+xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  const urls = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  const localeUrls = [...localeIndex.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(match => match[1]).filter(url => !url.endsWith('/sitemap-en.xml'));
  const expected = [
    origin + '/sitemap.xml',
    origin + '/sitemap-uk-us.xml',
    origin + '/sitemap-architecture.xml',
    origin + '/sitemap-news.xml',
    origin + '/sitemap-newsroom.xml',
    ...localeUrls
  ];
  assert.deepEqual(urls, expected);
  assert.ok(!urls.includes(origin + '/sitemap-locales.xml'), 'Root index must not reference a nested sitemap index.');
  assert.equal(new Set(urls).size, urls.length, 'Every sitemap URL must be unique.');
  for (const url of urls) {
    const filename = new URL(url).pathname.slice(1);
    const xml = fs.readFileSync(path.join(root, filename), 'utf8');
    assert.match(xml, /<urlset\b/, 'Referenced target must be a URL-set: ' + filename);
    assert.doesNotMatch(xml, /<sitemapindex\b/, 'Nested sitemap indexes are unsupported: ' + filename);
  }
  assert.match(localeIndex, /<sitemapindex\b/);
  assert.ok(localeUrls.length > 0, 'Locale index retains language URL-set children.');
});

test('canonical sitemap gives every public URL a valid lastmod date', () => {
  const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(match => match[1]);
  assert.ok(entries.length > 0, 'canonical sitemap contains URL entries');
  for (const entry of entries) {
    assert.match(entry, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/, 'every canonical URL has an ISO date last modified');
  }
});

test('robots declares the top-level sitemap index and keeps crawler policy public', () => {
  assert.match(robots, new RegExp(`Sitemap: ${origin.replace('.', '\\.')}/sitemap-index\\.xml`));
  assert.doesNotMatch(robots, /Sitemap:\s*https:\/\/friendlycalculator\.in\/sitemap-locales\.xml/i, 'robots.txt must not submit a nested sitemap index');
  assert.match(robots, /User-agent:\s*\*/i);
  assert.match(robots, /Allow:\s*\//i);
  assert.match(robots, /Disallow:\s*\/calculator\/admin\.html/i);
});

test('locale sitemap generator publishes direct URL sets and rejects nested sitemap indexes', () => {
  assert.ok(generator.includes("'sitemap-newsroom.xml'"), 'Generator must include the newsroom sitemap');
  assert.ok(generator.includes('...localeSitemapFiles'), 'Generator must list locale URL sets directly.');
  assert.ok(generator.includes('must not reference a nested sitemap index'), 'Generator must reject nested sitemap indexes.');
  assert.ok(generator.includes("file !== 'sitemap-en.xml'"), 'Generator must avoid duplicating the English sitemap.');
});

test('locale sitemap generator --check accepts the generated flat index', () => {
  execFileSync(process.execPath, [path.join(root, 'scripts', 'generate-locale-sitemaps.cjs'), '--check'], {
    cwd: root,
    stdio: 'pipe',
    timeout: 120000
  });
});
