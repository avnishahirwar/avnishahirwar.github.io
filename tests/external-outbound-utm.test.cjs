'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets', 'site-shell.js'), 'utf8');

test('shared site shell tags external links with referral attribution', () => {
  assert.ok(source.includes('tagExternalLink=link=>'), 'shared shell contains the outbound-link attribution module');
  assert.ok(source.includes('url.searchParams.has("utm_source")'), 'existing source attribution is preserved');
  assert.ok(source.includes('url.searchParams.set("utm_source","friendlycalculator.in")'), 'missing source attribution is added');
  assert.ok(source.includes('url.searchParams.has("utm_medium")'), 'existing medium attribution is preserved');
  assert.ok(source.includes('url.searchParams.set("utm_medium","referral")'), 'missing referral medium is added');
  assert.ok(source.includes('isFriendlyCalculatorDomain(url.hostname)'), 'Friendly Calculator subdomains are excluded');
  assert.ok(source.includes('new MutationObserver'), 'dynamically inserted links are observed');
  assert.ok(source.includes('window.gtag("event","outbound_click",{link_domain:url.hostname.toLowerCase(),outbound:!0})'),
    'outbound analytics records only the destination domain, not the full URL');
  assert.doesNotMatch(source, /outbound_click.{0,240}link_url/, 'outbound analytics must not send full URLs or query values');
});
