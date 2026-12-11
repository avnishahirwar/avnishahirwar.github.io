const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { isLocal } = require('../assets/home-country-catalogue.js');

test('reviewed general calculators are available in all countries', () => {
  for (const country of ['IN', 'US', 'CN', 'GB', '']) {
    assert.equal(isLocal('/calculators/percentage-calculator.html', country), true);
  }
});

test('country-specific tools never appear as another country’s local results', () => {
  assert.equal(isLocal('/calculators/gst-calculator.html', 'IN'), true);
  assert.equal(isLocal('/calculators/gst-calculator.html', 'CN'), false);
  assert.equal(isLocal('/calculators/401k-calculator.html', 'US'), true);
  assert.equal(isLocal('/calculators/401k-calculator.html', 'IN'), false);
  assert.equal(isLocal('/calculators/unreviewed-calculator.html', 'IN'), false);
});

test('local search and static popular links use the same country filter', () => {
  const root = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const geo = fs.readFileSync(path.join(root, 'assets/fc-geo.js'), 'utf8');
  assert.match(html, /FCHomeCountryCatalogue\.isLocal\(item\.url,selectedCountry\)/);
  assert.match(html, /fc:homecountrychange/);
  assert.match(html, /fc-home-world-search/);
  assert.match(html, /Worldwide · check local rules/);
  assert.match(html, /not yet been reviewed/);
  assert.match(html, /id="fc-home-world-search" checked/);
  assert.doesNotMatch(geo, /link\.hidden\s*=/);
});
