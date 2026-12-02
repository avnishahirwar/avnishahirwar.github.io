const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const origin = 'https://friendlycalculator.in';
const index = fs.readFileSync(path.join(root, 'sitemap-index.xml'), 'utf8');
const robots = fs.readFileSync(path.join(root, 'robots.txt'), 'utf8');
const generator = fs.readFileSync(path.join(root, 'scripts', 'generate-locale-sitemaps.cjs'), 'utf8');

test('top-level sitemap index is valid and points to the canonical sitemap set', () => {
  assert.match(index, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(index, /<sitemapindex\s+xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  const urls = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  assert.deepEqual(urls, [
    `${origin}/sitemap.xml`,
    `${origin}/sitemap-locales.xml`,
    `${origin}/sitemap-uk-us.xml`,
    `${origin}/sitemap-architecture.xml`,
    `${origin}/sitemap-news.xml`,
    `${origin}/sitemap-newsroom.xml`
  ]);
  for (const url of urls) {
    const filename = new URL(url).pathname.slice(1);
    assert.ok(fs.existsSync(path.join(root, filename)), `Missing referenced sitemap: ${filename}`);
  }
});

test('robots declares the top-level sitemap index and keeps crawler policy public', () => {
  assert.match(robots, new RegExp(`Sitemap: ${origin.replace('.', '\\.')}/sitemap-index\\.xml`));
  assert.match(robots, /User-agent:\s*\*/i);
  assert.match(robots, /Allow:\s*\//i);
  assert.match(robots, /Disallow:\s*\/calculator\/admin\.html/i);
});

test('locale sitemap generator preserves the newsroom sitemap in the top-level index', () => {
  assert.ok(generator.includes("'sitemap-newsroom.xml'"), 'Generator must include the newsroom sitemap');
  assert.ok(generator.includes("length !== 6"), 'Generator must validate all six top-level sitemap entries');
  assert.ok(generator.includes("exactly six sitemap entries"), 'Generator error message must match the six-entry contract');
});

test('sitemap lastmod history parsers split actual Git log line endings', () => {
  const allPagesGenerator = fs.readFileSync(path.join(root, 'scripts', 'generate-sitemaps.cjs'), 'utf8');
  const localeGenerator = fs.readFileSync(path.join(root, 'scripts', 'generate-locale-sitemaps.cjs'), 'utf8');
  const expectedParser = 'history.split(/\\\\r?\\\\n/)';
  assert.ok(allPagesGenerator.includes(expectedParser), 'All-pages sitemap must split Git history into real lines');
  assert.ok(localeGenerator.includes(expectedParser), 'Locale sitemap must split Git history into real lines');
});
