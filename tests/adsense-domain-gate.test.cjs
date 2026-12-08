'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets', 'adsense-domain-gate.js'), 'utf8');
const shellSource = fs.readFileSync(path.join(__dirname, '..', 'assets', 'site-shell.js'), 'utf8');
assert.match(source, /window\.__fcCmpLoaded\s*!==\s*true/, 'ads wait until the CMP has set Consent Mode defaults');
assert.match(source, /DOMContentLoaded/, 'deferred CMP scripts are allowed to execute before the ad request');
assert.match(source, /window\.location\.hostname\.toLowerCase\(\)\s*!==\s*['"]friendlycalculator\.in['"]/, 'only the canonical production hostname is eligible');
assert.match(source, /fcEnableAutoAds/, 'automatic ads require explicit page opt-in');
assert.match(source, /pagead2?\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/, 'canonical publisher script URL is retained');
assert.doesNotMatch(source, /data-overlays/, 'bottom overlay/anchor ads are not requested, to avoid accidental clicks near controls');
assert.match(source, /\/assets\/ad-safety\.js/, 'the ad-safety guard loads with the ad script');
assert.match(source, /if\s*\(!main\)\s*return false/, 'the domain gate fails closed when main is absent');
assert.ok(shellSource.includes('const isProductionAdHost=String(window.location.hostname||\" \").toLowerCase()===\"friendlycalculator.in\"') === false || shellSource.includes('const isProductionAdHost=String(window.location.hostname||\"\").toLowerCase()===\"friendlycalculator.in\"'), 'the site-shell ad gate is restricted to the canonical production host');
assert.ok(shellSource.includes('adsOptedIn=document.documentElement.dataset.fcEnableAutoAds===\"true\"'), 'the site-shell ad gate requires explicit page opt-in');
assert.ok(shellSource.includes('if(isProductionAdHost&&adsOptedIn&&(()=>{'), 'the site-shell ad gate combines host, opt-in, and content checks');
assert.ok(shellSource.includes('const main=document.querySelector(\"main\");return main?String(main.innerText||main.textContent||\"\").trim().split(/\\s+/).filter(Boolean).length>=400:!1'), 'the minified site-shell gate fails closed when main is absent and enforces the 400-word threshold');

function injectedScripts(hostname, { optIn = true, main = true, words = 400, robots = 'index,follow', cmpReady = true } = {}) {
  const inserted = [];
  const content = Array.from({ length: words }, (_, i) => 'word' + i).join(' ');
  const window = { location: { hostname }, __fcCmpLoaded: cmpReady };
  const document = {
    readyState: 'complete',
    documentElement: { dataset: optIn ? { fcEnableAutoAds: 'true' } : {} },
    querySelector: selector => {
      if (selector === 'meta[name="robots"]') return robots == null ? null : { getAttribute: () => robots };
      if (selector === 'main') return main ? { innerText: content, textContent: content } : null;
      if (selector.includes('adsbygoogle.js')) return null;
      return null;
    },
    createElement: tag => ({ tagName: tag.toUpperCase(), attributes: {}, setAttribute(name, value) { this.attributes[name] = value; } }),
    head: { appendChild: script => inserted.push(script) },
    addEventListener() {}
  };
  vm.runInNewContext(source, { window, document });
  return inserted;
}

const production = injectedScripts('friendlycalculator.in');
assert.equal(production.length, 2, 'eligible production opt-in pages load the publisher script and the ad-safety guard');
assert.equal(production[0].src, 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7201974268016404');
assert.equal(production[0].crossOrigin, 'anonymous');
assert.equal(production[1].src, '/assets/ad-safety.js');
assert.equal(injectedScripts('friendlycalculator.in', { optIn: false }).length, 0, 'production pages stay opt-in');
assert.equal(injectedScripts('friendlycalculator.in', { main: false }).length, 0, 'missing main content fails closed');
assert.equal(injectedScripts('friendlycalculator.in', { robots: 'noindex,follow' }).length, 0, 'noindex pages never load ads');
assert.equal(injectedScripts('friendlycalculator.in', { words: 399 }).length, 0, 'pages below 400 main-content words never load ads');
assert.equal(injectedScripts('friendlycalculator.in', { words: 400 }).length, 2, 'pages at the minimum content threshold may load ads');
assert.equal(injectedScripts('friendlycalculator.in', { cmpReady: false }).length, 0, 'missing or failed CMP defaults fail closed');
for (const hostname of ['www.friendlycalculator.in', 'branch.pages.dev', 'friendlycalculator.in.example.com']) {
  assert.equal(injectedScripts(hostname).length, 0, hostname + ' must not load publisher ads');
}

// A page where the gate appears before the deferred CMP must not request ads
// until DOMContentLoaded, after all deferred scripts have executed.
{
  const inserted = [];
  let domReady;
  const window = { location: { hostname: 'friendlycalculator.in' }, __fcCmpLoaded: false };
  const content = Array.from({ length: 400 }, (_, i) => 'word' + i).join(' ');
  const document = {
    readyState: 'interactive',
    documentElement: { dataset: { fcEnableAutoAds: 'true' } },
    querySelector: selector => {
      if (selector === 'meta[name="robots"]') return { getAttribute: () => 'index,follow' };
      if (selector === 'main') return { innerText: content, textContent: content };
      if (selector.includes('adsbygoogle.js')) return null;
      return null;
    },
    createElement: tag => ({ tagName: tag.toUpperCase() }),
    head: { appendChild: script => inserted.push(script) },
    addEventListener: (name, callback) => { if (name === 'DOMContentLoaded') domReady = callback; }
  };
  vm.runInNewContext(source, { window, document });
  assert.equal(inserted.length, 0, 'ad requests wait while deferred CMP has not run');
  assert.equal(typeof domReady, 'function', 'the gate waits for DOMContentLoaded');
  window.__fcCmpLoaded = true;
  domReady();
  assert.equal(inserted.length, 2, 'ads load only after the CMP default consent state is ready');
}

console.log('PASS AdSense loading requires CMP readiness, canonical host, explicit opt-in, a main region, indexability, and at least 400 main-content words.');
