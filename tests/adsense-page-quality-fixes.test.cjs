'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const audit = JSON.parse(fs.readFileSync(path.join(root, 'docs/artifacts/adsense-page-quality-audit.json'), 'utf8'));
const read = file => fs.readFileSync(path.join(root, 'calculators', file), 'utf8');
const noindex = html => /<meta\b[^>]*\bname\s*=\s*["'](?:robots|googlebot)["'][^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b/i.test(html) || /<meta\b[^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b[^"']*["'][^>]*\bname\s*=\s*["'](?:robots|googlebot)["']/i.test(html);
const meta = (html, name) => (html.match(new RegExp(`<meta\\b[^>]*\\bname=["']${name}["'][^>]*>`, 'i')) || [''])[0];
const content = tag => (tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i) || [, ''])[1].trim().toLowerCase();

for (const row of audit.noindexReviewCandidates) {
  test(`hard-thin review route is safely noindex: ${row.file}`, () => {
    const html = read(row.file);
    assert.equal(noindex(html), true);
    assert.match(html, /data-fc-quality-review="hard-thin"/);
  });
}

test('active calculator metadata has no duplicate descriptions or non-self canonicals', () => {
  const descriptions = new Map();
  for (const file of fs.readdirSync(path.join(root, 'calculators')).filter(x => x.endsWith('.html'))) {
    const html = read(file);
    if (noindex(html)) continue;
    const d = content(meta(html, 'description'));
    if (d) descriptions.set(d, (descriptions.get(d) || 0) + 1);
    const canonical = (html.match(/<link\b[^>]*\brel=["']canonical["'][^>]*\bhref=["']([^"']+)["']/i) || [, ''])[1];
    assert.equal(canonical, `https://friendlycalculator.in/calculators/${file}`, `${file} must be self-canonical`);
  }
  assert.equal([...descriptions.values()].some(count => count > 1), false);
});

test('quality automation preserves managed noindex markers', () => {
  const source = fs.readFileSync(path.join(root, 'scripts/adsense-quality-pass.cjs'), 'utf8');
  assert.match(source, /hasManagedNoindex/);
  assert.match(source, /data-fc-quality-review/);
  assert.match(source, /data-fc-seo-consolidation/);
});
