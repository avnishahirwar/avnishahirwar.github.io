'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8');
const serviceWorker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

const count = (source, value) => source.split(value).length - 1;

test('official AI-Powered maker badge is present in both public Footer render paths', () => {
  const listingUrl = 'https://ai-powered.com/mcp/friendly-calculator?utm_source=badge';
  const badgeImageUrl = 'https://ai-powered.com/badge/featured/friendly-calculator.svg?votes=1';

  assert.equal(count(shell, listingUrl), 2, 'Canonical and fail-safe Footers must both link to the official listing.');
  assert.equal(count(shell, badgeImageUrl), 2, 'Canonical and fail-safe Footers must both load the official badge image.');
  assert.ok(shell.includes('badge.className="fc-ai-powered-badge-wrap"'), 'Fail-safe Footer must create the badge wrapper.');
  assert.ok(shell.includes('class="fc-ai-powered-badge-wrap"'), 'Canonical Footer must render the badge wrapper.');
  assert.ok(shell.includes('badge.innerHTML=\'<a class="fc-ai-powered-badge"'), 'Fail-safe Footer must render the official badge anchor.');
  assert.ok(shell.includes('alt="Friendly Calculator on AI-Powered"'), 'Badge must have descriptive alternative text.');
  assert.ok(shell.includes('target="_blank" rel="noopener noreferrer"'), 'External badge link must use safe new-tab attributes.');
  assert.ok(shell.includes('width="250" height="54"'), 'Badge image must retain the supplied dimensions.');
  assert.ok(shell.includes('inner.append(intro,nav2,badge,copyright)'), 'Fail-safe badge must be additive and retain the existing footer content.');
  assert.ok(shell.includes('footerNavigation.appendChild(trigger)'), 'Existing Footer Settings placement must remain intact.');
  assert.ok(shell.includes('[ "Sitemap"') || shell.includes('["Sitemap","/sitemap.html"]') || shell.includes('"/sitemap.html"'), 'Existing Sitemap destination must remain in the Footer source.');
});

test('AI-Powered badge styling and installed-site cache refresh are present', () => {
  assert.ok(css.includes('footer.fc-global-footer .fc-ai-powered-badge-wrap{'), 'Badge wrapper must have shared Footer styling.');
  assert.ok(css.includes('footer.fc-global-footer .fc-ai-powered-badge img{'), 'Badge image must have dedicated sizing rules.');
  assert.ok(css.includes('width:250px!important') && css.includes('height:54px!important'), 'Badge dimensions must be retained responsively.');
  assert.ok(css.includes('.fc-ai-powered-badge:focus-visible'), 'Badge link must retain visible keyboard focus styling.');
  assert.ok(serviceWorker.includes("friendly-calculator-public-v31"), 'PWA cache must be refreshed for the new shared Footer.');
});
