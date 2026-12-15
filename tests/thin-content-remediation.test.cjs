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
  const open = '<script type="application/ld+json">';
  const start = html.indexOf(open);
  assert.notEqual(start, -1, 'page must include structured data');
  const end = html.indexOf('</script>', start + open.length);
  assert.notEqual(end, -1, 'JSON-LD script must close');
  const schema = JSON.parse(html.slice(start + open.length, end));
  return (schema['@graph'] || []).find((item) => item['@type'] === 'WebPage');
}

function equationConfig(html) {
  const marker = 'window.FC_EQUATION_CONFIG=';
  const start = html.indexOf(marker);
  assert.notEqual(start, -1, 'equation configuration must remain present');
  const expressionStart = start + marker.length;
  const end = html.indexOf(';', expressionStart);
  assert.notEqual(end, -1, 'equation configuration must terminate');
  return JSON.parse(JSON.parse(html.slice(expressionStart, end)));
}

function metaContent(html, key) {
  const prefix = '<meta name="' + key + '" content="';
  const start = html.indexOf(prefix);
  assert.notEqual(start, -1, 'missing meta ' + key);
  const valueStart = start + prefix.length;
  const end = html.indexOf('"', valueStart);
  assert.notEqual(end, -1, 'meta ' + key + ' must have a closing quote');
  return html.slice(valueStart, end);
}

