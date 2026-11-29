const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const posts = [
  {
    file: 'blog/daily/2026-11-30-morning.html',
    canonical: 'https://friendlycalculator.in/blog/daily/2026-11-30-morning.html',
    required: ['MoneyHelper', 'FCA Handbook', '£180,000', '£12,337.95', 'AI-assisted article; not independently reviewed by a human editor']
  },
  {
    file: 'blog/daily/2026-11-30-evening.html',
    canonical: 'https://friendlycalculator.in/blog/daily/2026-11-30-evening.html',
    required: ['1.609344', '0.621371192237334', '3.106856', 'NIST Handbook 44', 'AI-assisted article; not independently reviewed by a human editor']
  }
];

test('daily editorial posts have unique metadata, one H1 and transparent disclosures', () => {
  const titles = [];
  for (const post of posts) {
    const html = read(post.file);
    const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
    assert.ok(title, post.file + ' has a title');
    titles.push(title);
    assert.match(html, /<meta name="description" content="[^"]{80,160}">/i, post.file + ' has a concise description');
    assert.ok(html.includes('<link rel="canonical" href="' + post.canonical + '">'), post.file + ' has a self-canonical');
    assert.equal((html.match(/<h1\b/gi) || []).length, 1, post.file + ' has exactly one H1');
    assert.match(html, /"@type":"Article"/, post.file + ' has Article structured data');
    assert.match(html, /"datePublished":"2026-11-30"/, post.file + ' has a publication date');
    assert.match(html, /"dateModified":"2026-11-30"/, post.file + ' has an update date');
    assert.match(html, /AI-assisted article; not independently reviewed by a human editor/);
    for (const phrase of post.required) {
      assert.ok(html.includes(phrase), post.file + ' contains required source/example/disclosure text: ' + phrase);
    }
  }
  assert.equal(new Set(titles).size, titles.length, 'the two daily posts have distinct titles');
});

test('distance converter is indexable, validates non-negative input and explains its factor', () => {
  const html = read('calculators/distance-converter.html');
  assert.match(html, /<meta name="robots" content="index,follow/i);
  assert.doesNotMatch(html, /<meta\b[^>]*name=["']robots["'][^>]*noindex/i);
  assert.match(html, /0\.621371192237334/);
  assert.match(html, /NIST Handbook 44/);
  assert.match(html, /min="0"/);
  assert.match(html, /x < 0|x<0/);
  assert.equal((html.match(/<h1\b/gi) || []).length, 1);
});

test('calculator pages and blog index discover both daily guides', () => {
  const index = read('blog/index.html');
  assert.match(index, /daily\/2026-11-30-morning\.html/);
  assert.match(index, /daily\/2026-11-30-evening\.html/);
  const mortgage = read('international/uk-mortgage-overpayment-calculator.html');
  assert.match(mortgage, /daily\/2026-11-30-morning\.html/);
  const distance = read('calculators/distance-converter.html');
  assert.match(distance, /daily\/2026-11-30-evening\.html/);
});

test('mortgage worked example matches the calculator model', () => {
  const calculator = require('../assets/uk-mortgage-overpayment-calculator.js');
  const result = calculator.compare({
    principal: 180000,
    annualRate: 4.25,
    termYears: 18,
    extraMonthly: 100,
    oneTime: 3000
  });
  assert.equal(result.monthsWithoutOverpayment, 216);
  assert.equal(result.monthsWithOverpayment, 188);
  assert.ok(Math.abs(result.scheduledMonthlyPayment - 1193.738079762392) < 0.000001);
  assert.ok(Math.abs(result.interestSaved - 12337.946771144569) < 0.01);
});

test('generated sitemap contains the new indexable editorial and calculator URLs', () => {
  const sitemap = read('sitemap.xml');
  for (const url of [
    'https://friendlycalculator.in/blog/daily/2026-11-30-morning.html',
    'https://friendlycalculator.in/blog/daily/2026-11-30-evening.html',
    'https://friendlycalculator.in/calculators/distance-converter.html'
  ]) {
    assert.ok(sitemap.includes('<loc>' + url + '</loc>'), 'sitemap includes ' + url);
  }
});
