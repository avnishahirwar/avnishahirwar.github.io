const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const root = path.join(__dirname, '..');
const pages = [
  'easter-calculator.html', 'liturgical-calendar-calculator.html', 'lectionary-calculator.html',
  'biblical-chronology-calculator.html', 'biblical-genealogy-calculator.html',
  'biblical-weights-and-measures-converter.html', 'biblical-currency-converter.html',
  'pastor-housing-allowance-calculator.html', 'clergy-tax-calculator.html',
  'church-attendance-calculator.html', 'church-growth-rate-calculator.html',
  'per-capita-giving-calculator.html', 'lent-fasting-days-calculator.html',
  'advent-date-calculator.html', 'pentecost-date-calculator.html',
  'ash-wednesday-date-calculator.html', 'bible-reading-plan-calculator.html',
  'church-budget-calculator.html', 'mission-trip-fundraising-calculator.html',
  'faith-giving-tithe-calculator.html'
];

for (const file of pages) {
  const html = fs.readFileSync(path.join(root, 'calculators', file), 'utf8');
  assert.match(html, /<h1\b[^>]*>/i, `${file} needs an H1`);
  assert.match(html, /<meta name="description"/i, `${file} needs a meta description`);
  assert.match(html, /rel="canonical"/i, `${file} needs a canonical URL`);
  assert.doesNotMatch(html, /<meta name="robots" content="noindex/i, `${file} must be indexable`);
  assert.match(html, /History and context/i, `${file} needs visible history/context`);
}

const base = process.env.FC_BASE_URL || 'http://127.0.0.1:4173';
const cases = [
  ['easter-calculator.html', { year: '2026' }, /April 5, 2026/],
  ['advent-date-calculator.html', { year: '2026' }, /November 29, 2026/],
  ['pentecost-date-calculator.html', { year: '2026' }, /May 24, 2026/],
  ['ash-wednesday-date-calculator.html', { year: '2026' }, /February 18, 2026/],
  ['biblical-weights-and-measures-converter.html', { value: '1', from: 'shekel', to: 'gram' }, /11\.4/],
  ['church-growth-rate-calculator.html', { start: '100', end: '125', months: '12' }, /25/],
  ['bible-reading-plan-calculator.html', { chapters: '1189', days: '365', minutes: '4' }, /3\.26/],
  ['mission-trip-fundraising-calculator.html', { participants: '10', target: '1500', raised: '3000', donors: '50', events: '2' }, /12,000/]
];

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.FC_EXECUTABLE_PATH || '/usr/bin/chromium' });
  try {
    for (const [file, values, expected] of cases) {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(`${base}/calculators/${file}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(300);
      for (const [name, value] of Object.entries(values)) {
        const control = page.locator(`[data-church-kind] [name="${name}"]`);
        if (await control.evaluate(element => element.tagName === 'SELECT')) await control.selectOption(value);
        else await control.fill(value);
      }
      await page.locator('[data-church-kind] + button').click();
      const output = (await page.locator('[data-church-output]').innerText()).trim();
      assert.equal(errors.length, 0, `${file} page error: ${errors.join('; ')}`);
      assert.ok(output.length > 0, `${file} returned an empty result`);
      assert.match(output, expected, `${file} result did not match expected output`);
      await page.close();
    }
    console.log(`church calculator regression: ${pages.length} page surfaces and ${cases.length} browser cases passed`);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
