assert.ok(source.includes('window.__fcCmpLoaded !== true'), 'the standalone domain gate fails closed until CMP data is ready');
assert.ok(source.includes('fc:consent-mode-ready'), 'the standalone domain gate waits for the CMP readiness event');
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets', 'adsense-domain-gate.js'), 'utf8');
const cmpSource = fs.readFileSync(path.join(__dirname, '..', 'assets', 'fc-cmp.js'), 'utf8');
const shellSource = fs.readFileSync(path.join(__dirname, '..', 'assets', 'site-shell.js'), 'utf8');
const salaryBreakupSource = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'salary-breakup-calculator.html'), 'utf8');
assert.match(source, /window\.location\.hostname\.toLowerCase\(\)\s*!==\s*['"]friendlycalculator\.in['"]/, 'only the canonical production hostname is eligible');
assert.match(source, /fcEnableAutoAds/, 'automatic ads require explicit page opt-in');
assert.doesNotMatch(salaryBreakupSource, /<script[^>]+pagead2?\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/i, 'salary breakup must not bypass the consent-aware, opt-in AdSense gate');
assert.match(salaryBreakupSource, /fc-cmp\.js/, 'salary breakup loads the consent-management bootstrap');
assert.match(source, /pagead2?\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/, 'canonical publisher script URL is retained');
assert.doesNotMatch(source, /data-overlays/, 'bottom overlay/anchor ads are not requested, to avoid accidental clicks near controls');
assert.match(source, /\/assets\/ad-safety\.js/, 'the ad-safety guard loads with the ad script');
assert.match(source, /if\s*\(!main\)\s*return false/, 'the domain gate fails closed when main is absent');
assert.ok(shellSource.includes('const isProductionAdHost=String(window.location.hostname||\"\").toLowerCase()===\"friendlycalculator.in\"'), 'the site-shell ad gate is restricted to the canonical production host');
assert.ok(shellSource.includes('window.addEventListener(\"fc:consent-mode-ready\",loadAdsAfterCmp'), 'the shared site shell waits for CMP consent data before loading ads');
assert.ok(cmpSource.includes('CONSENT_MODE_DATA_READY'), 'the CMP only signals readiness after Google's consent-mode data callback');
assert.ok(cmpSource.includes('window.__fcCmpLoaded = false'), 'the CMP fails closed while Google consent data is pending');
assert.ok(shellSource.includes('adsOptedIn=document.documentElement.dataset.fcEnableAutoAds===\"true\"'), 'the site-shell ad gate requires explicit page opt-in');
assert.ok(shellSource.includes('if(isProductionAdHost&&adsOptedIn&&(()=>{'), 'the site-shell ad gate combines host, opt-in, and content checks');
assert.ok(shellSource.includes('const main=document.querySelector(\"main\");return main?String(main.innerText||main.textContent||\"\").trim().split(/\\s+/).filter(Boolean).length>=400:!1'), 'the minified site-shell gate fails closed when main is absent and enforces the 400-word threshold');

function injectedScripts(hostname, { optIn = true, main = true, words = 400, robots = 'index,follow', cmpLoaded = true, fireCmpReady = false, readyState = 'complete' } = {}) {
  const inserted = [];
  const content = Array.from({ length: words }, (_, i) => 'word' + i).join(' ');
  const listeners = {};
  const window = { location: { hostname }, __fcCmpLoaded: cmpLoaded, addEventListener: (name, callback) => { listeners[name] = callback; } };
  const document = {
    readyState,
    addEventListener: (name, callback) => { if (name === 'DOMContentLoaded') listeners[name] = callback; },
    documentElement: { dataset: optIn ? { fcEnableAutoAds: 'true' } : {} },
    querySelector: selector => {
      if (selector === 'meta[name="robots"]') return robots == null ? null : { getAttribute: () => robots };
      if (selector === 'main') return main ? { innerText: content, textContent: content } : null;
      return null;
    },
    createElement: tag => ({ tagName: tag.toUpperCase(), attributes: {}, setAttribute(name, value) { this.attributes[name] = value; } }),
    head: { appendChild: script => inserted.push(script) }
  };
  vm.runInNewContext(source, { window, document });
  if (readyState === 'loading' && listeners.DOMContentLoaded) listeners.DOMContentLoaded();
  if (fireCmpReady) { window.__fcCmpLoaded = true; if (listeners['fc:consent-mode-ready']) listeners['fc:consent-mode-ready'](); }
  return inserted;
}

const production = injectedScripts('friendlycalculator.in');
assert.equal(production.length, 2, 'eligible production opt-in pages load the publisher script and the ad-safety guard');
assert.equal(production[0].src, 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7201974268016404');
assert.equal(production[0].crossOrigin, 'anonymous');
assert.equal(production[0].attributes['data-overlays'], undefined);
assert.equal(production[1].src, '/assets/ad-safety.js');
assert.equal(injectedScripts('friendlycalculator.in', { optIn: false }).length, 0, 'production pages stay opt-in');
assert.equal(injectedScripts('friendlycalculator.in', { cmpLoaded: false }).length, 0, 'publisher script remains blocked while CMP data is pending');
assert.equal(injectedScripts('friendlycalculator.in', { cmpLoaded: false, fireCmpReady: true }).length, 2, 'publisher script loads after the CMP readiness event');
assert.equal(injectedScripts('friendlycalculator.in', { readyState: 'loading' }).length, 2, 'deferred CMP readiness is checked after DOMContentLoaded');
assert.equal(injectedScripts('friendlycalculator.in', { main: false }).length, 0, 'missing main content fails closed');
assert.equal(injectedScripts('friendlycalculator.in', { robots: 'noindex,follow' }).length, 0, 'noindex pages never load ads');
assert.equal(injectedScripts('friendlycalculator.in', { words: 399 }).length, 0, 'pages below 400 main-content words never load ads');
assert.equal(injectedScripts('friendlycalculator.in', { words: 400 }).length, 2, 'pages at the minimum content threshold may load ads');
for (const hostname of ['www.friendlycalculator.in', 'branch.pages.dev', 'friendlycalculator.in.example.com']) {
  assert.equal(injectedScripts(hostname).length, 0, hostname + ' must not load publisher ads');
}
console.log('PASS AdSense loading requires canonical host, explicit opt-in, a main region, indexability, and at least 400 main-content words.');
