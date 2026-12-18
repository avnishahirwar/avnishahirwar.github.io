'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('rectangle area page teaches the formula with reproducible examples and a primary textbook reference', () => {
  const html = read('calculators/area-of-a-rectangle-calculator.html');
  for (const text of ['A = L × W', '40 m²', '10 m²', 'How to use this calculator', 'Assumptions and limitations', 'OpenStax — Contemporary Mathematics']) assert.ok(html.includes(text), text);
  assert.ok(html.includes('const result=a*b;'));
  assert.ok(html.includes('Length and width must be greater than zero.'));
  assert.match(html, /<meta name="robots" content="index,follow,max-image-preview:large">/);
  assert.ok(read('sitemap.xml').includes('https://friendlycalculator.in/calculators/area-of-a-rectangle-calculator.html'));
  assert.ok(html.includes('https://friendlycalculator.in/calculators/area-of-a-rectangle-calculator.html'));
});

test('circle area page distinguishes radius, diameter, area and circumference', () => {
  const html = read('calculators/area-of-a-circle-calculator.html');
  for (const text of ['A = πr²', '28.2743 cm²', '113.0973 cm²', 'diameter d', 'C = 2πr', 'How to use this calculator', 'OpenStax — Contemporary Mathematics']) assert.ok(html.includes(text), text);
  assert.ok(html.includes('Math.PI*a*a'));
  assert.ok(html.includes('Radius cannot be negative.'));
  assert.match(html, /<meta name="robots" content="index,follow,max-image-preview:large">/);
  assert.ok(read('sitemap.xml').includes('https://friendlycalculator.in/calculators/area-of-a-circle-calculator.html'));
});

test('density page explains SI units, conversion, method and scientific limitations', () => {
  const html = read('calculators/density-calculator.html');
  for (const text of ['ρ = m ÷ V', '2,000 kg/m³', '1,000 kg/m³', '1 L = 0.001 m³', 'How to use this calculator', 'Assumptions and limitations', 'NIST — SI Units: Volume', 'OpenStax — University Physics Volume 1']) assert.ok(html.includes(text), text);
  assert.ok(html.includes('return m/V;'));
  assert.ok(html.includes('Enter both mass and volume.'));
  assert.match(html, /<meta name="robots" content="index,follow,max-image-preview:large">/);
  assert.ok(read('sitemap.xml').includes('https://friendlycalculator.in/calculators/density-calculator.html'));
});
