const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const salary = fs.readFileSync(path.join(root, 'calculators/salary-calculator.html'), 'utf8');

test('Salary Calculator renders stable header and result geometry before hydration', () => {
  const headerIndex = salary.indexOf('<header class="fc-global-header"><div class="fc-global-nav">');
  const mainIndex = salary.indexOf('<main class="wrap">');
  assert.ok(headerIndex >= 0 && mainIndex > headerIndex, 'canonical shared header must be present before main content');
  assert.ok(salary.includes('id="fc-primary-navigation"'), 'shared primary navigation must exist in initial HTML');
  assert.doesNotMatch(salary, /<header class="fc-header">/, 'legacy header must not trigger the shared-shell failsafe insertion path');

  assert.match(salary, /id="salary-rate-result" class="salary-result" role="status" aria-live="polite"><div class="salary-result-grid">/);
  for (const amount of ['₹3,60,000.00', '₹1,363.64', '₹170.45']) {
    assert.ok(salary.includes(amount), 'initial server-rendered result is missing: ' + amount);
  }

  assert.match(salary, /\.salary-result\{[^}]*min-height:160px/);
  assert.match(salary, /@media\(max-width:600px\)\{\.salary-result\{min-height:260px\}\}/);
  assert.match(salary, /@media\(max-width:360px\)\{\.salary-result\{min-height:340px\}\}/);
  assert.match(salary, /\.salary-result-grid div\{min-height:84px/);
  assert.ok(salary.includes("form.addEventListener('input',calculate)"), 'input-driven recalculation must remain active');
  assert.ok(salary.includes('/assets/adsense-domain-gate.js?v=20261211'), 'AdSense must use the production-host gate');
  assert.doesNotMatch(salary, /pagead\\.googlesyndication\\.com\\/pagead\\/js\\/adsbygoogle\\.js/, 'direct AdSense loading must not run on preview hosts');
});
