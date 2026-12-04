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

test('canonical sitemap gives every public URL a valid lastmod date', () => {
  const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(match => match[1]);
  assert.ok(entries.length > 0, 'canonical sitemap contains URL entries');
  for (const entry of entries) {
    assert.match(entry, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/, 'every canonical URL has an ISO date last modified');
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


const siteDirectoryWorkflow = fs.readFileSync(path.join(root, '.github', 'workflows', 'generate-site-directory.yml'), 'utf8');

test('site directory workflow fetches full Git history for accurate per-page sitemap lastmod', () => {
  const checkoutCount = (siteDirectoryWorkflow.match(/uses: actions\\/checkout@v4/g) || []).length;
  const fullHistoryCount = (siteDirectoryWorkflow.match(/fetch-depth:\\s*0/g) || []).length;
  assert.equal(checkoutCount, 2, 'Expected one checkout in validate and one in generate');
  assert.equal(fullHistoryCount, checkoutCount, 'Every checkout must fetch full Git history because sitemap lastmod is Git-derived');
});
