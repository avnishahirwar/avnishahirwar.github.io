const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const origin = 'https://friendlycalculator.in';
const samples = [
  ['hi', 'compound-interest-calculator.html', 'चक्रवृद्धि ब्याज कैलकुलेटर', 'Compound Interest Calculator'],
  ['bn', 'sip-calculator.html', 'SIP ক্যালকুলেটর', 'SIP Calculator'],
  ['mr', 'gst-calculator.html', 'GST कॅल्क्युलेटर', 'GST Calculator'],
  ['ta', 'income-tax-calculator.html', 'வருமான வரி கணிப்பான்', 'Income Tax Calculator'],
  ['te', 'gst-calculator.html', 'GST కాలిక్యులేటర్', 'GST Calculator'],
  ['gu', 'ppf-calculator.html', 'PPF કેલ્ક્યુલેટર', 'PPF Calculator']
];
function read(locale, route) { return fs.readFileSync(path.join(root, locale, 'calculators', route), 'utf8'); }
function tags(html) { return [...html.slice(0, html.toLowerCase().indexOf('</head>')).matchAll(/<link\b[^>]*rel=["']alternate["'][^>]*>/gi)].map(m => m[0]); }
function hrefFor(tag) { return tag.match(/\bhref=["']([^"']+)/i)?.[1]; }
function langFor(tag) { return tag.match(/\bhreflang=["']([^"']+)/i)?.[1]; }
function descriptionFor(html) {
  const tag = html.match(/<meta\b(?=[^>]*\bname=["']description["'])[^>]*>/i) || html.match(/<meta\b(?=[^>]*\bcontent=["'][^"']*["'])(?=[^>]*\bname=["']description["'])[^>]*>/i);
  return tag?.[0].match(/\bcontent=["']([^"']*)/i)?.[1] || '';
}

test('priority Indian-language calculators use native title and description wording', () => {
  for (const [locale, route, nativeTitle, englishTitle] of samples) {
    const html = read(locale, route);
    const title = html.match(/<title[^>]*>(.*?)<\/title>/is)?.[1] || '';
    const description = descriptionFor(html);
    assert.match(title, new RegExp(nativeTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), `${locale}/${route} title is not native`);
    assert.match(title, new RegExp(englishTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), `${locale}/${route} title should retain English search term`);
    assert.doesNotMatch(description, /^\[[^\]]+\]\s*(Calculate|Estimate|Browse|Use|Free)/i, `${locale}/${route} still has machine placeholder metadata`);
    assert.ok(description.length >= 50 && description.length <= 180, `${locale}/${route} description length`);
  }
});

test('priority Indian-language routes have unique reciprocal English, self, and x-default hreflang tags', () => {
  for (const [locale, route] of samples) {
    const html = read(locale, route);
    const pairs = tags(html).map(tag => [langFor(tag), hrefFor(tag)]);
    const byLang = new Map(pairs);
    const base = `${origin}/${locale}/calculators/${route}`;
    assert.equal(byLang.get(locale), base, `${locale}/${route} self hreflang`);
    assert.equal(byLang.get('en'), `${origin}/calculators/${route}`, `${locale}/${route} English hreflang`);
    assert.equal(byLang.get('x-default'), `${origin}/calculators/${route}`, `${locale}/${route} x-default hreflang`);
    assert.equal(pairs.length, new Set(pairs.map(pair => pair.join('|'))).size, `${locale}/${route} duplicate hreflang tags`);
  }
});

test('Indian locale routes are emitted in their own locale sitemaps', () => {
  for (const locale of ['hi', 'bn', 'mr', 'ta', 'te', 'gu']) {
    const sitemap = fs.readFileSync(path.join(root, `sitemap-${locale}.xml`), 'utf8');
    assert.match(sitemap, new RegExp(`${origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/${locale}/calculators/(?:compound-interest|sip|emi|gst|ppf)-calculator`), `${locale} sitemap missing priority calculator route`);
  }
});

test('indexable Indian-language calculator pages have no bracketed machine description placeholders', () => {
  for (const locale of ['hi', 'bn', 'mr', 'ta', 'te', 'gu', 'kn', 'ml', 'pa', 'or', 'bho', 'ne', 'ur', 'sd']) {
    const dir = path.join(root, locale, 'calculators');
    for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.html'))) {
      const html = fs.readFileSync(path.join(dir, file), 'utf8');
      if (/\bnoindex\b/i.test(html)) continue;
      const description = descriptionFor(html);
      assert.doesNotMatch(description, /^\s*\[[^\]]+\]\s*(Calculate|Estimate|Browse|Use|Free|How|The)/i, `${locale}/${file}`);
    }
  }
});
