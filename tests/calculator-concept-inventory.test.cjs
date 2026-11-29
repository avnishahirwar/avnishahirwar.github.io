'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { buildInventory, normalizeTitle, renderMarkdown } = require('../scripts/audit-calculator-concepts.cjs');

function write(root, relative, html) {
  const file = path.join(root, relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}
function page({ title, canonical, alternates = '', robots = '', extra = '' }) {
  return `<!doctype html><html><head><title>${title}</title>
    ${canonical ? `<link rel="canonical" href="${canonical}">` : ''}
    ${robots ? `<meta name="robots" content="${robots}">` : ''}
    ${alternates}
    ${extra}
  </head><body><h1>${title}</h1></body></html>`;
}

test('normalizes brand and punctuation for manual duplicate-title review', () => {
  assert.equal(normalizeTitle('Basic Calculator | Friendly Calculator'), 'basic calculator');
  assert.equal(normalizeTitle('Basic-Calculator: FRIENDLY CALCULATOR'), 'basic calculator');
});

test('separates English concept candidates, localized alternates, aliases, redirects and noindex routes', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-concepts-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const en = 'https://friendlycalculator.in/calculators/basic-calculator.html';
  const hi = 'https://friendlycalculator.in/hi/calculators/basic-calculator.html';
  const es = 'https://friendlycalculator.in/es/calculators/basic-calculator.html';
  const alternates = [
    '<link rel="alternate" hreflang="en" href="' + en + '">',
    '<link rel="alternate" hreflang="hi" href="' + hi + '">',
    '<link rel="alternate" hreflang="es" href="' + es + '">'
  ].join('');
  write(root, 'calculators/basic-calculator.html', page({ title: 'Basic Calculator | Friendly Calculator', canonical: en, alternates }));
  write(root, 'calculators/basic-calculator-online.html', page({ title: 'Basic Calculator — Friendly Calculator', canonical: 'https://friendlycalculator.in/calculators/basic-calculator-online.html' }));
  write(root, 'calculators/basic-calculator-alias.html', page({ title: 'Basic Calculator Alias', canonical: en }));
  write(root, 'calculators/old-basic-calculator.html', page({ title: 'Old Basic Calculator', canonical: 'https://friendlycalculator.in/calculators/old-basic-calculator.html', robots: 'noindex,follow', extra: '<meta http-equiv="refresh" content="0;url=/calculators/basic-calculator.html">' }));
  write(root, 'calculators/draft-calculator.html', page({ title: 'Draft Calculator', canonical: 'https://friendlycalculator.in/calculators/draft-calculator.html', robots: 'noindex,follow' }));
  write(root, 'hi/calculators/basic-calculator.html', page({ title: 'मूल कैलकुलेटर', canonical: hi, alternates }));
  write(root, 'es/calculators/basic-calculator.html', page({ title: 'Calculadora básica', canonical: es, alternates }));
  write(root, 'hi/calculators/unmatched-tool.html', page({ title: 'Unmatched Tool', canonical: 'https://friendlycalculator.in/hi/calculators/unmatched-tool.html' }));

  const report = buildInventory(root);
  assert.equal(report.counts.routesScanned, 8);
  assert.equal(report.counts.redirectOnlyExcluded, 1);
  assert.equal(report.counts.englishSelfCanonicalIndexablePages, 2);
  assert.equal(report.counts.localizedSelfCanonicalIndexablePages, 3);
  assert.equal(report.counts.localizedPagesMatchedToEnglishAlternates, 2);
  assert.equal(report.counts.localizedPagesWithoutEnglishAlternateMatch, 1);
  assert.equal(report.counts.canonicalAliases, 1);
  assert.equal(report.counts.noindexRoutes, 1);
  assert.equal(report.counts.possibleDuplicateEnglishTitleGroups, 1);
  assert.equal(report.possibleDuplicateEnglishTitleGroups[0].paths.length, 2);
  const markdown = renderMarkdown(report);
  assert.match(markdown, /manual review only/i);
  assert.match(markdown, /not a verified count of unique calculator concepts/i);
  assert.match(markdown, /unmatched-tool.html/);
});
