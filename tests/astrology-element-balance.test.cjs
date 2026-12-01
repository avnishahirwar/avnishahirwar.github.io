const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const runtime = fs.readFileSync(path.join(root, 'assets/astrology-element-balance.js'), 'utf8');

function run(locale, values = {}) {
  const elements = new Map();
  let submit;
  const form = { addEventListener(name, callback) { if (name === 'submit') submit = callback; } };
  elements.set('tool-form', form);
  const get = id => {
    if (!elements.has(id)) {
      const el = {
        id,
        value: values[id] || '',
        textContent: '',
        options: [],
        add(option) { this.options.push(option); }
      };
      elements.set(id, el);
    }
    return elements.get(id);
  };
  const document = {
    body: { dataset: { locale } },
    getElementById: get,
    createElement(tag) {
      assert.equal(tag, 'option');
      return { value: '', textContent: '' };
    }
  };
  vm.runInNewContext(runtime, { document }, { timeout: 1000 });
  assert.equal(typeof submit, 'function');
  submit({ preventDefault() {} });
  return { result: get('result').textContent, status: get('status').textContent, elements };
}

test('English and Hindi calculator pages are indexable, paired, and discoverable from both category directories', () => {
  const en = fs.readFileSync(path.join(root, 'calculators/astrology-chart-element-calculator.html'), 'utf8');
  const hi = fs.readFileSync(path.join(root, 'hi/calculators/astrology-chart-element-calculator.html'), 'utf8');
  for (const [html, locale, url] of [
    [en, 'en', 'https://friendlycalculator.in/calculators/astrology-chart-element-calculator.html'],
    [hi, 'hi', 'https://friendlycalculator.in/hi/calculators/astrology-chart-element-calculator.html']
  ]) {
    assert.match(html, new RegExp(`<html lang="${locale}">`));
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`));
    assert.match(html, /name="robots" content="index,follow/);
    assert.ok(html.includes('id="tool-form"'));
    assert.ok(html.includes('/assets/astrology-element-balance.js'));
  }
  assert.ok(en.includes('hreflang="hi"'));
  assert.ok(hi.includes('hreflang="en"'));
  const searchIndex = JSON.parse(fs.readFileSync(path.join(root, 'assets/calculator-search-index.json'), 'utf8'));
  assert.ok(searchIndex.some(entry => entry.url === '/calculators/astrology-chart-element-calculator.html'));
  assert.ok(fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8').includes('https://friendlycalculator.in/calculators/astrology-chart-element-calculator.html'));
  assert.ok(fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8').includes('https://friendlycalculator.in/hi/calculators/astrology-chart-element-calculator.html'));
  assert.ok(fs.readFileSync(path.join(root, 'sitemap-en.xml'), 'utf8').includes('https://friendlycalculator.in/calculators/astrology-chart-element-calculator.html'));
  assert.ok(fs.readFileSync(path.join(root, 'sitemap-hi.xml'), 'utf8').includes('https://friendlycalculator.in/hi/calculators/astrology-chart-element-calculator.html'));
  for (const file of ['calculator/site-directory.html', 'hi/calculator/site-directory.html']) {
    assert.ok(fs.readFileSync(path.join(root, file), 'utf8').includes('/calculators/astrology-chart-element-calculator.html'));
  }
});

test('calculator classifies entered signs into traditional elements and modalities', () => {
  const out = run('en', {
    sun: 'Aries', moon: 'Leo', rising: 'Gemini', mercury: 'Taurus', venus: 'Libra'
  });
  assert.match(out.result, /Most represented element: Fire/);
  assert.match(out.result, /Fire: 2 \(40%\)/);
  assert.match(out.result, /Air: 2 \(40%\)/);
  assert.match(out.result, /Most represented modality: Cardinal/);
  assert.match(out.result, /Placements counted: 5/);
  assert.match(out.status, /not sent to a server/);
  assert.equal(out.elements.get('sun').options.length, 12);
});

test('calculator supports ties and localized Hindi labels', () => {
  const out = run('hi', { sun: 'Taurus', moon: 'Scorpio', rising: 'Leo' });
  assert.match(out.result, /सबसे अधिक दर्शाया गया तत्व: अग्नि \/ पृथ्वी \/ जल/);
  assert.match(out.result, /तत्वों की गिनती/);
  assert.match(out.result, /पृथ्वी: 1 \(33\.3%\)/);
  assert.match(out.status, /ब्राउज़र में हुई/);
});

test('calculator rejects an empty chart instead of returning a misleading balance', () => {
  const out = run('en');
  assert.equal(out.result, '—');
  assert.match(out.status, /Choose at least one valid sign placement/);
});
