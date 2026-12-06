const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const origin = 'https://friendlycalculator.in';
const locales = ['am','ar','arz','bho','bn','de','es','fa','fil','fr','gu','ha','he','hi','id','it','ja','jv','kn','ko','ml','mr','my','ne','nl','or','pa','pcm','pl','ps','pt','ro','ru','sd','si','so','sw','ta','te','th','tr','ur','uz','vi','wuu','yo','yue','zh'];
const temporaryNoindexLocales = new Set(['nl','he','my','yo','sd','arz','ro','yue']);
const homepageFiles = ['index.html', ...locales.map(locale => locale + '/index.html')];

function pageHtml(relative) {
  const file = path.join(root, relative);
  assert.ok(fs.existsSync(file), 'Expected locale homepage ' + relative);
  return fs.readFileSync(file, 'utf8');
}

function canonicalFor(html, relative) {
  const tag = html.match(/<link\b[^>]*\brel=["']canonical["'][^>]*>/i) ||
    html.match(/<link\b[^>]*\bhref=["'][^"']+["'][^>]*\brel=["']canonical["']/i);
  assert.ok(tag, 'Missing canonical in ' + relative);
  const href = tag[0].match(/\bhref=["']([^"']+)["']/i)?.[1];
  assert.ok(href, 'Canonical href missing in ' + relative);
  return href;
}

function alternateTags(html) {
  return [...html.matchAll(/<link\b[^>]*>/gi)].map(match => match[0])
    .filter(tag => /\brel=["']alternate["']/i.test(tag) && /\bhreflang=/i.test(tag));
}

function localPageForUrl(href) {
  const url = new URL(href);
  assert.equal(url.origin, origin, 'hreflang URL must use ' + origin + ': ' + href);
  assert.equal(url.search, '', 'hreflang URL must not contain a query: ' + href);
  assert.equal(url.hash, '', 'hreflang URL must not contain a fragment: ' + href);
  const pathname = decodeURIComponent(url.pathname);
  if (pathname === '/') return 'index.html';
  return pathname.endsWith('/') ? pathname.slice(1) + 'index.html' : pathname.slice(1);
}

test('temporary English-clone locale homepages are noindex and excluded from hreflang', () => {
  for (const locale of temporaryNoindexLocales) {
    const relative = locale + '/index.html';
    const html = pageHtml(relative);
    assert.match(html, /<meta\b[^>]*\bname=["']robots["'][^>]*\bcontent=["'][^"']*\bnoindex\b[^"']*["']/i,
      relative + ' must remain accessible but noindex');
    assert.equal(canonicalFor(html, relative), origin + '/' + locale + '/',
      relative + ' keeps its canonical directory URL');
  }

  for (const relative of homepageFiles) {
    const html = pageHtml(relative);
    for (const tag of alternateTags(html)) {
      const lang = tag.match(/\bhreflang=["']([^"']+)["']/i)?.[1];
      assert.ok(lang, 'hreflang code missing in ' + relative);
      assert.ok(!temporaryNoindexLocales.has(lang),
        relative + ' must not advertise noindex locale ' + lang + ' as a hreflang alternate');
    }
  }
});

test('all remaining homepage hreflang URLs match their destination canonical URL', () => {
  for (const relative of homepageFiles) {
    const html = pageHtml(relative);
    const seen = new Set();
    for (const tag of alternateTags(html)) {
      const lang = tag.match(/\bhreflang=["']([^"']+)["']/i)?.[1];
      const href = tag.match(/\bhref=["']([^"']+)["']/i)?.[1];
      assert.ok(lang && href, 'Malformed hreflang tag in ' + relative + ': ' + tag);
      assert.ok(!seen.has(lang), 'Duplicate hreflang ' + lang + ' in ' + relative);
      seen.add(lang);
      const destination = localPageForUrl(href);
      const destinationHtml = pageHtml(destination);
      assert.equal(href, canonicalFor(destinationHtml, destination),
        relative + ': ' + lang + ' alternate must equal ' + destination + ' canonical URL');
    }
  }
});

test('Malayalam remains indexable and is advertised at its canonical directory URL', () => {
  const html = pageHtml('ml/index.html');
  assert.doesNotMatch(html, /<meta\b[^>]*\bname=["']robots["'][^>]*\bcontent=["'][^"']*\bnoindex\b/i);
  assert.equal(canonicalFor(html, 'ml/index.html'), origin + '/ml/');
  for (const relative of homepageFiles) {
    const mlTag = alternateTags(pageHtml(relative)).find(tag => /\bhreflang=["']ml["']/i.test(tag));
    assert.ok(mlTag, relative + ' must retain the Malayalam hreflang');
    assert.equal(mlTag.match(/\bhref=["']([^"']+)["']/i)?.[1], origin + '/ml/');
  }
});

test('noindex locale homepages are not included in the locale or root sitemaps', () => {
  const rootSitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  for (const locale of temporaryNoindexLocales) {
    const homepageUrl = '<loc>' + origin + '/' + locale + '/</loc>';
    assert.equal(rootSitemap.includes(homepageUrl), false,
      homepageUrl + ' must not appear in sitemap.xml');
    const localeSitemap = fs.readFileSync(path.join(root, 'sitemap-' + locale + '.xml'), 'utf8');
    assert.equal(localeSitemap.includes(homepageUrl), false,
      homepageUrl + ' must not appear in sitemap-' + locale + '.xml');
  }
});

test('language switcher sends canonical-home locales to their directory URLs', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  for (const locale of ['arz','he','ml','my','nl','ro','sd','yo','yue']) {
    assert.ok(shell.includes(locale + ':"/' + locale + '/'),
      'Language switcher canonical path missing for ' + locale);
  }
  assert.match(shell, /fcLocalePrefixHref=href=>href==="\/"\|\|href==="\/index\.html"\?\(\{arz:"\/arz\/",he:"\/he\/",ml:"\/ml\/",my:"\/my\/",nl:"\/nl\/",ro:"\/ro\/",sd:"\/sd\/",yo:"\/yo\/",yue:"\/yue\/"\}\[effectiveLocale\]/);
});