test('Coupon Rate Calculator explains its decimal-rate convention and payment method', () => {
  const html = read('calculators/coupon-rate-calculator.html');
  const description = metaContent(html, 'description');
  const schema = pageSchema(html);
  const config = equationConfig(html);
  const index = JSON.parse(read('assets/calculator-search-index.json'));
  const entry = index.find((item) => item.url === '/calculators/coupon-rate-calculator.html');

  assert.ok(description.includes('annual bond coupon payments'));
  assert.equal(schema.description, description);
  assert.equal(entry.description, 'Estimate annual bond coupon payments and each payment amount from face value, decimal coupon rate and payment frequency.');
  assert.ok(html.includes('Coupon rate (decimal)'));
  assert.ok(html.includes('Enter 0.08 for 8%, not 8.'));
  assert.ok(html.toLowerCase().includes('yield to maturity'));
  assert.ok(html.includes('coupon-rate-guide'));
  assert.ok(!html.includes('<meta name="robots" content="noindex'));

  const annual = config.equations.find((item) => item.lhs === 'coup_annual' && item.rhs.includes('faceValue') && item.rhs.includes('coup_rate'));
  const perPayment = config.equations.find((item) => item.lhs === 'couponPerPeriod' && item.rhs.includes('coup_rate') && item.rhs.includes('faceValue') && item.rhs.includes('couponFrequency'));
  assert.equal(annual.formula, 'coup_rate*faceValue');
  assert.equal(perPayment.formula, 'coup_rate*faceValue/couponFrequency');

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

  assert.ok(description.includes('constant acceleration'));
  assert.equal(schema.description, description);
  assert.equal(entry.description, 'Solve one-dimensional constant-acceleration motion for displacement, time, acceleration, initial velocity or final velocity with formulas and a worked example.');
  assert.ok(html.includes('id="how-suvat-works"'));
  assert.ok(html.includes('id="formula-reference"'));
  assert.ok(html.includes('13 m/s'));
  assert.ok(html.includes('36 m'));
  assert.ok(html.includes('openstax.org/books/university-physics-volume-1'));
  assert.ok(!html.includes('This calculator evaluates the displayed equation variants locally in your browser'));
  assert.ok(!html.includes('<meta name="robots" content="noindex'));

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


test('Acres to Hectares Converter explains the exact international-acre factors', () => {
  const html = read('calculators/acres-to-hectares-converter.html');
  const description = metaContent(html, 'description');
  const schema = pageSchema(html);
  const index = JSON.parse(read('assets/calculator-search-index.json'));
  const entry = index.find((item) => item.url === '/calculators/acres-to-hectares-converter.html');

  assert.ok(description.includes('exact NIST area factors'));
  assert.equal(schema.description, description);
  assert.equal(entry.description, 'Convert acres to hectares and square metres with exact NIST area factors. Review formula, worked examples and land-measurement limitations.');
  assert.ok(html.includes('0.40468564224'));
  assert.ok(html.includes('4,046.8564224'));
  assert.ok(html.includes('2.5 acres'));
  assert.ok(html.includes('1.0117141056'));
  assert.ok(html.includes('NIST Handbook 133 (2026)'));
  assert.ok(!html.includes('This guide explains what the acres to hectares converter is designed to estimate'));
  assert.ok(!html.includes('Mixing monthly, annual, daily or one-time values'));
  assert.ok(html.includes('acres*0.40468564224'));
  assert.ok(html.includes('acres*4046.8564224'));

  const acres = 2.5;
  assert.ok(Math.abs(acres * 0.40468564224 - 1.0117141056) < 1e-12);
  assert.equal(acres * 4046.8564224, 10117.141056);
});

test('Acres to Square Feet Calculator explains the exact acre-to-square-feet factor', () => {
  const html = read('calculators/acres-to-square-feet-calculator.html');
  const description = metaContent(html, 'description');
  const schema = pageSchema(html);
  const index = JSON.parse(read('assets/calculator-search-index.json'));
  const entry = index.find((item) => item.url === '/calculators/acres-to-square-feet-calculator.html');

  assert.ok(description.includes('exact 43,560 sq ft per acre factor'));
  assert.equal(schema.description, description);
  assert.equal(entry.description, 'Convert acres to square feet using the exact 43,560 square feet per acre factor. See worked examples and property-area limitations.');
  assert.ok(html.includes('one international acre equals exactly 43,560 square feet'));
  assert.ok(html.includes('108,900 ft²'));
  assert.ok(html.includes('NIST Handbook 133 (2026)'));
  assert.ok(!html.includes('This guide explains what the acres to square feet calculator is designed to estimate'));
  assert.ok(!html.includes('Using a tax, interest or conversion rate from an old document'));
  assert.ok(html.includes('acres*43560'));

  assert.equal(0.25 * 43560, 10890);
  assert.equal(1.5 * 43560, 65340);
  assert.equal(2.5 * 43560, 108900);
});


test('Acres to Square Miles Converter explains the 640-acre square-mile relationship', () => {
  const html = read('calculators/acres-to-square-miles-calculator.html');
  const description = metaContent(html, 'description');
  const jsonLdOpen = '<script type="application/ld+json">';
  const jsonLdStart = html.indexOf(jsonLdOpen);
  assert.notEqual(jsonLdStart, -1, 'page must include structured data');
  const jsonLdEnd = html.indexOf('</script>', jsonLdStart + jsonLdOpen.length);
  assert.notEqual(jsonLdEnd, -1, 'JSON-LD script must close');
  const schema = JSON.parse(html.slice(jsonLdStart + jsonLdOpen.length, jsonLdEnd));
  const index = JSON.parse(read('assets/calculator-search-index.json'));
  const entry = index.find((item) => item.url === '/calculators/acres-to-square-miles-calculator.html');

  assert.ok(description.includes('NIST area factors'));
  assert.equal(schema.description, description);
  assert.equal(entry.description, 'Convert acres to square miles, square feet and square metres with NIST area factors, clear formulas and worked land-area examples.');
  assert.ok(html.includes('Square miles = acres ÷ 640'));
  assert.ok(html.includes('Square feet = acres × 43,560'));
  assert.ok(html.includes('Square metres = acres × 4,046.8564224'));
  assert.ok(html.includes('160 ÷ 640 = 0.25'));
  assert.ok(html.includes('NIST Handbook 133 (2026)'));
  assert.ok(!html.includes('This guide explains what the acres to square miles converter is designed to estimate'));

  assert.equal(160 / 640, 0.25);
  assert.equal(320 / 640, 0.5);
  assert.equal(640 / 640, 1);
  assert.equal(1280 / 640, 2);
  assert.equal(640 * 43560, 27878400);
  assert.ok(Math.abs(640 * 4046.8564224 - 2589988.110336) < 1e-8);
});

test('Hectares to Acres Converter explains its rounded reciprocal factor and exact square-metre conversion', () => {
  const html = read('calculators/hectares-to-acres-converter.html');
  const description = metaContent(html, 'description');
  const schema = pageSchema(html);
  const index = JSON.parse(read('assets/calculator-search-index.json'));
  const entry = index.find((item) => item.url === '/calculators/hectares-to-acres-converter.html');

  assert.ok(description.includes('Convert hectares to acres'));
  assert.equal(schema.description, description);
  assert.ok(entry.description.includes('worked examples'));
  assert.ok(html.includes('hectares × 2.47105381467'));
  assert.ok(html.includes('hectares × 10,000'));
  assert.ok(html.includes('NIST Handbook 133 (2026)'));
  assert.ok(!html.includes('This guide explains what the hectares to acres converter is designed to estimate'));
  assert.ok(html.includes('ha*2.47105381467'));
  assert.ok(html.includes('ha*10000'));
  assert.ok(Math.abs(2.5 * 2.47105381467 - 6.177634536675) < 1e-12);
  assert.equal(2.5 * 10000, 25000);
});

test('Square Metres to Square Feet Converter documents its rounded area factors', () => {
  const html = read('calculators/square-meters-to-square-feet-converter.html');
  const description = metaContent(html, 'description');
  const schema = pageSchema(html);
  const index = JSON.parse(read('assets/calculator-search-index.json'));
  const entry = index.find((item) => item.url === '/calculators/square-meters-to-square-feet-converter.html');

  assert.ok(description.includes('square feet and square yards'));
  assert.equal(schema.description, description);
  assert.ok(entry.description.includes('conversion factors'));
  assert.ok(html.includes('square metres × 10.7639104167'));
  assert.ok(html.includes('square metres × 1.1959900463'));
  assert.ok(html.includes('NIST Handbook 133 (2026)'));
  assert.ok(!html.includes('This guide explains what the square meters to square feet converter is designed to estimate'));
  assert.ok(html.includes('m2*10.7639104167'));
  assert.ok(html.includes('m2*1.1959900463'));
  assert.equal(100 * 10.7639104167, 1076.39104167);
  assert.equal(100 * 1.1959900463, 119.59900463);
});

test('Ares to Hectares Converter explains the exact are and hectare relationships', () => {
  const html = read('calculators/ares-to-hectares-calculator.html');
  const description = metaContent(html, 'description');
  const index = JSON.parse(read('assets/calculator-search-index.json'));
  const entry = index.find((item) => item.url === '/calculators/ares-to-hectares-calculator.html');
  const runtime = read('assets/keyword-calculators.js');
  const jsonLdOpen = '<script type="application/ld+json">';
  const start = html.indexOf(jsonLdOpen);
  assert.notEqual(start, -1, 'page must include structured data');
  const end = html.indexOf('</script>', start + jsonLdOpen.length);
  assert.notEqual(end, -1, 'JSON-LD script must close');
  const schema = JSON.parse(html.slice(start + jsonLdOpen.length, end));

  assert.ok(description.includes('Convert ares to hectares'));
  assert.equal(schema.description, description);
  assert.ok(entry.description.includes('worked examples'));
  assert.ok(html.includes('ares ÷ 100'));
  assert.ok(html.includes('ares × 100'));
  assert.ok(html.includes('ares ÷ 40.468564224'));
  assert.ok(html.includes('NIST Handbook 133 (2026)'));
  assert.ok(!html.includes('This guide explains what the ares to hectares converter is designed to estimate'));
  assert.ok(runtime.includes('"ares-to-hectares":{fields:[["ares","Area (ares)",100]]'));
  assert.equal(250 / 100, 2.5);
  assert.equal(250 * 100, 25000);
  assert.ok(Math.abs(250 / 40.468564224 - 6.177634536679134) < 1e-12);
});
