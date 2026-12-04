'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets', 'adsense-domain-gate.js'), 'utf8');
assert.match(source, /window\.location\.hostname\.toLowerCase\(\)\s*!==\s*['"]friendlycalculator\.in['"]/, 'only the canonical production hostname is eligible');
assert.match(source, /fcEnableAutoAds/, 'automatic ads require explicit page opt-in');
assert.match(source, /pagead2?\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/, 'canonical publisher script URL is retained');
assert.doesNotMatch(source, /data-overlays/, 'bottom overlay/anchor ads are not requested, to avoid accidental clicks near controls');
assert.match(source, /\/assets\/ad-safety\.js/, 'the ad-safety guard loads with the ad script');

function injectedScripts(hostname, optIn = false) {
  const inserted = [];
  const document = {
    documentElement: { dataset: optIn ? { fcEnableAutoAds: 'true' } : {} },
    querySelector: () => null,
    createElement: tag => ({ tagName: tag.toUpperCase(), attributes: {}, setAttribute(name, value) { this.attributes[name] = value; } }),
    head: { appendChild: script => inserted.push(script) }
  };
  vm.runInNewContext(source, { window: { location: { hostname } }, document });
  return inserted;
}

const production = injectedScripts('friendlycalculator.in', true);
assert.equal(production.length, 2, 'production opt-in pages load the publisher script and the ad-safety guard');
assert.equal(production[0].src, 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7201974268016404');
assert.equal(production[0].crossOrigin, 'anonymous');
assert.equal(production[0].attributes['data-overlays'], undefined);
assert.equal(production[1].src, '/assets/ad-safety.js');
assert.equal(injectedScripts('friendlycalculator.in', false).length, 0, 'production pages stay opt-in');
for (const hostname of ['www.friendlycalculator.in', 'branch.pages.dev', 'friendlycalculator.in.example.com']) {
  assert.equal(injectedScripts(hostname, true).length, 0, hostname + ' must not load publisher ads');
}
console.log('PASS AdSense script is restricted to friendlycalculator.in and explicit production opt-in; localhost and preview hosts are excluded.');
