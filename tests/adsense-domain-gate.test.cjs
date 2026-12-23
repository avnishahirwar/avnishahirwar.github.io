'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets', 'adsense-domain-gate.js'), 'utf8');
const homeSource = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
assert.ok(homeSource.includes('adsense-domain-gate.js?v=20261223-h1-page-level'), 'homepage must use a fresh cache key for the corrected page-level H1 gate');
const shellSource = fs.readFileSync(path.join(__dirname, '..', 'assets', 'site-shell.js'), 'utf8');
const cmpSource = fs.readFileSync(path.join(__dirname, '..', 'assets', 'fc-cmp.js'), 'utf8');

for (const page of [
  'news/ppf-vs-fd-vs-eldss-where-to-park-safe-money.html',
  'news/prepayment-vs-investment-what-to-do-with-a-bonus.html'
]) {
  const html = fs.readFileSync(path.join(__dirname, '..', page), 'utf8');
  assert.match(html, /\/assets\/fc-cmp\.js/, page + ' must retain the shared Funding Choices CMP');
  assert.match(html, /\/assets\/adsense-domain-gate\.js/, page + ' must use the shared AdSense eligibility gate');
  assert.ok(
    !html.includes('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'),
    page + ' must not bypass CMP and page eligibility with a direct AdSense publisher script'
  );
}

