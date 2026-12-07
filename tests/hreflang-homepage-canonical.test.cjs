const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('homepage canonical and hreflang URLs use one directory-based locale policy', () => {
  const indexXml = fs.readFileSync(path.join(root, 'sitemap-index.xml'), 'utf8');
  const localeCodes = [...indexXml.matchAll(/sitemap-([a-z]{2,3})\.xml/g)]
    .map(match => match[1])
    .filter(code => code !== 'en');
  const homepageFiles = [
    'index.html',
    ...localeCodes.map(code => code + '/index.html'),
    'uk/index.html'
  ];
  const canonicalByLanguage = new Map([
    ['en', 'https://friendlycalculator.in/'],
    ['x-default', 'https://friendlycalculator.in/'],
    ['uk', 'https://friendlycalculator.in/uk/'],
    ...localeCodes.map(code => [code, 'https://friendlycalculator.in/' + code + '/'])
  ]);

  for (const relative of homepageFiles) {
    const file = path.join(root, relative);
    assert.ok(fs.existsSync(file), 'Locale homepage missing: ' + relative);
    const html = fs.readFileSync(file, 'utf8');
    const links = [...html.matchAll(/<link\b[^>]*>/gi)].map(match => match[0]);
    const canonicalTag = links.find(tag => /\brel=["']canonical["']/i.test(tag));
    assert.ok(canonicalTag, 'Canonical URL missing: ' + relative);
    const canonical = (canonicalTag.match(/\bhref=["']([^"']+)["']/i) || [])[1];
    assert.ok(canonical, 'Canonical href missing: ' + relative);
    const expectedCanonical = relative === 'index.html'
      ? 'https://friendlycalculator.in/'
      : 'https://friendlycalculator.in/' + relative.split('/')[0] + '/';
    assert.equal(canonical, expectedCanonical, 'Canonical must use the directory URL: ' + relative);

    const alternates = links.filter(tag =>
      /\brel=["']alternate["']/i.test(tag) && /\bhreflang=/i.test(tag)
    );
    assert.ok(alternates.length >= 2, 'Homepage needs its hreflang cluster: ' + relative);
    for (const tag of alternates) {
      const lang = (tag.match(/\bhreflang=["']([^"']+)["']/i) || [])[1];
      const href = (tag.match(/\bhref=["']([^"']+)["']/i) || [])[1];
      assert.ok(lang && href, 'Malformed hreflang alternate in ' + relative + ': ' + tag);
      assert.doesNotMatch(href, /\/index\.html(?:[?#]|$)/i, 'Hreflang must not use an index.html alias: ' + relative + ' -> ' + href);
      const expected = canonicalByLanguage.get(lang);
      assert.ok(expected, 'Unexpected hreflang language code ' + lang + ' in ' + relative);
      assert.equal(href, expected, 'Hreflang target must match the canonical URL for ' + lang + ' in ' + relative);
    }
  }
});
