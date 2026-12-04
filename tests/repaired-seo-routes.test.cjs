'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const slugs = [
  'ahi-calculator-apnea-hypopnea-index.html',
  'bai-calculator-body-adiposity-index.html',
  'ffmi-calculator-fat-free-mass-index.html'
];
const locales = ['am','ar','arz','bho','bn','de','es','fa','fil','fr','gu','ha','he','hi','id','it','ja','jv','kn','ko','ml','mr','my','ne','nl','or','pa','pcm','pl','ps','pt','ro','ru','sd','si','so','sw','ta','te','th','tr','ur','uz','vi','wuu','yo','yue','zh'];

test('localized AHI, BAI and FFMI routes use full self-canonical paths and are listed in sitemaps', () => {
  const sitemaps = fs.readdirSync(root).filter(name => /^sitemap.*\.xml$/i.test(name));
  const combined = sitemaps.map(name => fs.readFileSync(path.join(root, name), 'utf8')).join('\n');
  for (const locale of locales) {
    for (const slug of slugs) {
      const relative = `${locale}/calculators/${slug}`;
      const file = path.join(root, relative);
      assert.ok(fs.existsSync(file), `${relative} exists`);
      const html = fs.readFileSync(file, 'utf8');
      const canonical = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)/i)?.[1];
      assert.equal(canonical, `https://friendlycalculator.in/${relative}`, `${relative} is self-canonical`);
      assert.ok(combined.includes(`https://friendlycalculator.in/${relative}`), `${relative} appears in a sitemap`);
      const truncated = relative.replace(/-index\.html$/, '-');
      assert.ok(!html.includes(`https://friendlycalculator.in/${truncated}"`), `${relative} has no truncated URL`);
    }
  }
});

test('business payment-test links resolve to the existing route and horizontal comparison tables are keyboard reachable', () => {
  for (const locale of ['', 'hi/', 'uk/']) {
    const file = path.join(root, locale, 'calculator/business.html');
    const html = fs.readFileSync(file, 'utf8');
    const payment = '/calculator/payment-test.html';
    assert.ok(html.includes(`href="${payment}"`), `${locale || 'en'} business page links to the payment-test page`);
    assert.ok(fs.existsSync(path.join(root, payment.slice(1))), `${payment} exists`);
    assert.match(html, /class="tablewrap"[^>]*tabindex="0"[^>]*role="region"/);
  }
});

test('Hindi simple-interest page constructs its number formatter before using format()', () => {
  const html = fs.readFileSync(path.join(root, 'hi/calculators/simple-interest-calculator.html'), 'utf8');
  assert.ok(html.includes('fmt=new Intl.NumberFormat('));
  assert.ok(html.includes('fmt.format(m)'));
  assert.ok(!html.includes('fmt=n=>new Intl.NumberFormat('));
});

test('homepage introduction is an explicitly named landmark', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(html, /<section class="home-intro" aria-label="Welcome and site introduction">/);
});

test('Hindi schema alias redirects to its noindex destination on Firebase and static hosts', () => {
  const redirects = fs.readFileSync(path.join(root, '_redirects'), 'utf8');
  const firebase = JSON.parse(fs.readFileSync(path.join(root, 'firebase.json'), 'utf8'));
  const source = fs.readFileSync(path.join(root, 'hi/schema/_homepage.html'), 'utf8');
  const destination = fs.readFileSync(path.join(root, 'hi/schema/homepage.html'), 'utf8');
  assert.match(redirects, /^\/hi\/schema\/_homepage\.html \/hi\/schema\/homepage\.html 301$/m);
  assert.ok(firebase.hosting.redirects.some(r => r.source === '/hi/schema/_homepage.html' && r.destination === '/hi/schema/homepage.html' && r.type === 301));
  assert.match(source, /http-equiv="refresh" content="0;url=\/hi\/schema\/homepage\.html"/i);
  assert.match(source, /location\.replace\('\/hi\/schema\/homepage\.html'\)/);
  assert.match(source, /rel="canonical" href="https:\/\/friendlycalculator\.in\/hi\/schema\/homepage\.html"/i);
  assert.match(source, /<meta\b(?=[^>]*name="robots")(?=[^>]*content="noindex,follow")[^>]*>/i);
  assert.match(destination, /<meta\b(?=[^>]*name="robots")(?=[^>]*content="noindex,follow")[^>]*>/i);
  for (const sitemap of fs.readdirSync(root).filter(name => /^sitemap.*\.xml$/i.test(name))) {
    assert.ok(!fs.readFileSync(path.join(root, sitemap), 'utf8').includes('/hi/schema/_homepage.html'), `${sitemap} excludes the redirect source`);
  }
});

test('English schema alias has a static noindex redirect fallback too', () => {
  const source = fs.readFileSync(path.join(root, 'schema/_homepage.html'), 'utf8');
  assert.match(source, /http-equiv="refresh" content="0;url=\/schema\/homepage\.html"/i);
  assert.match(source, /location\.replace\('\/schema\/homepage\.html'\)/);
  assert.match(source, /rel="canonical" href="https:\/\/friendlycalculator\.in\/schema\/homepage\.html"/i);
});

test('misleading PSI converter alias redirects to the canonical PSI calculator', () => {
  const redirects = fs.readFileSync(path.join(root, '_redirects'), 'utf8');
  const firebase = JSON.parse(fs.readFileSync(path.join(root, 'firebase.json'), 'utf8'));
  const source = fs.readFileSync(path.join(root, 'calculators/psi-converter.html'), 'utf8');
  assert.match(redirects, /^\/calculators\/psi-converter\.html \/calculators\/psi-calculator\.html 301$/m);
  assert.ok(firebase.hosting.redirects.some(r => r.source === '/calculators/psi-converter.html' && r.destination === '/calculators/psi-calculator.html' && r.type === 301));
  assert.match(source, /http-equiv="refresh" content="0;url=\/calculators\/psi-calculator\.html"/i);
  assert.match(source, /location\.replace\('\/calculators\/psi-calculator\.html'\)/);
  assert.match(source, /<meta\b(?=[^>]*name="robots")(?=[^>]*content="noindex,follow")[^>]*>/i);
  assert.match(source, /rel="canonical" href="https:\/\/friendlycalculator\.in\/calculators\/psi-calculator\.html"/i);
  for (const sitemap of fs.readdirSync(root).filter(name => /^sitemap.*\.xml$/i.test(name))) {
    assert.ok(!fs.readFileSync(path.join(root, sitemap), 'utf8').includes('/calculators/psi-converter.html'), `${sitemap} excludes the redirect source`);
  }
});
