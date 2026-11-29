"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { calculate } = require("../assets/lc-resonant-frequency-calculator.js");

test("10 mH and 100 µF produce the documented LC resonance", () => {
  const result = calculate(10, 100);
  assert.ok(Math.abs(result.frequencyHz - 159.15494309189535) < 1e-9);
  assert.ok(Math.abs(result.frequencyKHz - 0.15915494309189535) < 1e-12);
  assert.ok(Math.abs(result.angularFrequency - 1000) < 1e-9);
  assert.ok(Math.abs(result.periodMilliseconds - 6.283185307179586) < 1e-9);
});

test("frequency decreases when either L or C increases", () => {
  const base = calculate(10, 100).frequencyHz;
  assert.ok(calculate(20, 100).frequencyHz < base);
  assert.ok(calculate(10, 200).frequencyHz < base);
});

test("rejects zero, negative and non-finite component values", () => {
  assert.throws(() => calculate(0, 100), /greater than zero/);
  assert.throws(() => calculate(10, 0), /greater than zero/);
  assert.throws(() => calculate(-10, 100), /greater than zero/);
  assert.throws(() => calculate(10, -100), /greater than zero/);
  assert.throws(() => calculate(Number.NaN, 100), /finite/);
  assert.throws(() => calculate(10, Infinity), /finite/);
});

test("page exposes semantic field names, unit guidance, formula, example, FAQ and limitations", () => {
  const html = fs.readFileSync(path.join(__dirname, "../calculators/lc-resonant-frequency-calculator.html"), "utf8");
  assert.match(html, /name="inductance"/);
  assert.match(html, /name="capacitance"/);
  assert.match(html, /f₀ = 1/);
  assert.match(html, /10 mH = 0\.010 H/);
  assert.match(html, /FAQPage/);
  assert.match(html, /Last reviewed: 29 November 2026/);
  assert.match(html, /parasitic capacitance/);
  assert.match(html, /lc-resonant-frequency-calculator\.js/);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /What is the LC resonant frequency\?/);
  assert.match(html, /Does the formula work for series and parallel LC circuits\?/);
  assert.match(html, /Why can a measured resonant frequency differ\?/);
});
