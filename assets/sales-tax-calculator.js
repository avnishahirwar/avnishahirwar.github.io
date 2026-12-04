(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.FriendlySalesTaxCalculator = api;
  if (typeof document !== 'undefined') api.mount(document);
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function calculate({ amount, rate, mode = 'add' }) {
    if (amount === null || amount === undefined || String(amount).trim() === '') {
      throw new RangeError('Enter a valid amount of zero or more.');
    }
    if (rate === null || rate === undefined || String(rate).trim() === '') {
      throw new RangeError('Enter a sales-tax rate from 0% to 100%.');
    }
    const value = Number(amount);
    const taxRate = Number(rate);
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError('Enter a valid amount of zero or more.');
    }
    if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
      throw new RangeError('Enter a sales-tax rate from 0% to 100%.');
    }
    if (mode !== 'add' && mode !== 'extract') {
      throw new RangeError('Choose a supported calculation method.');
    }
    if (mode === 'add') {
      const tax = value * taxRate / 100;
      return { mode, rate: taxRate, subtotal: value, tax, total: value + tax };
    }
    const subtotal = value / (1 + taxRate / 100);
    return { mode, rate: taxRate, subtotal, tax: value - subtotal, total: value };
  }

  function mount(doc) {
    const form = doc.getElementById('sales-tax-form');
    if (!form || form.dataset.initialized === 'true') return;
    form.dataset.initialized = 'true';

    const amount = doc.getElementById('sales-tax-amount');
    const rate = doc.getElementById('sales-tax-rate');
    const mode = doc.getElementById('sales-tax-mode');
    const currency = doc.getElementById('sales-tax-currency');
    const amountLabel = doc.getElementById('sales-tax-amount-label');
    const result = doc.getElementById('sales-tax-result');
    const error = doc.getElementById('sales-tax-error');
    if (!amount || !rate || !mode || !currency || !amountLabel || !result || !error) return;

    const updateAmountLabel = () => {
      amountLabel.textContent = mode.value === 'extract' ? 'Tax-inclusive total' : 'Pre-tax price';
      amount.placeholder = mode.value === 'extract' ? 'Enter total including tax' : 'Enter price before tax';
    };
    const formatMoney = value => new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency.value
    }).format(value);
    const formatRate = value => new Intl.NumberFormat(undefined, {
      maximumFractionDigits: 3
    }).format(value) + '%';

    mode.addEventListener('change', updateAmountLabel);
    updateAmountLabel();

    form.addEventListener('submit', event => {
      event.preventDefault();
      error.textContent = '';
      try {
        if (typeof form.reportValidity === 'function' && !form.reportValidity()) return;
        const totals = calculate({ amount: amount.value, rate: rate.value, mode: mode.value });
        result.innerHTML =
          '<dl class="results-grid">' +
          '<div><dt>Pre-tax price</dt><dd>' + formatMoney(totals.subtotal) + '</dd></div>' +
          '<div><dt>Sales-tax rate</dt><dd>' + formatRate(totals.rate) + '</dd></div>' +
          '<div><dt>Estimated sales tax</dt><dd>' + formatMoney(totals.tax) + '</dd></div>' +
          '<div class="total"><dt>Total after tax</dt><dd>' + formatMoney(totals.total) + '</dd></div>' +
          '</dl><p class="fc-muted">Amounts are calculated at full precision and rounded for display using the selected currency format.</p>';
      } catch (err) {
        error.textContent = err instanceof Error ? err.message : 'Check the amount and rate, then try again.';
        result.textContent = 'Enter valid values to see your estimate.';
      }
    });
  }

  return { calculate, mount };
});
