'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets', 'site-shell.js'), 'utf8');

test('shared shell tags external HTTP(S) links without changing internal Friendly Calculator links', () => {
  assert.ok(source.includes('const isFriendlyCalculatorDomain='), 'shared shell should define the Friendly Calculator host guard');
  assert.ok(source.includes('host==="friendlycalculator.in"||host.endsWith(".friendlycalculator.in")'), 'all first-party subdomains must remain untagged');
  assert.ok(source.includes('return!/^https?:$/.test(url.protocol)||isFriendlyCalculatorDomain(url.hostname)?null:url'), 'only external HTTP(S) links are eligible');
  assert.ok(source.includes('link.hasAttribute("download")'), 'download links must remain unchanged');
});

test('outbound UTM attribution preserves existing values and fills only missing fields', () => {
  assert.ok(source.includes('url.searchParams.has("utm_source")||url.searchParams.set("utm_source","friendlycalculator.in")'));
  assert.ok(source.includes('url.searchParams.has("utm_medium")||url.searchParams.set("utm_medium","referral")'));
  assert.ok(source.includes('link.setAttribute("href",url.toString())'), 'URL mutation retains existing query strings and fragments');
});

test('outbound attribution observes links added or edited after initial page load', () => {
  assert.ok(source.includes('new MutationObserver(records=>'), 'dynamic links should be observed');
  assert.ok(source.includes('attributeFilter:["href"]'), 'href changes should be observed');
  assert.ok(source.includes('document.readyState==="loading"?document.addEventListener("DOMContentLoaded",initialiseOutboundTracking'));
});

test('outbound click analytics sends only the destination domain, never URL query values', () => {
  assert.ok(source.includes('document.addEventListener("click",event=>'));
  assert.ok(source.includes('window.gtag("event","outbound_click",{link_domain:url.hostname.toLowerCase(),outbound:!0})'));
  assert.doesNotMatch(source, /link_url:/, 'full outbound URLs and query parameters must not be sent to analytics');
});
