'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');

function parseFaqs(file) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  const scripts = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
    .map(match => JSON.parse(match[1]))
    .filter(item => item['@type'] === 'FAQPage');
  const visible = [...html.matchAll(/<details\b[^>]*>\s*<summary>([\s\S]*?)<\/summary>\s*<p[^>]*>([\s\S]*?)<\/p>\s*<\/details>/gi)]
    .map(match => ({name: match[1].replace(/<[^>]*>/g, '').trim(), text: match[2].replace(/<[^>]*>/g, '').trim()}));
  return {scripts, visible};
}

test('BMI page has one FAQPage schema matching all visible calculator FAQs', () => {
  const {scripts, visible} = parseFaqs('calculators/bmi-calculator.html');
  assert.equal(scripts.length, 1, 'BMI must not emit duplicate FAQPage entities');
  assert.deepEqual(scripts[0].mainEntity.map(q => ({name: q.name, text: q.acceptedAnswer.text})), visible);
});

test('percentage calculator FAQPage schema matches its visible FAQs', () => {
  const {scripts, visible} = parseFaqs('calculators/percentage-calculator.html');
  assert.equal(scripts.length, 1);
  assert.deepEqual(scripts[0].mainEntity.map(q => ({name: q.name, text: q.acceptedAnswer.text})), visible);
});
