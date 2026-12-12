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
  const list = {
    hidden: true,
    innerHTML: '',
    querySelectorAll: () => [],
    set innerHTMLValue(value) { rendered = value; }
  };
  Object.defineProperty(list, 'innerHTML', {
    get: () => rendered,
    set: value => { rendered = value; }
  });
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
    document, window: { location: { href: '' }, addEventListener: (name, fn) => { windowHandlers[name] = fn; } }, location: { origin: 'https://friendlycalculator.in' },
    fetch: async () => ({ ok: true, json: async () => rows }),
    setTimeout: fn => { fn(); return 1; }, clearTimeout: () => {},
    URL, console
  };
  vm.runInNewContext(source, context);
  handlers['input:input']();
  await new Promise(resolve => setTimeout(resolve, 0));
  return { html: rendered, status: live.textContent, list, setCountry: async code => { document.documentElement.dataset.fcCountry = code; if(windowHandlers['fc:country-detected']) windowHandlers['fc:country-detected'](); await new Promise(resolve => setTimeout(resolve, 0)); return rendered; } };
}

const rows = [
  {u:'https://friendlycalculator.in/calculators/gst-calculator.html',t:'GST Calculator India',d:'Indian GST calculator tax rates for this jurisdiction',h:'GST calculator'},
  {u:'https://friendlycalculator.in/international/us-income-tax-calculator.html',t:'US Federal Income Tax',d:'United States tax calculator for this jurisdiction',h:'US federal'},
  {u:'https://friendlycalculator.in/international/uk-income-tax-calculator.html',t:'UK Income Tax',d:'United Kingdom tax calculator for this jurisdiction',h:'UK tax'},
  {u:'https://friendlycalculator.in/international/china/',t:'China Calculators',d:'China tax CNY calculator tools for this jurisdiction',h:'China hub'},
  {u:'https://friendlycalculator.in/calculators/percentage-calculator.html',t:'Percentage Calculator',d:'General calculation tool for all jurisdictions worldwide',h:'Worldwide'},
  {u:'https://friendlycalculator.in/international/canada-income-tax-calculator.html',t:'Canada Income Tax',d:'Canada tax calculator for this jurisdiction',h:'Canada'},
  {u:'https://friendlycalculator.in/calculators/gst-qst-calculator-canada.html',t:'Canada GST QST Calculator',d:'Canada tax calculator for this jurisdiction',h:'Canada'},
  {u:'https://friendlycalculator.in/calculators/income-tax-calculator-pakistan.html',t:'Pakistan Income Tax Calculator',d:'Pakistan tax calculator for this jurisdiction',h:'Pakistan'},
  {u:'https://friendlycalculator.in/calculators/income-tax-philippines-calculator.html',t:'Philippines Income Tax Calculator',d:'Philippines tax calculator for this jurisdiction',h:'Philippines'},
  {u:'https://friendlycalculator.in/calculators/national-insurance-calculator.html',t:'UK National Insurance Calculator',d:'UK tax calculator for this jurisdiction',h:'UK'},
  {u:'https://friendlycalculator.in/calculators/rmd-calculator-required-minimum-distributions.html',t:'US RMD Calculator',d:'US tax calculator for this jurisdiction',h:'US IRS'}
];


test('India site search exposes India, US, UK, China, Canada and global results', async () => {
  const r = await runSearch('IN', 'jurisdiction', rows);
  for (const label of ['GST Calculator India','US Federal Income Tax','UK Income Tax','China Calculators','Canada Income Tax','Percentage Calculator']) {
    assert.ok(r.html.includes(label), label + ' remains discoverable');
  }
});

test('China site search keeps other countries public and searchable', async () => {
  const r = await runSearch('CN', 'jurisdiction', rows);
  for (const label of ['China Calculators','GST Calculator India','US Federal Income Tax','UK Income Tax','Canada Income Tax']) {
    assert.ok(r.html.includes(label), label + ' remains discoverable');
  }
});

test('US site search keeps India, UK, China, Canada and global results available', async () => {
  const r = await runSearch('US', 'jurisdiction', rows);
  for (const label of ['US Federal Income Tax','GST Calculator India','UK Income Tax','China Calculators','Canada Income Tax','Percentage Calculator']) {
    assert.ok(r.html.includes(label), label + ' remains discoverable');
  }
});

test('unknown country fallback continues to expose all public search results', async () => {
  const r = await runSearch('', 'jurisdiction', rows);
  for (const label of ['GST Calculator India','US Federal Income Tax','UK Income Tax','China Calculators','Canada Income Tax']) {
    assert.ok(r.html.includes(label), label + ' remains discoverable');
  }
});

test('changing country preference does not remove any search result', async () => {
  const r = await runSearch('IN', 'jurisdiction', rows);
  const before = r.html;
  const after = await r.setCountry('CN');
  assert.equal(after, before);
});

test('jurisdiction-specific tax and payroll calculators remain searchable worldwide', async () => {
  const r = await runSearch('IN', 'jurisdiction', rows);
  for (const label of ['Canada GST QST','Pakistan Income Tax','Philippines Income Tax','UK National Insurance']) {
    assert.ok(r.html.includes(label), label + ' remains discoverable');
  }
  const rmd = await runSearch('IN', 'RMD', rows);
  assert.ok(rmd.html.includes('US RMD'), 'US RMD remains discoverable');
});
