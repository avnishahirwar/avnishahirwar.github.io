'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const T = require('../assets/home-top20.js');
const root = path.resolve(__dirname, '..');
const close = (a, b, eps = 0.01) => assert.ok(Math.abs(a - b) <= eps, a + ' vs ' + b);
const byId = id => T.CALCS.find(c => c.id === id);
const defaults = c => Object.fromEntries(c.fields.map(f => [f.k, f.type === 'date' ? (f.today ? '2026-12-01' : f.v) : (f.type === 'select' && !isNaN(Number(f.v)) ? Number(f.v) : f.v)]));
const money = value => Number(String(value).replace(/[₹,]/g, ''));

test('the homepage VIP widget contains the exact 20 requested calculators in order', () => {
  const ids = ['emi','sip','fd','rd','tax','gst','hra','ppf','home-loan','personal-loan','car-loan','salary','age','bmi','percentage','elig','mutual-fund','retirement','gratuity','pf'];
  assert.deepEqual(T.CALCS.map(c => c.id), ids);
  assert.equal(new Set(T.CALCS.map(c => c.id)).size, 20);
  for (const c of T.CALCS) assert.ok(fs.existsSync(path.join(root, c.url.slice(1))), c.url + ' must exist');
});

test('every VIP calculator returns finite, non-error results with its default inputs', () => {
  for (const c of T.CALCS) {
    const result = c.calc(defaults(c));
    assert.ok(!result.error, c.id + ': ' + result.error);
    assert.ok(result.rows.length >= 2 && result.rows.every(row => row[1] && !/NaN|Infinity/.test(row[1])), c.id + ' has a bad result row');
  }
});

test('EMI matches the standard reducing-balance formula', () => {
  close(T.emi(1000000, 8.5, 20), 8678.23);
  close(T.emi(120000, 0, 1), 10000);
});

test('SIP future value uses start-of-month instalments', () => {
  close(T.sipFV(5000, 12, 10), 1161695.38, 1);
  close(T.sipFV(1000, 0, 1), 12000);
});

test('FD and RD maturity calculations remain consistent', () => {
  const fd = byId('fd').calc({P: 100000, rate: 8, years: 1});
  close(money(fd.rows[0][1]), 108243.22, 0.01);
  const m = 5000, rate = 6.5, months = 60, i = rate / 400, n = months / 3;
  const closed = m * (Math.pow(1 + i, n) - 1) / (1 - Math.pow(1 + i, -1 / 3));
  close(T.rdMaturity(m, rate, months), closed, 0.5);
});

test('PPF 15-year maturity respects the yearly deposit cap', () => {
  let bal = 0; for (let y = 0; y < 15; y++) bal = (bal + 150000) * 1.071;
  close(T.ppfMaturity(150000, 7.1, 15), bal, 0.01);
  assert.ok(byId('ppf').calc({dep: 200000, rate: 7.1, years: 15}).error);
  assert.ok(byId('ppf').calc({dep: 100000, rate: 7.1, years: 10}).error);
});

test('home, personal and car loan widgets use the same standard EMI formula', () => {
  for (const id of ['home-loan','personal-loan','car-loan']) {
    const result = byId(id).calc({P: 1000000, rate: 8.5, years: 20});
    close(money(result.rows[0][1]), T.emi(1000000, 8.5, 20));
    assert.ok(money(result.rows[1][1]) > 0);
  }
});

test('GST adds and removes tax correctly', () => {
  assert.equal(byId('gst').calc({amt: 10000, rate: 18, mode: 'excl'}).rows[0][1], '₹1,800');
  assert.equal(byId('gst').calc({amt: 11800, rate: 18, mode: 'incl'}).rows[0][1], '₹1,800');
});

test('income tax follows the Tax Year 2026-27 new-regime logic used by the full calculator', () => {
  assert.equal(T.newRegimeTax(1275000).total, 0);
  const result = T.newRegimeTax(1500000);
  close(result.taxable, 1425000);
  close(result.before, 93750);
  close(result.rebate, 0, 0.001);
  close(result.total, 97500);
  assert.ok(byId('tax').calc({gross: 6000000}).error);
});

test('HRA exemption is the least of the three statutory limbs', () => {
  assert.equal(T.hraExemption(50000, 20000, 18000, true), 13000);
  assert.equal(T.hraExemption(50000, 10000, 18000, true), 10000);
  assert.equal(T.hraExemption(50000, 20000, 18000, false), 13000);
  assert.equal(T.hraExemption(50000, 20000, 4000, true), 0);
});

test('gratuity uses wages × 15 ÷ 26 × completed years and needs five years', () => {
  assert.equal(byId('gratuity').calc({salary: 26000, years: 10}).rows[0][1], '₹1,50,000');
  assert.ok(byId('gratuity').calc({salary: 26000, years: 4}).error);
});

test('salary take-home, mutual fund, retirement and PF projections are finite and consistent', () => {
  const salary = byId('salary').calc({gross: 75000, pf: 9000, tds: 3000, pt: 200});
  assert.equal(salary.rows[0][1], '₹62,800');
  const mutual = byId('mutual-fund').calc({P: 100000, rate: 12, years: 10});
  close(money(mutual.rows[0][1]), 100000 * Math.pow(1.12, 10), 0.1);
  const retirement = byId('retirement').calc({corpus: 1000000, m: 10000, rate: 10, years: 20});
  close(money(retirement.rows[0][1]), 1000000 * Math.pow(1 + 10 / 1200, 240) + T.sipFV(10000, 10, 20), 1);
  const pf = byId('pf').calc({basic: 40000, employee: 12, employer: 3.67, rate: 8.25, years: 1});
  assert.ok(money(pf.rows[0][1]) > money(pf.rows[1][1]));
});

test('percentage, adult BMI screening and age calculations', () => {
  assert.equal(byId('percentage').calc({a: 20, b: 500}).rows[0][1], '100');
  assert.equal(byId('bmi').calc({w: 70, h: 175}).rows[1][1], 'Within adult reference range');
  const parts = T.ageParts(new Date('1995-06-15T00:00:00'), new Date('2026-12-01T00:00:00'));
  assert.deepEqual(parts, {years: 31, months: 5, days: 16});
  assert.ok(byId('age').calc({dob: '2030-01-01', asof: '2026-01-01'}).error);
});

test('loan eligibility uses the affordable EMI and reducing-balance principal formula', () => {
  const result = T.eligibility(100000, 10000, 8.5, 20, 50);
  close(result.maxEmi, 40000);
  close(result.loan, 40000 * (1 - Math.pow(1 + 8.5 / 1200, -240)) / (8.5 / 1200), 0.5);
});

test('homepage puts search before VIP calculators and keeps exactly 20 crawlable VIP links', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const top = html.indexOf('id="top-20-calculators"');
  const search = html.indexOf('id="home-tool-search-title"');
  assert.ok(top > 0, 'VIP section is present');
  assert.ok(search > 0 && search < top, 'Search block appears before the VIP section');
  assert.ok(html.includes('data-top20'));
  const lazyLoader = fs.readFileSync(path.join(root, 'assets/homepage-lazy-widgets.js'), 'utf8');
  assert.ok(html.includes('/assets/homepage-lazy-widgets.js'));
  assert.ok(lazyLoader.includes('/assets/home-top20.js'));
  const section = html.slice(top, html.indexOf('</section>', top));
  for (const c of T.CALCS) assert.ok(section.includes('href="' + c.url + '"'), c.id + ' link in static VIP list');
  assert.equal((section.match(/<li><a href=/g) || []).length, 20);
});
