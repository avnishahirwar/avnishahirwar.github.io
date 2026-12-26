const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('Friendly Calculator public badge kit provides safe attribution and separates verification', () => {
  const page = fs.readFileSync(path.join(root, 'partners/badges/index.html'), 'utf8');
  const resourceBadge = fs.readFileSync(path.join(root, 'assets/friendly-calculator-badge.svg'), 'utf8');
  const poweredBadge = fs.readFileSync(path.join(root, 'assets/friendly-calculator-powered-by.svg'), 'utf8');
  const partnerPage = fs.readFileSync(path.join(root, 'partners/index.html'), 'utf8');
  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');

  assert.match(page, /<title>Free Website Badge &amp; Verification \| Friendly Calculator<\/title>/);
  assert.match(page, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/partners\/badges\/">/);
  assert.match(page, /name="robots" content="index,follow/);
  assert.match(page, /name="twitter:image:alt"/);
  assert.match(page, /data-fc-enable-auto-ads="false"/);
  assert.match(page, /navigator\.clipboard\.writeText/);
  assert.match(page, /Copy HTML code/);
  assert.match(page, /Copy Markdown code/);
  assert.match(page, /written approval/i);
  assert.match(page, /official verification lookup/i);
  assert.ok(page.includes('href="/partners/verify/"'));
  assert.match(page, /href="\/calculator\/contact\.html#business-enquiry"/);
  assert.match(page, /friendlycalculator\.in\/assets\/friendly-calculator-badge\.svg/);
  assert.match(page, /friendlycalculator\.in\/assets\/friendly-calculator-powered-by\.svg/);
  assert.match(sitemap, /<loc>https:\/\/friendlycalculator\.in\/partners\/badges\/<\/loc>/);
  assert.match(partnerPage, /href="\/partners\/badges\/"/);

  for (const [name, svg] of [['resource', resourceBadge], ['powered-by', poweredBadge]]) {
    assert.match(svg, /<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, name + ' badge must be a valid SVG document');
    assert.match(svg, /viewBox="0 0 320 72"/, name + ' badge must preserve its documented dimensions');
    assert.doesNotMatch(svg, /Verified Partner|Certified|Endorsed/i, name + ' attribution asset must not imply verification');
  }
  assert.match(resourceBadge, /FREE ONLINE CALCULATORS/);
  assert.match(poweredBadge, /POWERED BY/);
});

test('Friendly Calculator Powered by badge is conditional on a real calculator embed', () => {
  const page = fs.readFileSync(path.join(root, 'partners/badges/index.html'), 'utf8');
  assert.match(page, /only on a page that displays a live calculator embedded from Friendly Calculator/i);
  assert.match(page, /Keep the calculator's own visible provider attribution/i);
  assert.match(page, /does not replace it/i);
});

test('public badge snippets use safe external-link attributes', () => {
  const page = fs.readFileSync(path.join(root, 'partners/badges/index.html'), 'utf8');
  const snippets = [...page.matchAll(/&lt;a href="https:\/\/friendlycalculator\.in[^"]*" target="_blank" rel="noopener noreferrer"/g)];
  assert.equal(snippets.length, 2, 'Both HTML snippets must use target=_blank with noopener and noreferrer');
});
