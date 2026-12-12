'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const cases = [
  { file: 'calculators/distance-converter.html', main: 'wrap', control: 'id="v"' },
  { file: 'international/uk-mortgage-calculator.html', main: null, control: 'id="uk-mortgage-form"' },
  { file: 'international/uk-mortgage-overpayment-calculator.html', main: null, control: 'id="uk-overpayment-form"' },
  { file: 'calculators/salary-calculator.html', main: null, control: 'id="salary-rate-form"' },
  { file: 'calculators/credit-utilization-calculator.html', main: null, control: 'id="extraForm"' }
];

for (const item of cases) {
  test(item.file + ' renders the shared global header in initial HTML', () => {
    const html = fs.readFileSync(path.join(root, item.file), 'utf8');
    const bodyStart = html.indexOf('<body');
    const headerStart = html.indexOf('<header class="fc-global-header">');
    const headerEnd = html.indexOf('</header>', headerStart);
    const mainStart = html.indexOf('<main', bodyStart);
    assert.ok(bodyStart >= 0 && headerStart > bodyStart && headerEnd > headerStart && mainStart > headerEnd,
      'global header must be present before main content in the initial HTML');
    assert.match(html, /href="\/assets\/site-search\.css\?v=1"/);
    assert.match(html, /src="\/assets\/site-shell\.js\?v=[^"]+"/);
    assert.ok(html.includes(item.control), 'existing calculator input/form must remain in the page');
    assert.match(html, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\//);
    assert.match(html, /<meta name="robots" content="index,follow/);
  });
}
