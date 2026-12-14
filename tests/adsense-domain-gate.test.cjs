'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets', 'adsense-domain-gate.js'), 'utf8');
const cmpSource = fs.readFileSync(path.join(__dirname, '..', 'assets', 'fc-cmp.js'), 'utf8');
const shellSource = fs.readFileSync(path.join(__dirname, '..', 'assets', 'site-shell.js'), 'utf8');
const homepage = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const loanPage = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'loan-emi-calculator.html'), 'utf8');
const salaryPage = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'salary-calculator.html'), 'utf8');
const newsPage1 = fs.readFileSync(path.join(__dirname, '..', 'news', 'emergency-fund-how-many-months-of-expenses-is-right.html'), 'utf8');
const newsPage2 = fs.readFileSync(path.join(__dirname, '..', 'news', 'home-loan-balance-transfer-when-it-actually-saves-money.html'), 'utf8');
const newsPage3 = fs.readFileSync(path.join(__dirname, '..', 'news', 'index-funds-vs-active-funds-what-the-fee-gap-compounds-to.html'), 'utf8');
const newsPage4 = fs.readFileSync(path.join(__dirname, '..', 'news', 'old-vs-new-tax-regime-india-real-numbers.html'), 'utf8');
assert.ok(source.includes("String(window.location.hostname || '').toLowerCase() !== 'friendlycalculator.in'"), 'only the canonical production hostname is eligible');
assert.match(source, /fcEnableAutoAds/, 'automatic ads require explicit page opt-in');
assert.ok(source.includes('window.__fcCmpLoaded !== true'), 'ads fail closed until CMP consent defaults have executed');
assert.ok(source.includes('DOMContentLoaded'), 'ads wait until deferred head scripts have completed');
const allPages = [['homepage', homepage], ['loan EMI page', loanPage], ['salary page', salaryPage], ['emergency-fund news', newsPage1], ['home-loan news', newsPage2], ['index-funds news', newsPage3], ['old-vs-new tax news', newsPage4]];
for (const [name, html] of allPages) {
  assert.ok(html.includes('assets/fc-cmp.js'), name + ' loads the CMP');
  assert.doesNotMatch(html, /<script\\b[^>]*src=["']https:\\/\\/pagead2\\.googlesyndication\\.com\\/pagead\\/js\\/adsbygoogle\\.js/i, name + ' has no unconditional AdSense loader');
}
for (const [name, html] of [['salary page', salaryPage], ['emergency-fund news', newsPage1], ['old-vs-new tax news', newsPage4]]) {
  assert.ok(html.includes('assets/adsense-domain-gate.js'), name + ' uses the consent-aware AdSense gate');
  assert.ok(html.includes('data-fc-enable-auto-ads="true"'), name + ' is explicitly opted in');
  assert.ok(html.indexOf('assets/fc-cmp.js') < html.indexOf('assets/adsense-domain-gate.js'), name + ' loads CMP before the AdSense gate');
}
for (const [name, html] of [['homepage', homepage], ['loan EMI page', loanPage]]) {
  assert.doesNotMatch(html, /assets\\/adsense-domain-gate\\.js/i, name + ' remains opted out');
  assert.doesNotMatch(html, /data-fc-enable-auto-ads=["']true["']/i, name + ' must not opt in to Auto Ads');
}
for (const [name, html] of [['home-loan news', newsPage2], ['index-funds news', newsPage3]]) {
  assert.ok(html.includes('assets/adsense-domain-gate.js'), name + ' keeps the gate available');
  assert.doesNotMatch(html, /data-fc-enable-auto-ads=["']true["']/i, name + ' remains opted out');
}
assert.match(source, /pagead2?\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/, 'canonical publisher script URL is retained');
assert.doesNotMatch(source, /data-overlays/, 'bottom overlay/anchor ads are not requested, to avoid accidental clicks near controls');
assert.match(source, /\/assets\/ad-safety\.js/, 'the ad-safety guard loads with the ad script');
assert.match(source, /if\s*\(!main\)\s*return false/, 'the domain gate fails closed when main is absent');
assert.ok(shellSource.includes('const isProductionAdHost=String(window.location.hostname||\"\").toLowerCase()===\"friendlycalculator.in\"'), 'the site-shell ad gate is restricted to the canonical production host');
assert.ok(shellSource.includes('adsOptedIn=document.documentElement.dataset.fcEnableAutoAds===\"true\"'), 'the site-shell ad gate requires explicit page opt-in');
assert.ok(shellSource.includes('window.addEventListener("fc:consent-mode-ready",loadAdsAfterCmp'), 'the site-shell ad gate waits for the asynchronous CMP readiness event');
assert.match(shellSource, /split\(\/\\s\+\/\)\.filter\(Boolean\)\.length>=400:!1/, 'the minified site-shell gate fails closed when main is absent and enforces the 400-word threshold');

function injectedScripts(hostname, { optIn = true, main = true, words = 400, robots = 'index,follow', cmpLoaded = true, fireCmpReady = false, readyState = 'complete' } = {}) {
  const inserted = [];
  const content = Array.from({ length: words }, (_, i) => 'word' + i).join(' ');
  let domReady;
  const windowListeners = {};
  const window = { location: { hostname }, __fcCmpLoaded: cmpLoaded, addEventListener: (name, callback) => { windowListeners[name] = callback; } };
  const document = {
    readyState,
    addEventListener: (name, callback) => { if (name === 'DOMContentLoaded') domReady = callback; },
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
  if (readyState !== 'complete' && domReady) domReady();
  if (fireCmpReady) { window.__fcCmpLoaded = true; if (windowListeners['fc:consent-mode-ready']) windowListeners['fc:consent-mode-ready'](); }
  return inserted;
}

const production = injectedScripts('friendlycalculator.in');
assert.equal(production.length, 2, 'eligible production opt-in pages load the publisher script and the ad-safety guard');
assert.equal(production[0].src, 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7201974268016404');
assert.equal(production[0].crossOrigin, 'anonymous');
assert.equal(production[0].attributes['data-overlays'], undefined);
assert.equal(production[1].src, '/assets/ad-safety.js');
assert.equal(injectedScripts('friendlycalculator.in', { optIn: false }).length, 0, 'production pages stay opt-in');
assert.equal(injectedScripts('friendlycalculator.in', { cmpLoaded: false }).length, 0, 'missing CMP consent data fails closed');
assert.equal(injectedScripts('friendlycalculator.in', { cmpLoaded: false, fireCmpReady: true }).length, 2, 'ads load after the asynchronous CMP readiness event');
assert.equal(injectedScripts('friendlycalculator.in', { readyState: 'loading' }).length, 2, 'deferred CMP defaults are checked after DOMContentLoaded');
assert.equal(injectedScripts('friendlycalculator.in', { readyState: 'interactive' }).length, 2, 'late-loaded gate runs when DOMContentLoaded has already fired');
assert.equal(injectedScripts('friendlycalculator.in', { main: false }).length, 0, 'missing main content fails closed');
assert.equal(injectedScripts('friendlycalculator.in', { robots: 'noindex,follow' }).length, 0, 'noindex pages never load ads');
assert.equal(injectedScripts('friendlycalculator.in', { words: 399 }).length, 0, 'pages below 400 main-content words never load ads');
assert.equal(injectedScripts('friendlycalculator.in', { words: 400 }).length, 2, 'pages at the minimum content threshold may load ads');
for (const hostname of ['www.friendlycalculator.in', 'branch.pages.dev', 'friendlycalculator.in.example.com']) {
  assert.equal(injectedScripts(hostname).length, 0, hostname + ' must not load publisher ads');
}
console.log('PASS AdSense loading requires canonical host, explicit opt-in, a main region, indexability, and at least 400 main-content words.');

// The CMP loader must not mark itself ready merely because its local bootstrap ran.
const cmpInserted = [];
const cmpEvents = [];
const cmpWindow = {
  dataLayer: [],
  dispatchEvent: event => cmpEvents.push(event.type),
  googlefc: { callbackQueue: [] }
};
const cmpDocument = {
  querySelector: () => null,
  createElement: tag => ({ tagName: tag.toUpperCase() }),
  head: { appendChild: element => cmpInserted.push(element) }
};
vm.runInNewContext(cmpSource, { window: cmpWindow, document: cmpDocument, Intl, Event: class { constructor(type) { this.type = type; } } });
assert.equal(cmpWindow.__fcCmpLoaded, false, 'CMP bootstrap is not equivalent to consent data readiness');
assert.equal(cmpWindow.googlefc.callbackQueue.length, 1, 'CMP registers one Google readiness callback');
assert.equal(typeof cmpWindow.googlefc.callbackQueue[0].CONSENT_MODE_DATA_READY, 'function', 'CMP uses the supported consent-mode readiness callback');
assert.equal(cmpInserted[0].src, 'https://fundingchoicesmessages.google.com/i/pub-7201974268016404?ers=1', 'Google Privacy & Messaging is loaded after the callback is registered');
assert.deepEqual(cmpEvents, [], 'no readiness event fires before Google reports consent-mode data');
cmpWindow.googlefc.callbackQueue[0].CONSENT_MODE_DATA_READY();
assert.equal(cmpWindow.__fcCmpLoaded, true, 'CMP readiness is set only by Google consent-mode data callback');
assert.deepEqual(cmpEvents, ['fc:consent-mode-ready'], 'the consent-ready event is dispatched for ad loaders');
assert.doesNotMatch(cmpSource, /googlefcPresent/, 'the site does not fabricate a Google CMP presence iframe');
