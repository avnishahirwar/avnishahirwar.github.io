const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

function ageDefinition() {
  const source = read('assets/page-calculators.js');
  const end = source.lastIndexOf('})();');
  assert.ok(end > 0, 'calculator engine must remain instrumentable');
  const sandbox = { document: { readyState: 'loading', addEventListener() {} } };
  vm.runInNewContext(source.slice(0, end) + 'globalThis.__definitions=definitions;\n' + source.slice(end), sandbox);
  return sandbox.__definitions['age calculator'];
}

test('Hindi simple-interest calculator makes monthly and annual per-100 basis explicit', () => {
  const hindi = read('hi/calculators/simple-interest-calculator.html');
  const english = read('calculators/simple-interest-calculator.html');
  assert.match(hindi, /<html lang="hi">/);
  assert.match(hindi, /सैकड़ा ब्याज कैलकुलेटर/);
  assert.match(hindi, /प्रति माह/);
  assert.match(hindi, /प्रति वर्ष/);
  assert.match(hindi, /basis==='month'\?m:m\/12/);
  assert.match(hindi, /href="https:\/\/friendlycalculator\.in\/hi\/calculators\/simple-interest-calculator\.html"/);
  assert.doesNotMatch(hindi.slice(0, hindi.indexOf('</head>')), /noindex/i);
  assert.match(english, /hreflang="hi" href="https:\/\/friendlycalculator\.in\/hi\/calculators\/simple-interest-calculator\.html"/);
  assert.match(hindi, /property="og:image:alt"/);
  assert.match(hindi, /name="twitter:image:alt"/);
});

test('age calculator is available on-page in English and Hindi, and calendar arithmetic handles leap-day dates', () => {
  const english = read('calculators/age-calculator.html');
  const hindi = read('hi/calculators/age-calculator.html');
  assert.match(english, /id="live-page-calculator"/);
  assert.match(english, /href="#live-page-calculator"/);
  assert.match(english, /hreflang="hi"/);
  assert.doesNotMatch(english, /all 201 browser-based tools/i);
  assert.match(hindi, /<html lang="hi">/);
  assert.match(hindi, /id="dob"/);
  assert.match(hindi, /id="asof"/);
  assert.doesNotMatch(hindi.slice(0, hindi.indexOf('</head>')), /noindex/i);
  const calc = ageDefinition().calc;
  assert.deepEqual(JSON.parse(JSON.stringify(calc({ dob: '2000-02-29', asof: '2021-02-28' }))), [['Age', '21 years, 0 months, 0 days']]);
  assert.deepEqual(JSON.parse(JSON.stringify(calc({ dob: '2000-02-29', asof: '2021-02-27' }))), [['Age', '20 years, 11 months, 29 days']]);
  assert.deepEqual(JSON.parse(JSON.stringify(calc({ dob: '2000-01-01', asof: '1999-12-31' }))), []);
  assert.deepEqual(JSON.parse(JSON.stringify(calc({ dob: '2001-02-29', asof: '2021-03-01' }))), []);
});

test('land-area pages use real length-width inputs, accurate language metadata, and explain Bigha variation', () => {
  const english = read('calculators/land-area-calculator.html');
  const hindi = read('hi/calculators/land-area-calculator.html');
  for (const [html, locale, target] of [[english, 'en', 'calculators/land-area-calculator.html'], [hindi, 'hi', 'hi/calculators/land-area-calculator.html']]) {
    assert.match(html, new RegExp(`<html lang="${locale}">`));
    assert.ok(html.includes(`https://friendlycalculator.in/${target}`));
    assert.match(html, /id="length"/);
    assert.match(html, /id="width"/);
    assert.match(html, /id="unit"/);
    assert.match(html, /const m2=l\*f\*w\*f/);
    assert.match(html, /Bigha|बीघा/);
    assert.match(html, /<meta name="robots" content="index,follow/);
    assert.doesNotMatch(html.slice(0, html.indexOf('</head>')), /noindex/i);
    assert.match(html, /property="og:image:alt"/);
    assert.match(html, /name="twitter:image:alt"/);
  }
  assert.match(hindi, /hreflang="en"/);
  assert.match(english, /hreflang="hi"/);
});

test('Hindi land-unit converter has a self-canonical Hindi page and preserves its editable local Bigha factor', () => {
  const hindi = read('hi/calculators/land-unit-converter-calculator.html');
  const english = read('calculators/land-unit-converter-calculator.html');
  const runtime = read('assets/rural-tools.js');
  assert.match(hindi, /<html lang="hi">/);
  assert.match(hindi, /rel="canonical" href="https:\/\/friendlycalculator\.in\/hi\/calculators\/land-unit-converter-calculator\.html"/);
  assert.match(hindi, /बीघा पूरे भारत में एक समान इकाई नहीं है/);
  assert.match(hindi, /hreflang="en"/);
  assert.match(hindi, /data-rural-tool="land-converter"/);
  assert.match(english, /<meta name="robots" content="index,follow/);
  assert.match(english, /hreflang="hi"/);
  assert.match(runtime, /bighaSqft|bighaFactor/);
  assert.match(runtime, /document.documentElement.lang==='hi'/);
});

test('indexable English and Hindi pages are listed in their generated sitemap files', () => {
  const englishSitemap = read('sitemap.xml');
  const hindiSitemap = read('sitemap-hi.xml');
  const sitemapIndex = read('sitemap-index.xml');
  const localeSitemapIndex = read('sitemap-locales.xml');
  assert.ok(sitemapIndex.includes('https://friendlycalculator.in/sitemap-hi.xml'));
  assert.ok(!sitemapIndex.includes('https://friendlycalculator.in/sitemap-locales.xml'));
  assert.ok(localeSitemapIndex.includes('https://friendlycalculator.in/sitemap-hi.xml'));
  for (const url of [
    '/calculators/age-calculator.html',
    '/calculators/simple-interest-calculator.html',
    '/calculators/land-area-calculator.html',
    '/calculators/land-unit-converter-calculator.html'
  ]) assert.ok(englishSitemap.includes('https://friendlycalculator.in' + url), 'missing English sitemap entry: ' + url);
  for (const url of [
    '/hi/calculators/age-calculator.html',
    '/hi/calculators/simple-interest-calculator.html',
    '/hi/calculators/land-area-calculator.html',
    '/hi/calculators/land-unit-converter-calculator.html'
  ]) assert.ok(hindiSitemap.includes('https://friendlycalculator.in' + url), 'missing Hindi sitemap entry: ' + url);
});
