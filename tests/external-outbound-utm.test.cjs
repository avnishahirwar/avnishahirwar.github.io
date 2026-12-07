'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets', 'site-shell.js'), 'utf8');

test('shared site shell implements safe outbound UTM attribution', () => {
  assert.ok(source.includes('if(isProductionAnalyticsHost){const isFriendlyCalculatorDomain'), 'outbound attribution must be production-gated');
  assert.ok(source.includes('url.searchParams.has("utm_source")||url.searchParams.set("utm_source","friendlycalculator.in")'), 'existing source attribution must be preserved');
  assert.ok(source.includes('url.searchParams.has("utm_medium")||url.searchParams.set("utm_medium","referral")'), 'existing medium attribution must be preserved');
  assert.ok(source.includes('link.hasAttribute("download")'), 'download links must not be rewritten');
  assert.ok(source.includes('new MutationObserver(records=>'), 'dynamically inserted links must be handled');
  assert.ok(source.includes('link_domain:url.hostname.toLowerCase(),outbound:!0'), 'analytics should record only the external domain');
  assert.ok(!source.includes('link_url:url.toString()'), 'analytics must not send full outbound URLs or query values');
});

test('outbound attribution is restricted to the canonical production analytics host', () => {
  assert.ok(source.includes('isProductionAnalyticsHost=["friendlycalculator.in","www.friendlycalculator.in"].includes(location.hostname.toLowerCase())'), 'preview and unrelated hosts must not be modified');
});
