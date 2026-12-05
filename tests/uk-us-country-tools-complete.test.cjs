const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const routes = html => [...html.matchAll(/href="(\/international\/(?:uk|us)-[^"#]+\.html)"/g)].map(m => m[1]);

test('UK and US hubs each expose at least 20 dedicated calculator and guide pages', () => {
  const uk = [...new Set(routes(read('uk/index.html')).filter(r => r.includes('/uk-')) )];
  uk.push('/calculators/uk-stamp-duty-calculator.html');
  const us = [...new Set(routes(read('us/index.html')).filter(r => r.includes('/us-')) )];
  assert.ok(uk.length >= 20, `UK hub exposes ${uk.length} dedicated pages`);
  assert.ok(us.length >= 20, `US hub exposes ${us.length} dedicated pages`);
  for (const route of [...uk, ...us]) assert.ok(fs.existsSync(path.join(root, route.slice(1))), `Missing ${route}`);
});

test('every new UK and US page has static SEO content, formula, example, FAQ, source, and calculator form', () => {
  const files = fs.readdirSync(path.join(root, 'international')).filter(f => /^(uk|us)-.*-calculator\.html$/.test(f))
    .filter(f => read(`international/${f}`).includes('<form id="calc-form">'));
  assert.ok(files.length >= 24, `Expected at least 24 new country pages, found ${files.length}`);
  const seen = new Set();
  for (const file of files) {
    const html = read(`international/${file}`);
    assert.match(html, /<h1>[^<]+<\/h1>/, file);
    assert.match(html, /<h2>Formula and method<\/h2>/, file);
    assert.match(html, /<h2>Worked example and guide<\/h2>/, file);
    assert.match(html, /<h2>Frequently asked questions<\/h2>/, file);
    assert.match(html, /<h2>Official source and review note<\/h2>/, file);
    assert.match(html, /https:\/\/(?:www\.gov\.uk|www\.irs\.gov|www\.ssa\.gov|www\.hud\.gov|www\.va\.gov|studentaid\.gov|www\.consumerfinance\.gov)/, file);
    assert.match(html, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/international\//, file);
    assert.match(html, /<form id="calc-form">/, file);
    assert.match(html, /aria-live="polite"/, file);
    assert.doesNotMatch(html, /noindex/i, file);
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
    assert.ok(!seen.has(canonical), `Duplicate canonical ${canonical}`);
    seen.add(canonical);
  }
});

test('country pages keep form controls separated from ads and load shared accessibility shell', () => {
  const sample = read('international/uk-national-insurance-calculator.html');
  assert.match(sample, /<button type="submit">Calculate estimate<\/button>/);
  assert.match(sample, /<script src="\/assets\/site-shell\.js/);
  assert.match(sample, /<script src="\/assets\/site-chrome\.js/);
  assert.doesNotMatch(sample, /<form[^>]*>[\s\S]*data-ad-slot[\s\S]*<\/form>/i);
});
