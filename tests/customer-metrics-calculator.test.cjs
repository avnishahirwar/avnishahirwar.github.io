'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { calculateCustomerMetrics } = require('../assets/customer-metrics-calculator.js');

const sample = {
  currency: 'INR',
  marketingSpend: 80000,
  salesSpend: 40000,
  otherAcquisitionSpend: 10000,
  acquiredCustomers: 100,
  periodRevenue: 200000,
  periodMonths: 1,
  customersAtStart: 1000,
  customersAtEnd: 980,
  newCustomersStillActive: 80,
  grossMarginPercent: 60,
  customerLifespanMonths: 12
};

test('calculates CAC, gross-profit CLV, ratio, payback, retention and churn', () => {
  const result = calculateCustomerMetrics(sample);
  assert.equal(result.totalAcquisitionSpend, 130000);
  assert.equal(result.customerAcquisitionCost, 1300);
  assert.equal(result.averageCustomers, 990);
  assert.equal(result.monthlyRevenuePerCustomer, 202.02);
  assert.equal(result.customerLifetimeValue, 1454.55);
  assert.equal(result.ltvCacRatio, 1.12);
  assert.equal(result.cacPaybackMonths, 10.73);
  assert.equal(result.retainedStartingCustomers, 900);
  assert.equal(result.retentionRatePercent, 90);
  assert.equal(result.churnRatePercent, 10);
});

test('supports a non-INR reporting currency without changing the arithmetic', () => {
  const result = calculateCustomerMetrics({ ...sample, currency: 'USD' });
  assert.equal(result.currency, 'USD');
  assert.equal(result.customerAcquisitionCost, 1300);
});

test('does not divide by zero when no new customers were acquired', () => {
  const result = calculateCustomerMetrics({ ...sample, acquiredCustomers: 0 });
  assert.equal(result.customerAcquisitionCost, null);
  assert.equal(result.ltvCacRatio, null);
  assert.equal(result.customerLifetimeValue, 1454.55);
});

test('shows retention as unavailable without a starting customer base', () => {
  const result = calculateCustomerMetrics({
    ...sample,
    customersAtStart: 0,
    customersAtEnd: 0,
    newCustomersStillActive: 0,
    periodRevenue: 0
  });
  assert.equal(result.retentionRatePercent, null);
  assert.equal(result.churnRatePercent, null);
});

test('rejects negative spend and revenue', () => {
  assert.throws(() => calculateCustomerMetrics({ ...sample, marketingSpend: -1 }), /Marketing spend/);
  assert.throws(() => calculateCustomerMetrics({ ...sample, periodRevenue: -1 }), /Revenue during reporting period/);
});

test('rejects invalid gross margin and reporting period', () => {
  assert.throws(() => calculateCustomerMetrics({ ...sample, grossMarginPercent: 101 }), /Gross margin/);
  assert.throws(() => calculateCustomerMetrics({ ...sample, periodMonths: 0 }), /Reporting period/);
});

test('rejects inconsistent customer counts', () => {
  assert.throws(() => calculateCustomerMetrics({ ...sample, newCustomersStillActive: 1000 }), /cannot exceed total customers/);
  assert.throws(() => calculateCustomerMetrics({ ...sample, customersAtStart: 100, customersAtEnd: 300, newCustomersStillActive: 10 }), /cannot exceed customers at the start/);
});

test('rejects fractional customer counts and unsupported currencies', () => {
  assert.throws(() => calculateCustomerMetrics({ ...sample, acquiredCustomers: 1.5 }), /whole-number/);
  assert.throws(() => calculateCustomerMetrics({ ...sample, currency: 'XYZ' }), /supported reporting currency/);
});

test('form submission recalculates visible metrics and displays validation errors', () => {
  const { mountCustomerMetricsCalculator } = require('../assets/customer-metrics-calculator.js');
  const values = { ...sample };
  const form = {
    elements: Object.entries(values).map(([name, value]) => ({ name, value: String(value) })),
    submitHandler: null,
    addEventListener(type, handler) {
      if (type === 'submit') this.submitHandler = handler;
    }
  };
  const errorNode = { textContent: '' };
  const noteNode = { textContent: '' };
  const outputs = new Map([
    'customerAcquisitionCost','customerLifetimeValue','ltvCacRatio','cacPaybackMonths',
    'retentionRatePercent','churnRatePercent','monthlyRevenuePerCustomer','averageCustomers'
  ].map(key => [key, { textContent: '' }]));
  const doc = {
    getElementById(id) {
      if (id === 'customer-metrics-form') return form;
      if (id === 'customer-metrics-error') return errorNode;
      if (id === 'customer-metrics-results-note') return noteNode;
      return null;
    },
    querySelector(selector) {
      const prefix = '[data-metric="';
      if (!selector.startsWith(prefix) || !selector.endsWith('"]')) return null;
      return outputs.get(selector.slice(prefix.length, -2)) || null;
    }
  };

  assert.equal(mountCustomerMetricsCalculator(doc), true);
  assert.equal(typeof form.submitHandler, 'function');
  assert.equal(outputs.get('customerAcquisitionCost').textContent, '₹1,300.00');
  assert.equal(outputs.get('customerLifetimeValue').textContent, '₹1,454.55');
  assert.equal(outputs.get('retentionRatePercent').textContent, '90.00%');

  values.marketingSpend = '-1';
  form.elements = Object.entries(values).map(([name, value]) => ({ name, value: String(value) }));
  let prevented = false;
  form.submitHandler({ preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.match(errorNode.textContent, /Marketing spend/);
});

test('customer calculator page is indexable, useful and discoverable', () => {
  const page = fs.readFileSync(path.join(__dirname, '../calculators/customer-calculator.html'), 'utf8');
  const business = fs.readFileSync(path.join(__dirname, '../calculator/business-calculators.html'), 'utf8');
  const additions = JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/calculator-search-index-additions.json'), 'utf8'));
  assert.match(page, /<title>Customer Metrics Calculator \| CAC, CLV &amp; Retention<\/title>/);
  assert.match(page, /<meta name="robots" content="index,follow/);
  assert.match(page, /rel="canonical" href="https:\/\/friendlycalculator\.in\/calculators\/customer-calculator\.html"/);
  assert.match(page, /applicationCategory":"BusinessApplication"/);
  assert.match(page, /Formula and calculation method/);
  assert.match(page, /Worked example/);
  assert.match(page, /Assumptions and limitations/);
  assert.match(page, /Frequently asked questions/);
  assert.match(page, /fc-cmp\.js/);
  assert.match(business, /href="\/calculators\/customer-calculator\.html"/);
  assert.ok(additions.some(entry => entry.url === '/calculators/customer-calculator.html' && entry.name === 'Customer Metrics Calculator'));
});
