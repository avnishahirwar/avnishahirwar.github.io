const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

const base = process.env.FC_BASE_URL || 'http://127.0.0.1:4173';
const cases = [
  ['ascii-converter.html', { entry: 'Hello' }],
  ['base64-encoder-and-decoder.html', { text_input: 'Hello', operation: '0' }],
  ['binary-to-text-converter.html', { binary_code: '01001000 01101001' }],
  ['arm-mortgage-calculator.html', { loanAmount: '100000', annualRate: '8', termYears: '10', adjustmentPerReset: '1', resetCap: '2', lifetimeCap: '6', resetEveryYears: '2' }],
  ['balloon-payment-calculator.html', { loanAmount: '100000', annualRate: '8', termYears: '10', balloonYears: '5' }]
];

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.FC_EXECUTABLE_PATH || '/usr/bin/chromium' });
  try {
    for (const [file, values] of cases) {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(`${base}/calculators/${file}`, { waitUntil: 'networkidle' });
      for (const [name, value] of Object.entries(values)) {
        const control = page.locator(`#calc [name="${name}"]`);
        if (await control.evaluate(element => element.tagName === 'SELECT')) await control.selectOption(value);
        else await control.fill(value);
      }
      await page.locator('#go').click();
      const output = (await page.locator('#out').innerText()).trim();
      assert.equal(errors.length, 0, `${file} page error: ${errors.join('; ')}`);
      assert.ok(output.length > 0, `${file} returned an empty result`);
      assert.doesNotMatch(output, /Please check the input values and try again|None of the blank fields can be solved/i, `${file} returned a generic/unsolved result`);
      await page.close();
    }
    console.log(`calculator runtime regression: ${cases.length}/${cases.length} passed`);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
