const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

function faqData(html, label) {
  const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const parsed = scripts.map(match => JSON.parse(match[1]));
  const faq = parsed.find(item => item['@type'] === 'FAQPage');
  assert.ok(faq, label + ' must publish FAQPage data for its visible FAQ section');
  return faq.mainEntity.map(item => item.name);
}

function visibleFaqs(html) {
  return [...html.matchAll(/<summary[^>]*>([\s\S]*?)<\/summary>/gi)]
    .map(match => match[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim());
}

test('Salary Calculator gives schedule-specific gross-pay examples and accurate scope', () => {
  const html = read('calculators/salary-calculator.html');
  assert.ok(html.includes('rel="canonical" href="https://friendlycalculator.in/calculators/salary-calculator.html"'));
  assert.ok(html.includes('Last reviewed: 29 November 2026'));
  assert.ok(html.includes('href="/#calc-salary-monthly"'));
  for (const value of ['₹1,363.64','₹170.45','₹1,153.85','₹144.23','₹30,000 × 12 = ₹3,60,000']) assert.ok(html.includes(value), 'Missing salary example value: ' + value);
  assert.ok(html.includes('does not subtract income tax'));
  assert.ok(html.includes('does not reconcile those components or calculate overtime'));
  assert.ok(!html.includes('Explore all 3,994 calculators'));
  assert.deepEqual(faqData(html, 'Salary Calculator'), visibleFaqs(html));
  assert.equal(visibleFaqs(html).length, 5);
});

test('Graphing Calculator includes a reproducible quadratic table and explains its limits', () => {
  const html = read('calculators/graphing-calculator.html');
  assert.ok(html.includes('rel="canonical" href="https://friendlycalculator.in/calculators/graphing-calculator.html"'));
  assert.ok(html.includes('id="graph-form"'));
  assert.ok(html.includes('id="graph-canvas"'));
  assert.ok(html.includes('assets/graphing-calculator.js'));
  assert.ok(html.includes('Worked example: read the graph of y = x² − 4'));
  for (const value of ['(−2)² − 4','(−1)² − 4','0² − 4','1² − 4','2² − 4','(−2, 0)','(2, 0)','(0, −4)','y ≥ −4']) assert.ok(html.includes(value), 'Missing graph example detail: ' + value);
  assert.ok(html.includes('openstax.org/books/algebra-and-trigonometry-2e/pages/5-1-quadratic-functions'));
  assert.ok(html.includes('does not prove exact roots'));
  assert.deepEqual(faqData(html, 'Graphing Calculator'), visibleFaqs(html));
  assert.equal(visibleFaqs(html).length, 8);
});

test('Accuracy Calculator explains its count-based metric with a reproducible worked example', () => {
  const html = read('calculators/accuracy-calculator.html');
  assert.ok(html.includes('rel="canonical" href="https://friendlycalculator.in/calculators/accuracy-calculator.html"'));
  assert.ok(html.includes('data-calculator="accuracy"'));
  assert.ok(html.includes('id="fcNewCalc"'));
  assert.ok(html.includes('assets/keyword-calculators.js'));
  assert.ok(html.includes('assets/site-shell.js'));
  assert.ok(html.includes('Accuracy rate (%) = (Correct results ÷ Total observations) × 100'));
  for (const value of ['100 − 92 = 8','(92 ÷ 100) × 100 = <strong>92%</strong>','(8 ÷ 100) × 100 = <strong>8%</strong>']) {
    assert.ok(html.includes(value), 'Missing accuracy example detail: ' + value);
  }
  assert.ok(html.includes('imbalanced datasets'));
  assert.ok(html.includes('developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall'));
  assert.ok(html.includes('nist.gov/glossary-term/36846'));
  assert.ok(!html.includes('Enter the requested values. For lists, use the separators described in the input label.'));
  assert.deepEqual(faqData(html, 'Accuracy Calculator'), visibleFaqs(html));
  assert.equal(visibleFaqs(html).length, 5);
});


test('Lumpsum Investment Calculator explains its fixed-rate compounding model and assumptions', () => {
  const html = read('calculators/lumpsum-investment-calculator.html');
  assert.ok(html.includes('rel="canonical" href="https://friendlycalculator.in/calculators/lumpsum-investment-calculator.html"'));
  assert.ok(html.includes('name="robots" content="index,follow,max-image-preview:large"'));
  assert.ok(html.includes('id="calcForm"'));
  assert.ok(html.includes('id="principal"'));
  assert.ok(html.includes('id="rate"'));
  assert.ok(html.includes('id="years"'));
  assert.ok(html.includes('id="frequency" name="frequency" type="number" min="1" step="1"'));
  assert.ok(html.includes('FV = P × (1 + r/n)'));
  assert.ok(html.includes('₹2,59,374.25'));
  assert.ok(html.includes('₹1,59,374.25'));
  assert.ok(html.includes('Compounding periods per year must be a positive whole number'));
  assert.ok(html.includes('investor.sebi.gov.in'));
  assert.ok(html.includes('amfiindia.com/investor/knowledge-center-info?zoneName=riskInMutualFunds'));
  assert.ok(html.includes('does not model recurring monthly contributions'));
  assert.ok(html.includes('mutual fund returns are not guaranteed'));
  assert.deepEqual(faqData(html, 'Lumpsum Investment Calculator'), visibleFaqs(html));
  assert.equal(visibleFaqs(html).length, 5);
});

test('EMI Affordability Calculator explains the ratio without an unsupported universal threshold', () => {
  const html = read('calculators/emi-affordability-calculator.html');
  assert.ok(html.includes('rel="canonical" href="https://friendlycalculator.in/calculators/emi-affordability-calculator.html"'));
  assert.ok(html.includes('name="robots" content="index,follow,max-image-preview:large"'));
  assert.ok(html.includes('id="emi-affordability-calculator-i0"'));
  assert.ok(html.includes('id="emi-affordability-calculator-i1"'));
  assert.ok(html.includes('EMI-to-income ratio (%) = Monthly EMI ÷ Monthly income × 100'));
  assert.ok(html.includes('(15,000 ÷ 80,000) × 100 = 18.75%'));
  assert.ok(html.includes('18.8% of the monthly income entered'));
  assert.ok(!html.includes('common 35% comfort band'));
  assert.ok(!html.includes('lenders often prefer under 35-40%'));
  assert.ok(html.includes('Enter a valid monthly EMI of zero or more.'));
  assert.ok(html.includes('Enter monthly income greater than zero.'));
  assert.ok(html.includes('does not determine affordability or loan eligibility'));
  assert.deepEqual(faqData(html, 'EMI Affordability Calculator'), visibleFaqs(html));
  assert.equal(visibleFaqs(html).length, 5);
});


test('Homepage prioritizes search and category discovery while preserving Top-20 sections and site navigation', () => {
  const html = read('index.html');
  const search = html.indexOf('<section class="home-tool-search"');
  const categories = html.indexOf('<nav class="home-category-index"');
  const india = html.indexOf('<section class="home-top20" id="top-20-calculators"');
  const world = html.indexOf('<section class="home-top20 home-top20-world" id="world-top-20-calculators"');
  assert.ok(search > 0 && categories > search && india > categories && world > india,
    'Homepage order should be hero, search, categories, India Top 20 and World Top 20');
  assert.ok(html.includes('id="fc-home-tool-search"'));
  assert.ok(html.includes('id="fc-home-autocomplete"'));
  assert.ok(html.includes('class="home-popular-tools"'));
  assert.ok(html.includes('id="top-20-calculators"'));
  assert.ok(html.includes('id="world-top-20-calculators"'));
  assert.ok(html.includes('aria-label="All top 20 calculators"'));
  assert.ok(html.includes('aria-label="All top 20 worldwide calculators"'));
  assert.ok(html.includes('href="/calculator/site-directory.html"'));
  assert.ok(html.includes('class="fc-global-header"'));
  assert.ok(html.includes('class="fc-global-footer"'));
  assert.ok(html.includes('id="fc-home-premium"'));
  assert.ok(html.includes('prefers-reduced-motion:reduce'));
});
