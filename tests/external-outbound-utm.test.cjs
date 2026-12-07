'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets', 'site-shell.js'), 'utf8');

test('shared site shell tags external links with referral attribution', () => {
  assert.match(source, /tagExternalLink=link=>/, 'shared shell contains the outbound-link attribution module');
  assert.match(source, /url\.searchParams\.has\("utm_source"\)/, 'existing source attribution is preserved');
  assert.match(source, /url\.searchParams\.set\("utm_source","friendlycalculator\.in"\)/, 'missing source attribution is added');
  assert.match(source, /url\.searchParams\.has\("utm_medium"\)/, 'existing medium attribution is preserved');
  assert.match(source, /url\.searchParams\.set\("utm_medium","referral"\)/, 'missing referral medium is added');
  assert.match(source, /isFriendlyCalculatorDomain\(url\.hostname\)/, 'Friendly Calculator subdomains are excluded');
  assert.match(source, /new MutationObserver/, 'dynamically inserted links are observed');
  assert.match(source, /window\.gtag\("event","outbound_click",\{link_domain:url\.hostname\.toLowerCase\(\),outbound:!0\}\)/,
    'outbound analytics records only the destination domain, not the full URL');
  assert.doesNotMatch(source, /outbound_click.{0,240}link_url/, 'outbound analytics must not send full URLs or query values');
});
