'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
const catalogue = require('../config/language-catalogue.json');

function htmlFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  const skipped = new Set(['.git', '.github', 'node_modules', 'tests', 'admin', 'avnish-ai', 'artifacts']);
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    if (entry.isDirectory() && (entry.name.startsWith('.') || skipped.has(entry.name))) continue;
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) htmlFiles(absolute, out);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) out.push(absolute);
  }
  return out;
}
function hasNoindex(html) {
  return /<meta\b[^>]*\bname=["'](?:robots|googlebot)["'][^>]*\bcontent=["'][^"']*\bnoindex\b/i.test(html) ||
    /<meta\b[^>]*\bcontent=["'][^"']*\bnoindex\b[^"']*["'][^>]*\bname=["'](?:robots|googlebot)["']/i.test(html);
}
function hreflangs(html) {
  const tags = html.match(/<link\b(?=[^>]*\brel=["']alternate["'])(?=[^>]*\bhreflang=["'][^"']+["'])[^>]*>/gi) || [];
  return tags.map(tag => (tag.match(/\bhreflang=["']([^"']+)["']/i) || [])[1].toLowerCase());
}

test('only English and Hindi are released; the remaining 48 languages stay planned', () => {
  assert.equal(catalogue.total, 50);
  assert.equal(catalogue.locales.length, 50);
  assert.deepEqual(catalogue.locales.filter(x => x.status === 'available').map(x => x.code), ['en', 'hi']);
  assert.equal(catalogue.locales.filter(x => x.status === 'planned').length, 48);
});

test('the active language selector exposes only English and Hindi', () => {
  const supported = shell.match(/const supportedUiLocales=\{([^}]+)\}/);
  assert.ok(supported);
  assert.deepEqual([...supported[1].matchAll(/([a-z]{2,3}):1/g)].map(m => m[1]).sort(), ['en', 'hi']);
  assert.match(shell, /Object\.entries\(localeNames\)\.filter\(\(\[code\]\)=>Object\.hasOwn\(supportedUiLocales,code\)\)/);
  assert.match(shell, /const localeHome=\{en:'\/',hi:'\/hi\/index\.html'\}/);
  const activeRouteLocales = shell.match(/const localeCodes=(\[[^;]+\]);/);
  assert.deepEqual(JSON.parse(activeRouteLocales[1]), ['hi']);
});

test('English and Hindi homepages retain canonical routes and only released hreflang tags', () => {
  for (const [file, lang, canonical] of [
    ['index.html', 'en', 'https://friendlycalculator.in/'],
    ['hi/index.html', 'hi', 'https://friendlycalculator.in/hi/index.html']
  ]) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    assert.match(html, new RegExp('<html lang="' + lang + '"'));
    assert.ok(html.includes('rel="canonical"'));
    assert.ok(html.includes(canonical));
    assert.equal(hasNoindex(html), false, file + ' should remain indexable');
    for (const code of hreflangs(html)) assert.ok(['en', 'hi', 'x-default'].includes(code), file + ' contains unreleased hreflang ' + code);
  }
});

test('the public language page lists exactly the English and Hindi editions', () => {
  const page = fs.readFileSync(path.join(root, 'calculator/languages.html'), 'utf8');
  assert.match(page, /<h1>English and Hindi<\/h1>/);
  assert.match(page, /href="\/"/);
  assert.match(page, /href="\/hi\/index\.html"/);
  assert.equal((page.match(/class="card"/g) || []).length, 2);
  assert.doesNotMatch(page, /href="\/(?:zh|es|ar|fr|de|ja|ru|mr|vi|te|gu|kn)\/index\.html"/);
});

test('Hindi calculator pages remain available with Hindi document language', () => {
  for (const file of ['bigha-to-sq-ft-calculator.html', 'stamp-duty-calculator.html']) {
    const target = path.join(root, 'hi', 'calculators', file);
    assert.ok(fs.existsSync(target), 'Missing Hindi calculator page: ' + file);
    const html = fs.readFileSync(target, 'utf8');
    assert.match(html, /<html lang="hi">/);
    assert.ok(html.includes('https://friendlycalculator.in/hi/calculators/' + file));
    assert.equal(hasNoindex(html), false);
  }
});

test('unreleased locale files are retained but noindexed and removed from hreflang clusters', () => {
  const sampleLocales = ['zh','es','ar','fr','de','ja','ru','mr','vi','te','gu','kn','ur','ta','fa'];
  let checked = 0;
  for (const code of sampleLocales) {
    const files = htmlFiles(path.join(root, code));
    if (!files.length) continue;
    for (const file of files) {
      const html = fs.readFileSync(file, 'utf8');
      assert.equal(hasNoindex(html), true, path.relative(root, file) + ' must be noindex');
      assert.deepEqual(hreflangs(html), [], path.relative(root, file) + ' must not advertise hreflang');
      checked++;
    }
  }
  assert.ok(checked > 0, 'Expected to verify retained legacy locale files');
});

test('released English and Hindi pages do not link to unreleased language editions', () => {
  for (const file of htmlFiles(root)) {
    const relative = path.relative(root, file).split(path.sep).join('/');
    const prefix = relative.split('/')[0];
    if (catalogue.locales.some(locale => locale.code === prefix && locale.status === 'planned')) continue;
    const html = fs.readFileSync(file, 'utf8');
    if (hasNoindex(html)) continue;
    for (const code of hreflangs(html)) assert.ok(code === 'en' || code.startsWith('en-') || code === 'hi' || code === 'x-default', relative + ' contains unsupported hreflang ' + code);
  }
});

test('sitemap generators read the released-language catalogue rather than publishing all 50 locales', () => {
  const mainSitemap = fs.readFileSync(path.join(root, 'scripts/generate-sitemaps.cjs'), 'utf8');
  const localeSitemap = fs.readFileSync(path.join(root, 'scripts/generate-locale-sitemaps.cjs'), 'utf8');
  assert.match(mainSitemap, /PUBLISHED_LANGUAGE_PREFIXES = new Set\(require\('\.\.\/config\/language-catalogue\.json'\)/);
  assert.match(localeSitemap, /status === 'available'/);
  assert.match(localeSitemap, /KNOWN_LOCALES\.has\(localePrefix\) && !LOCALES\.has\(localePrefix\)/);
});

test('unreleased translated calculator content remains in the repository for future review', () => {
  const examples = [
    ['es/index.html', 'lang="es"'],
    ['de/calculators/basic-calculator.html', 'lang="de"'],
    ['ja/calculators/basic-calculator.html', 'lang="ja"'],
    ['ru/calculators/basic-calculator.html', 'lang="ru"']
  ];
  for (const [relative, marker] of examples) {
    const file = path.join(root, relative);
    assert.ok(fs.existsSync(file), relative + ' must not be deleted');
    assert.ok(fs.readFileSync(file, 'utf8').includes(marker), relative + ' must retain its language content');
  }
});