assert.match(source, /String\(window\.location\.hostname\s*\|\|\s*['"]['"]\)\.toLowerCase\(\) !== ['"]friendlycalculator\.in['"]/, 'only the canonical production hostname is eligible');
assert.match(source, /fcEnableAutoAds/, 'automatic ads require explicit page opt-in');
assert.match(source, /window\.__fcCmpLoaded\s*!==\s*true/, 'publisher loading is blocked until CMP initialization');
assert.match(source, /DOMContentLoaded/, 'loading waits for DOM readiness when needed');
assert.match(source, /pagead2?\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/, 'canonical publisher script URL is retained');
assert.doesNotMatch(source, /data-overlays/, 'bottom overlay/anchor ads are not requested, to avoid accidental clicks near controls');
assert.match(source, /\/assets\/ad-safety\.js/, 'the ad-safety guard loads with the ad script');
assert.match(source, /if\s*\(!main\)\s*return false/, 'the domain gate fails closed when main is absent');
assert.match(source, /document\\.querySelectorAll\\(['\"]main h1, \\.home-intro h1['\"]\\)\\.length/, 'content H1s are checked while Funding Choices consent headings are excluded');
assert.doesNotMatch(shellSource, /adsbygoogle\.js/, 'site-shell cannot bypass the shared CMP-safe ad gate');
assert.doesNotMatch(shellSource, /pagead2\.googlesyndication\.com/, 'site-shell does not dynamically load the publisher script');
assert.match(cmpSource, /window\.__fcCmpLoaded\s*=\s*false/, 'CMP is not marked ready before Funding Choices loads');
assert.match(cmpSource, /script\.onload\s*=\s*function/, 'CMP readiness is set from the Funding Choices load event');
assert.match(cmpSource, /fc:cmp-ready/, 'CMP emits a readiness event for the shared ad gate');

function injectedScripts(hostname, {
  optIn = true,
  cmpLoaded = true,
  main = true,
  words = 400,
  robots = 'index,follow',
  title = true,
  description = true,
  canonical = true,
  h1 = true,
  cmpH1 = true,
  pathname = '/calculators/example.html',
  readyState = 'complete'
} = {}) {
  const inserted = [];
  const content = Array.from({ length: words }, (_, i) => 'word' + i).join(' ');
  let domReadyHandler = null;
  let cmpReadyHandler = null;
  const document = {
    readyState,
    documentElement: { dataset: optIn ? { fcEnableAutoAds: 'true' } : {} },
    querySelector: selector => {
      if (selector === 'meta[name="robots"]') return robots == null ? null : { getAttribute: () => robots };
      if (selector === 'main') return main ? { innerText: content, textContent: content } : null;
      if (selector === 'title') return title ? { textContent: 'Example calculator' } : null;
      if (selector === 'meta[name="description"]') return description ? { getAttribute: () => 'A clear calculator description with inputs, method, example and assumptions for visitors.' } : null;
      if (selector === 'link[rel="canonical"]') return canonical ? { getAttribute: () => 'https://friendlycalculator.in/calculators/example.html' } : null;
      return null;
    },
    querySelectorAll: selector => selector === 'main h1, .home-intro h1' ? (h1 ? [{}] : []) : selector === 'h1' ? (h1 && cmpH1 ? [{}, {}] : h1 ? [{}] : []) : [],
    addEventListener: (event, handler) => {
      if (event === 'DOMContentLoaded') domReadyHandler = handler;
    },
    createElement: tag => ({ tagName: tag.toUpperCase(), attributes: {}, setAttribute(name, value) { this.attributes[name] = value; } }),
    head: { appendChild: script => inserted.push(script) }
  };
  const context = {
    window: {
      location: { hostname, pathname },
      __fcCmpLoaded: cmpLoaded,
      addEventListener: (event, handler) => { if (event === 'fc:cmp-ready') cmpReadyHandler = handler; }
    },
    document
  };
  vm.runInNewContext(source, context);
  return {
    inserted,
    dispatchDomReady: () => domReadyHandler && domReadyHandler(),
    dispatchCmpReady: () => { context.window.__fcCmpLoaded = true; cmpReadyHandler && cmpReadyHandler(); }
  };
}

let result = injectedScripts('friendlycalculator.in', { cmpLoaded: false });
assert.equal(result.inserted.length, 0, 'eligible pages do not load ads before CMP readiness');

result = injectedScripts('friendlycalculator.in', { cmpLoaded: true });
assert.equal(result.inserted.length, 2, 'eligible production opt-in pages load the publisher script and the ad-safety guard after CMP readiness');
assert.equal(result.inserted[0].src, 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7201974268016404');
assert.equal(result.inserted[0].crossOrigin, 'anonymous');
assert.equal(result.inserted[0].attributes['data-overlays'], undefined);
assert.equal(result.inserted[1].src, '/assets/ad-safety.js');

result = injectedScripts('friendlycalculator.in', { cmpLoaded: true, readyState: 'loading' });
assert.equal(result.inserted.length, 0, 'loading waits for DOMContentLoaded');
result.dispatchDomReady();
assert.equal(result.inserted.length, 2, 'ads load only after DOMContentLoaded and CMP readiness');

result = injectedScripts('friendlycalculator.in', { cmpLoaded: false });
assert.equal(result.inserted.length, 0, 'CMP-not-ready pages remain blocked after DOMContentLoaded');
result.dispatchCmpReady();
assert.equal(result.inserted.length, 2, 'ads may load only after the CMP-ready event');

assert.equal(injectedScripts('friendlycalculator.in', { optIn: false, cmpLoaded: true }).inserted.length, 0, 'production pages stay opt-in');
assert.equal(injectedScripts('friendlycalculator.in', { cmpLoaded: true, main: false }).inserted.length, 0, 'missing main content fails closed');
assert.equal(injectedScripts('friendlycalculator.in', { cmpLoaded: true, robots: 'noindex,follow' }).inserted.length, 0, 'noindex pages never load ads');
assert.equal(injectedScripts('friendlycalculator.in', { cmpLoaded: true, words: 399 }).inserted.length, 0, 'pages below 400 main-content words never load ads');
assert.equal(injectedScripts('friendlycalculator.in', { cmpLoaded: true, words: 400 }).inserted.length, 2, 'pages at the minimum content threshold may load ads');
for (const option of ['title', 'description', 'canonical', 'h1']) {
  assert.equal(injectedScripts('friendlycalculator.in', { cmpLoaded: true, [option]: false }).inserted.length, 0, 'pages without a valid ' + option + ' must remain ad-free');
}
for (const pathname of [
  '/calculator/privacy.html',
  '/calculator/contact.html',
  '/calculator/dashboard.html',
  '/custom-calculator/',
  '/embed/',
  '/extension/'
]) {
  assert.equal(injectedScripts('friendlycalculator.in', { cmpLoaded: true, pathname }).inserted.length, 0, pathname + ' must remain ad-free');
}
for (const hostname of ['www.friendlycalculator.in', 'branch.pages.dev', 'friendlycalculator.in.example.com']) {
  assert.equal(injectedScripts(hostname, { cmpLoaded: true }).inserted.length, 0, hostname + ' must not load publisher ads');
}
console.log('PASS AdSense loading requires canonical host, explicit opt-in, CMP readiness, DOM readiness, indexability, and at least 400 main-content words.');
