'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { buildNewsSitemap, MAX_AGE_MS } = require('../scripts/generate-news-sitemap.cjs');

const ROOT = path.resolve(__dirname, '..');
const NEWS = path.join(ROOT, 'news');

function readArticle(name) {
  return fs.readFileSync(path.join(NEWS, name), 'utf8');
}

function getNewsArticle(html) {
  const match = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(item => JSON.parse(item[1]))
    .find(value => value && value['@type'] === 'NewsArticle');
  return match || null;
}

test('News hub has one canonical route and links each dedicated article', () => {
  const hub = readArticle('index.html');
  assert.match(hub, /<title>Finance, Tax &amp; Business News \| Friendly Calculator<\/title>/);
  assert.match(hub, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/news\/">/);
  assert.match(hub, /<h1>Finance, Tax &amp; Business News<\/h1>/);
  assert.match(hub, /href="\/news\/upi-merchant-fee-framework-explained\.html"/);
  assert.match(hub, /href="\/news\/income-tax-act-2025-what-changed\.html"/);
});

test('News articles expose matching visible headlines, bylines, timestamps and NewsArticle metadata', () => {
  const articles = [
  assert.ok(xml.includes('<loc>https://friendlycalculator.in/news/rbi-daily-crr-maintenance-90-percent-december-2026.html</loc>'));
    'upi-merchant-fee-framework-explained.html',
    'income-tax-act-2025-what-changed.html',
  ];
  for (const file of articles) {
    const html = readArticle(file);
    const article = getNewsArticle(html);
    assert.ok(article, file + ' must have NewsArticle JSON-LD');
    assert.match(html, /<meta name="robots" content="index,follow,max-image-preview:large">/);
    assert.ok(article.mainEntityOfPage?.['@id']?.endsWith('/news/' + file));
    assert.ok(article.headline && article.headline.length <= 110, file + ' headline must be present and within Google News headline guidance');
    assert.ok(article.datePublished && Number.isFinite(Date.parse(article.datePublished)));
    assert.equal(article.datePublished, article.dateModified, 'A newly published article should not imply a later edit');
    assert.ok(article.author?.name === 'Avnish Ahirwar');
    assert.ok(article.author?.url);
    assert.ok(article.publisher?.name === 'Friendly Calculator');
    assert.ok(html.includes('By Avnish Ahirwar'));
    assert.ok(html.includes('datetime="' + article.datePublished + '"'));
    assert.ok(html.includes(article.headline), file + ' visible headline should match structured data');
    assert.ok(html.includes('https://rbi.org.in/') || html.includes('https://www.pib.gov.in/') || html.includes('https://www.incometaxindia.gov.in/'), file + ' must cite an official primary source');
  }
});

test('News sitemap includes only valid NewsArticle URLs published within the last 48 hours', () => {
  const now = new Date('2026-12-02T00:50:00Z');
  const { xml, entries } = buildNewsSitemap({ root: ROOT, now });
  assert.equal(entries.length, 3);
  assert.match(xml, /xmlns:news="http:\/\/www\.google\.com\/schemas\/sitemap-news\/0\.9"/);
  assert.match(xml, /<news:name>Friendly Calculator<\/news:name>/);
  assert.match(xml, /<news:language>en<\/news:language>/);
  assert.match(xml, /<news:publication_date>2026-12-02T06:06:00\+05:30<\/news:publication_date>/);
  assert.match(xml, /<news:title>RBI Cuts Daily CRR Maintenance Floor to 90% From 1 December/);
  assert.ok(xml.includes('<news:publication_date>2026-12-02T06:18:03+05:30</news:publication_date>'));
  assert.match(xml, /<loc>https:\\/\\/friendlycalculator\\.in\\/news\\/rbi-daily-crr-maintenance-90-percent-december-2026\\.html<\\/loc>/);
  assert.match(xml, /<news:title>UPI Merchant Fees Explained:/);
  assert.match(xml, /<loc>https:\/\/friendlycalculator\.in\/news\/upi-merchant-fee-framework-explained\.html<\/loc>/);
  assert.doesNotMatch(xml, /news\/index\.html/);

  const expired = buildNewsSitemap({ root: ROOT, now: now.getTime() + MAX_AGE_MS + 1 });
  assert.equal(expired.entries.length, 0, 'Articles older than 48 hours must leave the News sitemap');
  assert.match(expired.xml, /<urlset[\s\S]*<\/urlset>/);
});

test('Committed News sitemap is current and robots plus sitemap index expose it', () => {
  const result = spawnSync(process.execPath, [
    path.join(ROOT, 'scripts', 'generate-news-sitemap.cjs'), '--check',
  ], { cwd: ROOT, encoding: 'utf8', timeout: 15000 });
  assert.equal(result.error, undefined, result.error && result.error.message);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
  const index = fs.readFileSync(path.join(ROOT, 'sitemap-index.xml'), 'utf8');
  assert.match(robots, /Sitemap: https:\/\/friendlycalculator\.in\/sitemap-news\.xml/);
  assert.match(robots, /User-agent: Googlebot-News[\s\S]*?Allow: \/[\s\S]*?Disallow:/);
  assert.match(index, /<loc>https:\/\/friendlycalculator\.in\/sitemap-news\.xml<\/loc>/);
});

test('News is discoverable from the homepage and generated shared navigation/footer', () => {
  const home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const shell = fs.readFileSync(path.join(ROOT, 'assets', 'site-shell.js'), 'utf8');
  assert.match(home, /href="\/news\/">News<\/a>/);
  assert.ok(shell.includes("['News','/news/']"), 'News must appear in shared primary navigation');
  assert.ok(shell.includes("footerLabelSet.push('News')"), 'News must appear in shared footer');
  assert.ok(shell.includes("footerPaths.push('/news/')"), 'News footer destination must be the canonical News hub');
});
