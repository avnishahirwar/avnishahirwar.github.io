"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { calculate } = require("../assets/current-divider-calculator.js");

test("two-branch current divider matches the worked example", () => {
  const result = calculate(6, [6, 3]);
  assert.ok(Math.abs(result.branchCurrents[0] - 2) < 1e-12);
  assert.ok(Math.abs(result.branchCurrents[1] - 4) < 1e-12);
  assert.ok(Math.abs(result.calculatedTotal - 6) < 1e-12);
  assert.equal(result.equivalentResistance, 2);
});

test("supports multiple parallel resistive branches", () => {
  const result = calculate(12, [4, 4, 2, 1]);
  assert.deepEqual(result.branchCurrents, [1.5, 1.5, 3, 6]);
  assert.equal(result.calculatedTotal, 12);
});

test("zero total current returns zero in every branch", () => {
  assert.deepEqual(calculate(0, [10, 20]).branchCurrents, [0, 0]);
});

test("rejects invalid current and branch resistance values", () => {
  assert.throws(() => calculate(-1, [10, 20]), /non-negative/);
  assert.throws(() => calculate(Number.NaN, [10, 20]), /finite/);
  assert.throws(() => calculate(5, [10]), /at least two/);
  assert.throws(() => calculate(5, [10, 0]), /greater than zero/);
  assert.throws(() => calculate(5, [10, -2]), /greater than zero/);
  assert.throws(() => calculate(5, [10, Infinity]), /greater than zero/);
});

test("page explains its DC resistive scope, formula, example and canonical URL", () => {
  const html = fs.readFileSync(path.join(__dirname, "../calculators/current-divider-calculator.html"), "utf8");
  assert.match(html, /rel="canonical" href="https:\/\/friendlycalculator\.in\/calculators\/current-divider-calculator\.html"/);
  assert.match(html, /Iₙ = Iₜ/);
  assert.match(html, /6 A enters two parallel branches/);
  assert.match(html, /DC resistive branches/);
  assert.match(html, /complex impedance and phase calculations/);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /current-divider-calculator\.js/);
  assert.match(html, /og:image:alt/);
  assert.match(html, /twitter:image:alt/);
  assert.match(html, /Physics current divider calculator:/);
});
