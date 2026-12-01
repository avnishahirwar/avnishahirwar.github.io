'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'calculators/aas-triangle-calculator.html'), 'utf8');

function close(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + ' differs from ' + expected);
}

function config() {
  const match = html.match(/FC_EQUATION_CONFIG="((?:\\.|[^"])*)"/);
  assert.ok(match, 'AAS equation configuration must be present');
  return JSON.parse(JSON.parse('"' + match[1] + '"'));
}

test('AAS page explains its inputs, degree convention, assumptions and worked example', () => {
  assert.match(html, /AAS means angle–angle–side/);
  assert.match(html, /Side A opposite Angle Alpha/);
  assert.match(html, /Enter angles in degrees/);
  assert.match(html, /53\.117 cm²/);
  assert.match(html, /Frequently asked questions/);
  assert.match(html, /aria-describedby="aas-input-help"/);
});

test('AAS calculator requires positive side A and two valid angles before solving', () => {
  assert.match(html, /alpha <= 0 \|\| beta <= 0 \|\| alpha \+ beta >= 180/);
  assert.match(html, /side <= 0/);
  assert.match(html, /stopImmediatePropagation/);
  assert.match(html, /Enter Angle Alpha, Angle Beta and Side A before calculating/);
});

test('AAS formulas convert degrees to radians and reproduce the published worked example', () => {
  const cfg = config();
  const equations = Object.fromEntries(cfg.equations.map(item => [item.lhs, item.formula]));
  const context = { PI: Math.PI, sin: Math.sin, cos: Math.cos, sqrt: Math.sqrt, pow: Math.pow };
  const evaluate = (formula, values) => vm.runInNewContext(formula, Object.assign({}, context, values), { timeout: 100 });
  const values = { angle_alpha: 50, angle_beta: 60, sideA: 10 };
  const gamma = evaluate(equations.angle_gamma, values);
  const sideB = evaluate(equations.sideB, values);
  const sideC = evaluate(equations.sideC, values);
  const height = evaluate(equations.height, values);
  const area = evaluate(equations.area, values);
  close(gamma, 70);
  close(sideB, 11.30515874847136);
  close(sideC, 12.266815969056774);
  close(height, 10.623374252751791);
  close(area, 53.11687126375895);
});

test('AAS formulas reject no valid triangle by construction at the angle-sum boundary', () => {
  const cfg = config();
  const gamma = cfg.equations.find(item => item.lhs === 'angle_gamma');
  assert.ok(gamma);
  const context = { PI: Math.PI, sin: Math.sin };
  close(vm.runInNewContext(gamma.formula, { angle_alpha: 80, angle_beta: 100, ...context }), 0);
  assert.match(html, /alpha \+ beta >= 180/);
});
