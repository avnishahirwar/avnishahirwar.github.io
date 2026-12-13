'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { calculateCustomerMetrics, mountCustomerMetricsForm } = require('../assets/customer-metrics-calculator.js');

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
  assert.throws(() => calculateCustomerMetrics({ ...sample, acquiredCustomers: 50 }), /cannot exceed new customers acquired/);
  assert.throws(() => calculateCustomerMetrics({ ...sample, customersAtStart: 100, customersAtEnd: 300, newCustomersStillActive: 10 }), /cannot exceed customers at the start/);
});

test('rejects fractional customer counts and unsupported currencies', () => {
  assert.throws(() => calculateCustomerMetrics({ ...sample, acquiredCustomers: 1.5 }), /whole-number/);
  assert.throws(() => calculateCustomerMetrics({ ...sample, currency: 'XYZ' }), /supported reporting currency/);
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
  assert.match(page, /cannot exceed the number acquired during the reporting period/i);
});


test('binds form submissions to visible customer metrics and reports invalid inputs', () => {
  const inputs = Object.fromEntries(Object.entries(sample).map(([name, value]) => [name, { value: String(value) }]));
  const listeners = {};
  const form = {
    dataset: {},
    elements: {
      namedItem(name) {
        return inputs[name] || null;
      }
    },
    addEventListener(type, callback) {
      listeners[type] = callback;
    }
  };
  const errorNode = { textContent: '' };
  const metricNames = [
    'customerAcquisitionCost',
    'customerLifetimeValue',
    'ltvCacRatio',
    'cacPaybackMonths',
    'retentionRatePercent',
    'churnRatePercent',
    'monthlyRevenuePerCustomer',
    'averageCustomers'
  ];
  const metricNodes = metricNames.map(name => ({
    textContent: '',
    getAttribute(attribute) {
      return attribute === 'data-metric' ? name : null;
    }
  }));
  const document = {
    getElementById(id) {
      if (id === 'customer-metrics-form') return form;
      if (id === 'customer-metrics-error') return errorNode;
      return null;
    },
    querySelectorAll(selector) {
      return selector === '[data-metric]' ? metricNodes : [];
    }
  };

  assert.equal(mountCustomerMetricsForm(document), true);
  const cac = metricNodes.find(node => node.getAttribute('data-metric') === 'customerAcquisitionCost');
  assert.match(cac.textContent, /1,300\.00/, 'initial results should be calculated from the default form values');

  inputs.marketingSpend.value = '100000';
  let prevented = false;
  listeners.submit({ preventDefault() { prevented = true; } });
  assert.equal(prevented, true, 'form submission must not navigate away');
  assert.match(cac.textContent, /1,500\.00/, 'changing an input and submitting should update the result');

  inputs.newCustomersStillActive.value = '1000';
  listeners.submit({ preventDefault() {} });
  assert.match(errorNode.textContent, /cannot exceed total customers/i, 'inconsistent customer counts must be shown to the user');
});
