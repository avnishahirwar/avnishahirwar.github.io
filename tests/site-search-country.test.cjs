const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(new URL('../assets/site-search.js', 'file://' + __filename), 'utf8');
const searchIndex = JSON.parse(fs.readFileSync(new URL('../assets/site-search-index.json', 'file://' + __filename), 'utf8'));
const countryDirectory = fs.readFileSync(new URL('../international/countries/index.html', 'file://' + __filename), 'utf8');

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
  {u:'https://friendlycalculator.in/calculators/gst-qst-calculator-canada.html',t:'Canada GST QST Calculator',d:'Canada tax calculator for this jurisdiction',h:'Canada'},
  {u:'https://friendlycalculator.in/calculators/income-tax-calculator-pakistan.html',t:'Pakistan Income Tax Calculator',d:'Pakistan tax calculator for this jurisdiction',h:'Pakistan'},
  {u:'https://friendlycalculator.in/calculators/income-tax-philippines-calculator.html',t:'Philippines Income Tax Calculator',d:'Philippines tax calculator for this jurisdiction',h:'Philippines'},
  {u:'https://friendlycalculator.in/calculators/national-insurance-calculator.html',t:'UK National Insurance Calculator',d:'UK tax calculator for this jurisdiction',h:'UK'},
  {u:'https://friendlycalculator.in/calculators/rmd-calculator-required-minimum-distributions.html',t:'US RMD Calculator',d:'US tax calculator for this jurisdiction',h:'US IRS'}
];

test('India site search includes public country pages from every jurisdiction', async () => {
  const r = await runSearch('IN', 'jurisdiction', rows);
  for (const title of ['GST Calculator India','Percentage Calculator','US Federal Income Tax','UK Income Tax','China Calculators','Canada GST QST']) assert.match(r.html, new RegExp(title));
});

test("China site search includes India and other countries public pages", async () => {
  const r = await runSearch('CN', 'jurisdiction', rows);
  for (const title of ['China Calculators','GST Calculator India','US Federal Income Tax','UK Income Tax','Canada GST QST']) assert.match(r.html, new RegExp(title));
});

test("US site search includes India and other countries public pages", async () => {
  const r = await runSearch('US', 'jurisdiction', rows);
  for (const title of ['US Federal Income Tax','Percentage Calculator','GST Calculator India','UK Income Tax','China Calculators','Canada GST QST']) assert.match(r.html, new RegExp(title));
});

test("all countries public results remain available when the detected country is unknown", async () => {
  const r = await runSearch('', 'jurisdiction', rows);
  assert.match(r.html, /GST Calculator India/);
  assert.match(r.html, /US Federal Income Tax/);
  assert.match(r.html, /UK Income Tax/);
});
test('already-open site search retains worldwide results when a visitor changes country', async () => {
  const r = await runSearch('IN', 'jurisdiction', rows);
  for (const title of ['GST Calculator India','US Federal Income Tax','UK Income Tax','China Calculators','Canada GST QST']) assert.match(r.html, new RegExp(title));
  const changed = await r.setCountry('CN');
  for (const title of ['GST Calculator India','US Federal Income Tax','UK Income Tax','China Calculators','Canada GST QST']) assert.match(changed, new RegExp(title));
});
test('India search includes other-country GST and tax systems', async () => {
  const r = await runSearch('IN', 'jurisdiction', rows);
  for (const title of ['GST Calculator India','Canada GST QST','Pakistan Income Tax','Philippines Income Tax','UK National Insurance','US RMD']) assert.match(r.html, new RegExp(title));
});

test('country-specific Canada, Pakistan, Philippines, UK and US calculators are visible to every visitor', async () => {
  const ca = await runSearch('CA', 'jurisdiction', rows);
  for (const title of ['Canada GST QST','GST Calculator India','Pakistan Income Tax','Philippines Income Tax','UK National Insurance','US RMD']) assert.match(ca.html, new RegExp(title));
  const pk = await runSearch('PK', 'jurisdiction', rows);
  for (const title of ['Pakistan Income Tax','GST Calculator India','Canada GST QST','Philippines Income Tax','UK National Insurance','US RMD']) assert.match(pk.html, new RegExp(title));
  const ph = await runSearch('PH', 'jurisdiction', rows);
  for (const title of ['Philippines Income Tax','GST Calculator India','Pakistan Income Tax','Canada GST QST','UK National Insurance','US RMD']) assert.match(ph.html, new RegExp(title));
  const gb = await runSearch('GB', 'jurisdiction', rows);
  for (const title of ['UK National Insurance','GST Calculator India','US RMD','Canada GST QST','Pakistan Income Tax','Philippines Income Tax']) assert.match(gb.html, new RegExp(title));
  const us = await runSearch('US', 'jurisdiction', rows);
  for (const title of ['US RMD','GST Calculator India','UK National Insurance','Canada GST QST','Pakistan Income Tax','Philippines Income Tax']) assert.match(us.html, new RegExp(title));
});

test('site-wide search index has one record per public URL', () => {
  const urls = searchIndex.map(item => item.u);
  assert.equal(new Set(urls).size, urls.length, 'search index must not contain duplicate public URLs');
});

test('published China country hubs and the 195-market directory are indexed for site-wide search', () => {
  const indexed = new Set(searchIndex.map(item => item.u));
  for (const url of [
    'https://friendlycalculator.in/international/china/',
    'https://friendlycalculator.in/zh/international/china/',
    'https://friendlycalculator.in/international/countries/'
  ]) assert.ok(indexed.has(url), url + ' must be searchable by every visitor');
});

test('site-wide search finds the 195-market directory by country name', async () => {
  const directory = searchIndex.find(item => item.u === 'https://friendlycalculator.in/international/countries/');
  assert.ok(directory && directory.k, 'country names must be included in the searchable directory index');
  const slugs = [...countryDirectory.matchAll(/<li class="country" data-name="([^"]+)"/g)].map(match => match[1]);
  assert.equal(slugs.length, 195);
  for (const slug of slugs) assert.ok(directory.k.toLowerCase().includes(slug.toLowerCase()), slug + ' must be searchable');
  for (const country of ['Pakistan', 'Nigeria', 'Brazil', 'Japan', 'Cote d\'Ivoire']) {
    const result = await runSearch('IN', country, [directory]);
    assert.match(result.html, /Country Calculator Directory/);
  }
});
