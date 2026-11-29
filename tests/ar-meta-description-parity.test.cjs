const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const arabicCalculatorDir = path.join(root, 'ar', 'calculators');
const targetedPages = [
  'absolute-return-calculator.html',
  'age-difference-calculator.html',
  'bmi-calculator.html',
  'bonus-calculator.html',
  'business-loan-emi-calculator.html',
  'cagr-calculator.html',
  'cgpa-to-percentage-calculator.html',
  'compound-interest-calculator.html',
  'credit-utilization-calculator.html',
  'factorial-calculator.html',
  'fd-calculator.html',
  'fuel-cost-calculator.html',
  'hours-to-minutes-calculator.html',
  'loan-emi-calculator.html',
  'nsc-calculator.html',
  'percentage-calculator.html',
  'post-office-mis-calculator.html',
  'profit-loss-calculator.html',
  'real-return-calculator.html',
  'scss-calculator.html',
  'simple-interest-calculator.html',
  'sip-calculator.html',
  'split-bill-calculator.html',
  'square-root-calculator.html',
  'swp-calculator.html',
  'unit-converter.html',
];

function getMetaContent(html, attribute, value) {
  const escapedAttribute = attribute.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedValue = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    `<meta\\s+${escapedAttribute}=["']${escapedValue}["']\\s+content=["']([^"']*)["']`,
    'i',
  );
  return (html.match(pattern) || [])[1] || null;
}

test('no Arabic calculator description contains the English site-name suffix', () => {
  const files = fs.readdirSync(arabicCalculatorDir).filter(name => name.endsWith('.html'));
  assert.ok(files.length > 0, 'Arabic calculator directory must contain HTML pages');

  const offenders = [];
  for (const file of files) {
    const html = fs.readFileSync(path.join(arabicCalculatorDir, file), 'utf8');
    const description = getMetaContent(html, 'name', 'description');
    if (description && / on Friendly Calculator\\.$/.test(description)) {
      offenders.push(file);
    }
  }

  assert.deepEqual(offenders, [], 'Remove the non-localized site-name suffix from Arabic meta descriptions');
});

test('the 26 corrected Arabic calculator pages keep description, Open Graph and Twitter copy aligned', () => {
  for (const file of targetedPages) {
    const html = fs.readFileSync(path.join(arabicCalculatorDir, file), 'utf8');
    const description = getMetaContent(html, 'name', 'description');
    const ogDescription = getMetaContent(html, 'property', 'og:description');
    const twitterDescription = getMetaContent(html, 'name', 'twitter:description');

    assert.ok(description, file + ': meta description missing');
    assert.ok(ogDescription, file + ': og:description missing');
    assert.ok(twitterDescription, file + ': twitter:description missing');
    assert.equal(description, ogDescription, file + ': description and Open Graph copy differ');
    assert.equal(description, twitterDescription, file + ': description and Twitter copy differ');
    assert.doesNotMatch(description, / on Friendly Calculator\\.$/);
  }
});
