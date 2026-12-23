'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets', 'adsense-domain-gate.js'), 'utf8');
const shellSource = fs.readFileSync(path.join(__dirname, '..', 'assets', 'site-shell.js'), 'utf8');
const cmpSource = fs.readFileSync(path.join(__dirname, '..', 'assets', 'fc-cmp.js'), 'utf8');
const adsterraSource = fs.readFileSync(path.join(__dirname, '..', 'assets', 'adsterra-homepage.js'), 'utf8');
const homepageSource = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const { applyAdEligibility } = require('../scripts/adsense-ad-eligibility-pass.cjs');
const pagesStagedHomepage = applyAdEligibility(homepageSource);
assert.ok(pagesStagedHomepage.includes('id="fc-adsterra-banner"'), 'GitHub Pages ad-eligibility pass preserves the Adsterra homepage mount point');
assert.ok(pagesStagedHomepage.includes('/assets/adsterra-homepage.js?v=20261223-v2'), 'GitHub Pages ad-eligibility pass preserves the Adsterra loader reference');
assert.match(pagesStagedHomepage, /data-fc-enable-auto-ads="true"/, 'the substantive homepage remains eligible for the shared AdSense gate');
assert.doesNotMatch(pagesStagedHomepage, /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/i, 'the Pages ad-eligibility pass never leaves a direct AdSense loader');
assert.ok(source.includes("document.querySelectorAll('h1').length"), 'the page-level H1 is counted even when the homepage H1 is outside main');
assert.ok(homepageSource.includes('id="fc-adsterra-banner"'), 'homepage includes the Adsterra banner mount point');
assert.ok(homepageSource.includes('/assets/adsterra-homepage.js?v=20261223-v2'), 'homepage loads the versioned Adsterra loader');
assert.ok(adsterraSource.includes('a0735e9f445f28fdccbf6e4b00df3b3e'), 'the supplied Adsterra placement key is retained');
assert.match(source, /String\(window\.location\.hostname\s*\|\|\s*['"]['"]\)\.toLowerCase\(\) !== ['"]friendlycalculator\.in['"]/, 'only the canonical production hostname is eligible');
assert.match(source, /fcEnableAutoAds/, 'automatic ads require explicit page opt-in');
assert.match(source, /window\.__fcCmpLoaded\s*!==\s*true/, 'publisher loading is blocked until CMP initialization');
assert.match(source, /DOMContentLoaded/, 'loading waits for DOM readiness when needed');
assert.match(source, /pagead2?\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/, 'canonical publisher script URL is retained');
assert.doesNotMatch(source, /data-overlays/, 'bottom overlay/anchor ads are not requested, to avoid accidental clicks near controls');
assert.match(source, /\/assets\/ad-safety\.js/, 'the ad-safety guard loads with the ad script');
assert.match(source, /if\s*\(!main\)\s*return false/, 'the domain gate fails closed when main is absent');
assert.match(source, /document\.querySelectorAll\(['\"]h1['\"]\)\.length/, 'the page-level H1 is checked even when the homepage intro is outside main');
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
    querySelectorAll: selector => selector === 'h1' ? (h1 ? [{}] : []) : [],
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


function adsterraScripts(hostname, pathname, cmpLoaded, vendorConsent = false, hasSlot = true) {
  const inserted = [];
  const listeners = {};
  const slot = {
    dataset: {},
    hidden: false,
    children: [],
    appendChild(script) { this.children.push(script); inserted.push(script); },
    replaceChildren() { this.children = []; }
  };
  const document = {
    getElementById: id => id === 'fc-adsterra-banner' && hasSlot ? slot : null,
    createElement: tag => ({ tagName: tag.toUpperCase(), attributes: {}, setAttribute(name, value) { this.attributes[name] = value; } })
  };
  const window = {
    location: { hostname, pathname },
    __fcCmpLoaded: cmpLoaded,
    __fcAdsterraConsent: vendorConsent,
    atOptions: undefined,
    addEventListener: (event, handler) => { (listeners[event] ||= []).push(handler); },
    dispatch: event => (listeners[event] || []).forEach(handler => handler())
  };
  vm.runInNewContext(adsterraSource, { window, document });
  return {
    inserted, slot, window,
    dispatchCmpReady: () => { window.__fcCmpLoaded = true; window.dispatch('fc:cmp-ready'); },
    grantVendorConsent: () => { window.__fcAdsterraConsent = true; window.dispatch('fc:adsterra-consent-granted'); },
    revokeVendorConsent: () => window.dispatch('fc:adsterra-consent-revoked')
  };
}

let adResult = adsterraScripts('friendlycalculator.in', '/', true, false);
assert.equal(adResult.inserted.length, 0, 'CMP readiness alone is not Adsterra consent');
assert.equal(adResult.slot.hidden, true, 'the banner slot stays hidden until Adsterra consent is verified');
adResult.dispatchCmpReady();
assert.equal(adResult.inserted.length, 0, 'the CMP-ready event alone must not load a separate ad vendor');
adResult.grantVendorConsent();
assert.equal(adResult.inserted.length, 1, 'Adsterra loads only after the explicit vendor-consent signal');
assert.equal(adResult.inserted[0].src, 'https://bauval.org/22/a0735e9f445f28fdccbf6e4b00df3b3e');
assert.equal(adResult.inserted[0].attributes['data-cfasync'], 'false');
assert.equal(adResult.slot.dataset.loaded, 'true');
assert.equal(adResult.slot.hidden, false, 'the slot becomes visible only after consent');
adResult.revokeVendorConsent();
assert.equal(adResult.window.__fcAdsterraConsent, false, 'revocation clears the vendor consent flag');
assert.equal(adResult.slot.children.length, 0, 'revocation removes the embedded ad content');
assert.equal(adResult.slot.hidden, true, 'revocation hides the slot again');

const delayedCmp = adsterraScripts('friendlycalculator.in', '/', false, true);
assert.equal(delayedCmp.inserted.length, 0, 'vendor consent cannot bypass CMP readiness');
delayedCmp.dispatchCmpReady();
assert.equal(delayedCmp.inserted.length, 1, 'a previously verified consent may load after CMP readiness');

assert.equal(adsterraScripts('friendlycalculator.in', '/calculators/example.html', true, true).inserted.length, 0, 'Adsterra is homepage-only');
assert.equal(adsterraScripts('www.friendlycalculator.in', '/', true, true).inserted.length, 0, 'Adsterra is canonical-host-only');
assert.equal(adsterraScripts('friendlycalculator.in', '/', true, false, false).inserted.length, 0, 'Adsterra does nothing when the homepage placement is absent');
assert.doesNotMatch(adsterraSource, /__fcCmpEeaLike/, 'timezone-based region guesses are not treated as vendor consent');
assert.match(adsterraSource, /__fcAdsterraConsent === true/, 'the loader fails closed until a verified Adsterra consent adapter sets the explicit flag');
assert.ok(homepageSource.includes('data-fc-adsterra-slot hidden'), 'the server-rendered banner placement is hidden by default');
assert.ok(homepageSource.includes('.fc-adsterra-slot[hidden]{display:none!important}'), 'the hidden state cannot be overridden by the placement display rule');
console.log('PASS Adsterra loading requires canonical homepage placement, CMP readiness, and a separate explicit vendor-consent signal; revocation removes the ad.');

