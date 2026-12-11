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

test('India site search hides foreign-country local pages but retains India and global tools', async () => {
  const r = await runSearch('IN', 'jurisdiction', rows);
  assert.match(r.html, /GST Calculator India/);
  assert.match(r.html, /Percentage Calculator/);
  assert.doesNotMatch(r.html, /US Federal Income Tax|UK Income Tax|China Calculators|Canada Income Tax/);
});

test('China site search hides India and other countries local tax pages', async () => {
  const r = await runSearch('CN', 'jurisdiction', rows);
  assert.match(r.html, /China Calculators/);
  assert.doesNotMatch(r.html, /GST Calculator India|US Federal Income Tax|UK Income Tax|Canada Income Tax/);
});

test('US site search hides India tax tools but keeps US and global results', async () => {
  const r = await runSearch('US', 'jurisdiction', rows);
  assert.match(r.html, /US Federal Income Tax/);
  assert.match(r.html, /Percentage Calculator/);
  assert.doesNotMatch(r.html, /GST Calculator India|UK Income Tax|China Calculators|Canada Income Tax/);
});

test('global fallback does not filter country results when country is unknown', async () => {
  const r = await runSearch('', 'jurisdiction', rows);
  assert.match(r.html, /GST Calculator India/);
  assert.match(r.html, /US Federal Income Tax/);
  assert.match(r.html, /UK Income Tax/);
});
test('already-open site search refreshes when a visitor changes country', async () => {
  const r = await runSearch('IN', 'jurisdiction', rows);
  assert.match(r.html, /GST Calculator India/);
  const changed = await r.setCountry('CN');
  assert.match(changed, /China Calculators/);
  assert.doesNotMatch(changed, /GST Calculator India|US Federal Income Tax|UK Income Tax|Canada Income Tax/);
});
test('India search excludes other-country GST and tax systems', async () => {
  const r = await runSearch('IN', 'jurisdiction', rows);
  assert.match(r.html, /GST Calculator India/);
  assert.doesNotMatch(r.html, /Canada GST QST|Pakistan Income Tax|Philippines Income Tax|UK National Insurance|US RMD/);
});

test('country-specific Canada, Pakistan, Philippines, UK and US calculators stay with their jurisdiction', async () => {
  const ca = await runSearch('CA', 'jurisdiction', rows);
  assert.match(ca.html, /Canada GST QST/);
  assert.doesNotMatch(ca.html, /GST Calculator India|Pakistan Income Tax|Philippines Income Tax/);
  const pk = await runSearch('PK', 'jurisdiction', rows);
  assert.match(pk.html, /Pakistan Income Tax/);
  assert.doesNotMatch(pk.html, /GST Calculator India|Canada GST QST/);
  const ph = await runSearch('PH', 'jurisdiction', rows);
  assert.match(ph.html, /Philippines Income Tax/);
  assert.doesNotMatch(ph.html, /GST Calculator India|Pakistan Income Tax/);
  const gb = await runSearch('GB', 'jurisdiction', rows);
  assert.match(gb.html, /UK National Insurance/);
  assert.doesNotMatch(gb.html, /GST Calculator India|US RMD/);
  const us = await runSearch('US', 'jurisdiction', rows);
  assert.match(us.html, /US RMD/);
  assert.doesNotMatch(us.html, /GST Calculator India|UK National Insurance/);
});
