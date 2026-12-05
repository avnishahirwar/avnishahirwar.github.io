const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

function inlineScripts(html) {
  const scripts = [];
  const pattern = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = pattern.exec(html))) {
    if (/application\/ld\+json/i.test(match[1]) || /\bsrc=/i.test(match[1])) continue;
    const source = match[2].trim();
    if (source) scripts.push(source);
  }
  return scripts;
}

test('shared finance breakdown renderer builds accessible SVG and annual table UI', () => {
  const source = read('assets/finance-breakdown.js');
  assert.match(source, /createElementNS/);
  assert.match(source, /role:'img'/);
  assert.match(source, /aria-label/);
  assert.match(source, /Year-by-year breakdown/);
  assert.match(source, /fc-finance-table/);
  assert.doesNotMatch(source, /innerHTML/);
  assert.doesNotThrow(() => new vm.Script(source, { filename: 'finance-breakdown.js' }));
});

test('shared calculator renderer adds loan and savings schedules without replacing result rows', () => {
  const source = read('assets/page-calculators.js');
  for (const key of [
    'loan emi calculator',
    'fixed deposit calculator',
    'savings account interest calculator',
    'epf / pf calculator',
    'education loan calculator',
    'gold loan calculator',
    'loan comparison calculator',
    'personal loan eligibility calculator',
    'mutual fund return calculator',
    'fd rd sip comparison calculator',
    'home loan amortization schedule calculator',
    'emi vs lump sum calculator',
    'credit card interest calculator'
  ]) assert.ok(source.includes('"' + key + '"'), 'Missing finance definition: ' + key);
  assert.match(source, /output\.appendChild\(table\)/);
  assert.match(source, /renderLoanSchedule/);
  assert.match(source, /Year-by-year/);
  assert.match(source, /finance-breakdown\.js/);
  assert.doesNotThrow(() => new vm.Script(source, { filename: 'page-calculators.js' }));
});

test('simple-interest calculator gets a principal and interest chart with annual rows', () => {
  const source = read('assets/keyword-calculators.js');
  assert.match(source, /key==="simple-interest"/);
  assert.match(source, /Year-by-year simple-interest schedule/);
  assert.match(source, /finance-breakdown\.js/);
  assert.doesNotThrow(() => new vm.Script(source, { filename: 'keyword-calculators.js' }));
});

test('dedicated finance pages integrate annual SVG breakdowns and preserve their existing calculator output', () => {
  const pages = [
    ['calculators/home-loan-emi-calculator.html', 'Loan principal vs total interest', 'Year-by-year repayment schedule'],
    ['calculators/compound-interest-calculator.html', 'Starting principal vs compound interest', 'Year-by-year compound growth'],
    ['calculators/sip-calculator.html', 'SIP contributions vs illustrative growth', 'Year-by-year SIP projection'],
    ['calculators/rd-calculator.html', 'Total deposits vs estimated interest', 'rdSchedule'],
    ['calculators/ppf-calculator.html', 'Annual PPF deposits vs estimated interest', 'Year-by-year PPF projection']
  ];
  for (const [file, chartTitle, scheduleLabel] of pages) {
    const html = read(file);
    assert.ok(html.includes('/assets/finance-breakdown.js'), file + ' must load the shared component');
    assert.ok(html.includes('FriendlyFinanceBreakdown.render'), file + ' must render the finance visual');
    assert.ok(html.includes(chartTitle), file + ' must use the correct breakdown labels');
    assert.ok(html.includes(scheduleLabel), file + ' must preserve or add a year-by-year schedule');
    for (const script of inlineScripts(html)) {
      assert.doesNotThrow(() => new vm.Script(script, { filename: file }), file + ' contains invalid inline JavaScript');
    }
  }
});

test('shared mortgage tools render scenario-specific annual principal and interest schedules', () => {
  const source = read('assets/mortgage-tools.js');
  assert.match(source, /function mortgageAnnualSchedule/);
  assert.match(source, /function renderMortgageFinanceBreakdowns/);
  assert.match(source, /Year-by-year repayment schedule/);
  assert.match(source, /finance-breakdown\.js/);
  assert.match(source, /lastValues/);
  assert.match(source, /FREQUENCIES\[v\.paymentFrequency\|\|'monthly'\]/);
  assert.doesNotMatch(source, /type==='penalty'[\s\S]{0,100}render\(/);
  assert.doesNotThrow(() => new vm.Script(source, { filename: 'mortgage-tools.js' }));
});

test('tax and ratio definitions are not assigned a misleading principal-versus-interest chart', () => {
  const source = read('assets/page-calculators.js');
  assert.ok(!source.includes('if(lookupKey==="income tax calculator india"&&window.FriendlyFinanceBreakdown'));
  assert.ok(!source.includes('if(lookupKey==="gst calculator"&&window.FriendlyFinanceBreakdown'));
});
