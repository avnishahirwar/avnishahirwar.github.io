'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

function read(relative) {
  return fs.readFileSync(path.join(root, relative), 'utf8');
}

function pageSchema(html) {
  const match = html.match(/<script type="application\\/ld\\+json">([\\s\\S]*?)<\\/script>/i);
  assert.ok(match, 'page must include structured data');
  const schema = JSON.parse(match[1]);
  return (schema['@graph'] || []).find((item) => item['@type'] === 'WebPage');
}

function equationConfig(html) {
  const match = html.match(/window\\.FC_EQUATION_CONFIG=("(?:\\\\.|[^"\\\\])*");/);
  assert.ok(match, 'equation configuration must remain present');
  return JSON.parse(JSON.parse(match[1]));
}

function metaContent(html, key) {
  const match = html.match(new RegExp('<meta[^>]+name=["\\']' + key + '["\\'][^>]+content=["\\']([^"\\']*)["\\']', 'i'));
  assert.ok(match, 'missing meta ' + key);
  return match[1];
}

test('Coupon Rate Calculator explains its decimal-rate convention and payment method', () => {
  const html = read('calculators/coupon-rate-calculator.html');
  const description = metaContent(html, 'description');
  const schema = pageSchema(html);
  const config = equationConfig(html);
  const index = JSON.parse(read('assets/calculator-search-index.json'));
  const entry = index.find((item) => item.url === '/calculators/coupon-rate-calculator.html');

  assert.match(description, /annual bond coupon payments/i);
  assert.equal(schema.description, description);
  assert.equal(entry.description, 'Estimate annual bond coupon payments and each payment amount from face value, decimal coupon rate and payment frequency.');
  assert.match(html, /Coupon rate \(decimal\)/);
  assert.match(html, /Enter 0\.08 for 8%, not 8\./);
  assert.match(html, /yield to maturity/i);
  assert.match(html, /coupon-rate-guide/);
  assert.doesNotMatch(html, /<meta name="robots" content="noindex/i);

  const annual = config.equations.find((item) => item.lhs === 'coup_annual' && item.rhs.includes('faceValue') && item.rhs.includes('coup_rate'));
  const perPayment = config.equations.find((item) => item.lhs === 'couponPerPeriod' && item.rhs.includes('coup_annual') && item.rhs.includes('couponFrequency'));
  assert.equal(annual.formula, 'coup_rate*faceValue');
  assert.equal(perPayment.formula, 'coup_annual/couponFrequency');

  const annualExample = 10000 * 0.08;
  const perPaymentExample = annualExample / 2;
  assert.equal(annualExample, 800);
  assert.equal(perPaymentExample, 400);
});

test('SUVAT Calculator documents verified constant-acceleration equations and a consistent example', () => {
  const html = read('calculators/suvat-calculator.html');
  const description = metaContent(html, 'description');
  const schema = pageSchema(html);
  const config = equationConfig(html);
  const index = JSON.parse(read('assets/calculator-search-index.json'));
  const entry = index.find((item) => item.url === '/calculators/suvat-calculator.html');

  assert.match(description, /constant acceleration/i);
  assert.equal(schema.description, description);
  assert.equal(entry.description, 'Solve one-dimensional constant-acceleration motion for displacement, time, acceleration, initial velocity or final velocity with formulas and a worked example.');
  assert.match(html, /id="how-suvat-works"/);
  assert.match(html, /id="formula-reference"/);
  assert.match(html, /13 m\/s/);
  assert.match(html, /36 m/);
  assert.match(html, /openstax\.org\/books\/university-physics-volume-1/);
  assert.doesNotMatch(html, /This calculator evaluates the displayed equation variants locally in your browser/);
  assert.doesNotMatch(html, /<meta name="robots" content="noindex/i);

  const velocity = config.equations.find((item) => item.lhs === 'v_uat' && item.rhs.includes('u') && item.rhs.includes('a') && item.rhs.includes('t'));
  const displacement = config.equations.find((item) => item.lhs === 's_uvt' && item.rhs.includes('u') && item.rhs.includes('v') && item.rhs.includes('t'));
  assert.equal(velocity.formula, 'a*t + u');
  assert.equal(displacement.formula, '(1/2)*t*(u + v)');

  const u = 5;
  const a = 2;
  const t = 4;
  const v = u + a * t;
  const s = u * t + 0.5 * a * t * t;
  assert.equal(v, 13);
  assert.equal(s, 36);
  assert.equal(v * v, u * u + 2 * a * s);
});
