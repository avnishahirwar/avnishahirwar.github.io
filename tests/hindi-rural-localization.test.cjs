const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const slugs = [
  'crop-cost-profit-calculator','kcc-interest-calculator','livestock-cost-profit-calculator',
  'crop-yield-sale-value-calculator','pm-kisan-eligibility-checker','ayushman-bharat-eligibility-checker',
  'apy-eligibility-pension-planner','pmay-eligibility-checker','mudra-loan-category-emi-calculator',
  'mp-ladli-behna-eligibility-checker','job-change-take-home-salary-calculator','first-job-salary-calculator'
];

test('all 12 new Hindi rural, scheme and career calculator pages exist and are localized', () => {
  for (const slug of slugs) {
    const file = path.join(root, 'hi', 'calculators', slug + '.html');
    assert.ok(fs.existsSync(file), 'missing Hindi page: ' + slug);
    const html = fs.readFileSync(file, 'utf8');
    assert.match(html, /<html lang="hi"(?:\s[^>]*)?>/);
    assert.ok(html.includes('https://friendlycalculator.in/hi/calculators/' + slug + '.html'));
    const title = html.split('<title>')[1]?.split('</title>')[0] || '';
    assert.ok(/[ऀ-ॿ]/.test(title), 'title is not Hindi: ' + slug);
    assert.ok(html.includes('/assets/rural-tools.js'));
  }
});

test('shared rural calculator runtime translates field and result labels for Hindi pages', () => {
  const runtime = fs.readFileSync(path.join(root, 'assets', 'rural-tools.js'), 'utf8');
  assert.ok(runtime.includes("document.documentElement.lang==='hi'"));
  for (const label of ['खेती का क्षेत्रफल (एकड़)', 'बकाया KCC राशि (₹)', 'अनुमानित मासिक EMI', 'अनुमानित मासिक इन-हैंड वेतन']) {
    assert.ok(runtime.includes(label), 'missing Hindi runtime label: ' + label);
  }
});

test('Hindi locale sitemap includes localized calculators according to their robots directive', () => {
  const sitemap = fs.readFileSync(path.join(root, 'sitemap-hi.xml'), 'utf8');
  const localeSitemapIndex = fs.readFileSync(path.join(root, 'sitemap-locales.xml'), 'utf8');
  assert.ok(localeSitemapIndex.includes('https://friendlycalculator.in/sitemap-hi.xml'));
  for (const slug of slugs) {
    const html = fs.readFileSync(path.join(root, 'hi', 'calculators', slug + '.html'), 'utf8');
    const head = html.slice(0, html.indexOf('</head>'));
    const noindex = /<meta\s+name="robots"\s+content="noindex/i.test(head);
    const included = sitemap.includes('/hi/calculators/' + slug + '.html');
    assert.equal(included, !noindex, `${slug}: sitemap inclusion must match its robots directive`);
  }
});
