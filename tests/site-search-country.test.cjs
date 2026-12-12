const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(new URL('../assets/site-search.js', 'file://' + __filename), 'utf8');

async function runSearch(country, query, rows) {
  const handlers = {};
  const windowHandlers = {};
  let rendered = '';
  const box = { contains: () => true };
  const input = { value: query, addEventListener: (name, fn) => { handlers['input:' + name] = fn; } };
  const list = { hidden: true, innerHTML: '', querySelectorAll: () => [] };
  Object.defineProperty(list, 'innerHTML', { get: () => rendered, set: value => { rendered = value; } });
  const live = { textContent: '' };
  const nodes = {
    'fc-site-search': box,
    'fc-site-search-input': input,
    'fc-site-search-results': list,
    'fc-site-search-status': live
  };
  const document = {
    documentElement: { dataset: country ? { fcCountry: country } : {} },
    getElementById: id => nodes[id] || null,
    addEventListener: (name, fn) => { handlers['document:' + name] = fn; }
  };
  const context = {
    document,
    window: { location: { href: '' }, addEventListener: (name, fn) => { windowHandlers[name] = fn; } },
    location: { origin: 'https://friendlycalculator.in' },
    fetch: async () => ({ ok: true, json: async () => rows }),
    setTimeout: fn => { fn(); return 1; },
    clearTimeout: () => {},
    URL,
    console
  };
  vm.runInNewContext(source, context);
  handlers['input:input']();
  await new Promise(resolve => setTimeout(resolve, 0));
  return {
    html: rendered,
    setCountry: async code => {
      document.documentElement.dataset.fcCountry = code;
      if (windowHandlers['fc:country-detected']) windowHandlers['fc:country-detected']();
      await new Promise(resolve => setTimeout(resolve, 0));
      return rendered;
    }
  };
}

const rows = [
  {u:'https://friendlycalculator.in/calculators/gst-calculator.html',t:'GST Calculator India',d:'Indian GST calculator tax rates for this jurisdiction',h:'GST calculator'},
  {u:'https://friendlycalculator.in/international/us-income-tax-calculator.html',t:'US Federal Income Tax',d:'United States tax calculator for this jurisdiction',h:'US federal'},
  {u:'https://friendlycalculator.in/international/uk-income-tax-calculator.html',t:'UK Income Tax',d:'United Kingdom tax calculator for this jurisdiction',h:'UK tax'},
  {u:'https://friendlycalculator.in/international/china/',t:'China Calculators',d:'China tax CNY calculator tools for this jurisdiction',h:'China hub'},
  {u:'https://friendlycalculator.in/calculators/percentage-calculator.html',t:'Percentage Calculator',d:'General calculation tool for all jurisdictions worldwide',h:'Worldwide'},
  {u:'https://friendlycalculator.in/calculators/gst-qst-calculator-canada.html',t:'Canada GST QST Calculator',d:'Canada tax calculator for this jurisdiction',h:'Canada'},
  {u:'https://friendlycalculator.in/calculators/income-tax-calculator-pakistan.html',t:'Pakistan Income Tax Calculator',d:'Pakistan tax calculator for this jurisdiction',h:'Pakistan'},
  {u:'https://friendlycalculator.in/calculators/income-tax-philippines-calculator.html',t:'Philippines Income Tax Calculator',d:'Philippines tax calculator for this jurisdiction',h:'Philippines'},
  {u:'https://friendlycalculator.in/calculators/national-insurance-calculator.html',t:'UK National Insurance Calculator',d:'UK tax calculator for this jurisdiction',h:'UK'},
  {u:'https://friendlycalculator.in/calculators/rmd-calculator-required-minimum-distributions.html',t:'US RMD Calculator',d:'US tax calculator for this jurisdiction',h:'US IRS'}
];

function assertWorldwideResults(html) {
  for (const title of [
    'GST Calculator India','US Federal Income Tax','UK Income Tax','China Calculators',
    'Percentage Calculator','Canada GST QST Calculator','Pakistan Income Tax Calculator',
    'Philippines Income Tax Calculator','UK National Insurance Calculator','US RMD Calculator'
  ]) {
    assert.ok(html.includes(title), 'Missing globally discoverable result: ' + title);
  }
}

for (const [country, label] of [
  ['IN','India'],['CN','China'],['US','United States'],['CA','Canada'],
  ['PK','Pakistan'],['PH','Philippines'],['GB','United Kingdom'],['','global fallback']
]) {
  test(label + ' visitors can discover all public country calculators and global tools', async () => {
    const result = await runSearch(country, 'jurisdiction', rows);
    assertWorldwideResults(result.html);
  });
}

test('changing a visitor country does not remove public calculator search results', async () => {
  const result = await runSearch('IN', 'jurisdiction', rows);
  assertWorldwideResults(result.html);
  const changed = await result.setCountry('CN');
  assertWorldwideResults(changed);
});
