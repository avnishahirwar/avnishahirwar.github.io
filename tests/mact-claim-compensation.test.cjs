const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

test('MACT calculator parses, calculates death compensation, and includes selected conventional heads', () => {
  const html = fs.readFileSync(path.join(root, 'calculators/mact-claim-compensation-calculator.html'), 'utf8');
  const script = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1])
    .find(code => code.includes('mact-claim-compensation-calculator-go'));
  assert.ok(script, 'MACT calculator inline calculation script must exist');
  assert.doesNotThrow(() => new vm.Script(script), 'MACT calculator script must parse');

  function runAtAge(age, basis = 'base2017', dependants = 3, maritalStatus = 'yes') {
    const ids = Array.from({ length: 7 }, (_, i) => 'mact-claim-compensation-calculator-i' + i);
    const values = [String(age), '30000', 'salaried', String(dependants), maritalStatus, '', basis];
    const elements = new Map();
    ids.forEach((id, index) => {
      const isSelect = index === 2 || index === 4 || index === 5 || index === 6;
      elements.set(id, {
        tagName: isSelect ? 'SELECT' : 'INPUT',
        multiple: index === 5,
        value: values[index],
        selectedOptions: index === 5 ? [{ value: 'estate' }, { value: 'consortium' }, { value: 'funeral' }] : [],
        addEventListener() {}
      });
    });
    const result = { textContent: '' };
    const error = { textContent: '' };
    elements.set('mact-claim-compensation-calculator-r', result);
    elements.set('mact-claim-compensation-calculator-e', error);
    elements.set('mact-claim-compensation-calculator-go', { addEventListener() {} });
    const document = { getElementById(id) { return elements.get(id) || null; } };
    vm.runInNewContext(script, { document, location: { pathname: '/calculators/mact-claim-compensation-calculator.html' }, gtag() {}, Number, Math, Array, Intl });
    return { result: result.textContent, error: error.textContent };
  }

  const standard = runAtAge(35);
  assert.equal(standard.error, '');
  assert.match(standard.result, /Loss of dependency: ₹57,60,000/);
  assert.match(standard.result, /Conventional heads subtotal: ₹70,000/);
  assert.match(standard.result, /Estimated total: ₹58,30,000/);
});

test('MACT calculator applies under-15 legal caution, adult multiplier bands and the eligible 2026 pending schedule', () => {
  const html = fs.readFileSync(path.join(root, 'calculators/mact-claim-compensation-calculator.html'), 'utf8');
  const script = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1])
    .find(code => code.includes('mact-claim-compensation-calculator-go'));
  function runAtAge(age, basis = 'base2017', dependants = 3, maritalStatus = 'yes') {
    const ids = Array.from({ length: 7 }, (_, i) => 'mact-claim-compensation-calculator-i' + i);
    const values = [String(age), '30000', 'salaried', String(dependants), maritalStatus, '', basis];
    const elements = new Map();
    ids.forEach((id, index) => {
      const isSelect = index === 2 || index === 4 || index === 5 || index === 6;
      elements.set(id, {
        tagName: isSelect ? 'SELECT' : 'INPUT',
        multiple: index === 5,
        value: values[index],
        selectedOptions: index === 5 ? [{ value: 'estate' }, { value: 'consortium' }, { value: 'funeral' }] : [],
        addEventListener() {}
      });
    });
    const result = { textContent: '' };
    const error = { textContent: '' };
    elements.set('mact-claim-compensation-calculator-r', result);
    elements.set('mact-claim-compensation-calculator-e', error);
    elements.set('mact-claim-compensation-calculator-go', { addEventListener() {} });
    vm.runInNewContext(script, { document: { getElementById(id) { return elements.get(id) || null; } }, location: { pathname: '/calculators/mact-claim-compensation-calculator.html' }, gtag() {}, Number, Math, Array, Intl });
    return { result: result.textContent, error: error.textContent };
  }
  assert.match(runAtAge(57).result, /Multiplier \(Sarla Verma, age 57\): ×9/);
  assert.match(runAtAge(62).result, /Multiplier \(Sarla Verma, age 62\): ×7/);
  const child = runAtAge(15);
  assert.match(child.error, /multiplier 15 with a Second Schedule-based assessment/i);
  assert.match(runAtAge(16).result, /Multiplier \(Sarla Verma, age 16\): ×18/);
  const oneDependent = runAtAge(35, 'base2017', 1, 'yes');
  assert.match(oneDependent.result, /Personal expenses deducted: 50%/);
  assert.match(oneDependent.result, /Loss of dependency: ₹43,20,000/);
  const noDependants = runAtAge(35, 'base2017', 0, 'yes');
  assert.match(noDependants.error, /at least 1 dependent/i);
  const disposed2020 = runAtAge(35, 'disposed2020');
  assert.match(disposed2020.result, /Conventional heads subtotal: ₹77,000/);
  assert.match(disposed2020.result, /Estimated total: ₹58,37,000/);
  const disposed2023 = runAtAge(35, 'disposed2023');
  assert.match(disposed2023.result, /Conventional heads subtotal: ₹84,700/);
  assert.match(disposed2023.result, /Estimated total: ₹58,44,700/);
  const pending = runAtAge(35, 'pending2026');
  assert.match(pending.result, /Conventional heads subtotal: ₹93,170/);
  assert.match(pending.result, /Estimated total: ₹58,53,170/);
});

test('shared site shell does not inject the generic calculator financial/tax/investment advice disclaimer', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  assert.doesNotMatch(shell, /fc-calculator-disclaimer/);
  assert.match(shell, /Context-aware calculator notice: shared by calculator pages/);
  assert.match(shell, /data-fc-disclaimer-category/);
  assert.doesNotMatch(shell, /Calculators on the site provide illustrations based on user inputs and are not financial, tax, or investment advice/);
});

test('MACT generator keeps the runtime wrapper and multiplier assumptions synchronized', () => {
  const generator = fs.readFileSync(path.join(root, 'scripts/gen_mact_calculator.py'), 'utf8');
  assert.ok(generator.includes('String((function(v){{{JS}}})(v))'));
  assert.ok(generator.includes('if(age<=60) return 9;'));
  assert.ok(generator.includes('if(age<=65) return 7;'));
  assert.ok(generator.includes('function deduction(dep){'));
  assert.ok(generator.includes('if(dep<=1) return 1/2;'));
  assert.ok(!generator.includes('married?1/3:1/2'));
});
