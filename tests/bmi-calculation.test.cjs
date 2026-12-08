'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.resolve(__dirname, '../assets/page-calculators.js'), 'utf8');
const boundary = source.indexOf('  const money =');
assert.ok(boundary > 0, 'Shared calculation definitions must exist');
const context = {};
vm.runInNewContext(source.slice(0, boundary) + 'globalThis.bmiDefinition = definitions["bmi calculator"];})();', context);
const calculate = context.bmiDefinition.calc;

test('BMI converts 170 centimetres to metres before squaring: 65 kg gives 22.49', () => {
  const rows = calculate({height: 170, weight: 65});
  assert.ok(Math.abs(rows[0][1] - 22.49134948096886) < 1e-10);
  assert.equal(rows[0][1].toFixed(2), '22.49');
  assert.equal(rows[0][2], 'number');
});

test('BMI uses the same formula for a second measurement: 70 kg and 175 cm', () => {
  const rows = calculate({height: 175, weight: 70});
  assert.ok(Math.abs(rows[0][1] - 22.857142857142858) < 1e-10);
  assert.equal(rows[0][1].toFixed(2), '22.86');
});
