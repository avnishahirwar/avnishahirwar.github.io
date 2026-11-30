/* India Section 123 / legacy 80C-equivalent deduction estimator.
 * Deterministic client-side arithmetic; does not validate legal eligibility.
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FriendlyCalculator80C = api;

  if (!root || !root.document) return;
  const init = () => {
    const form = root.document.getElementById('fc-80c-form');
    if (!form || form.dataset.fcInitialized === 'true') return;
    form.dataset.fcInitialized = 'true';
    const regime = root.document.getElementById('fc-80c-regime');
    const ids = {
      epf: 'fc-80c-epf',
      insurance: 'fc-80c-insurance',
      ppf: 'fc-80c-ppf',
      elss: 'fc-80c-elss',
      tuition: 'fc-80c-tuition',
      other: 'fc-80c-other'
    };
    const error = root.document.getElementById('fc-80c-error');
    const output = root.document.getElementById('fc-80c-result');
    const money = value => new Intl.NumberFormat('en-IN', {
      style: 'currency', currency: 'INR', maximumFractionDigits: 2
    }).format(value);

    function render() {
      error.textContent = '';
      const values = {};
      for (const [key, id] of Object.entries(ids)) {
        const field = root.document.getElementById(id);
        const raw = field ? field.value.trim() : '';
        values[key] = raw === '' ? 0 : Number(raw);
      }
      try {
        const result = api.calculate(values, regime.value);
        if (result.regime === 'new') {
          output.innerHTML = '<p><strong>Eligible payments entered:</strong> ' + money(result.totalEligible) + '</p>' +
            '<p><strong>Section 123 / 80C-equivalent deduction:</strong> ' + money(0) + '</p>' +
            '<p>The selected new concessional tax regime does not allow this deduction. Other separately permitted deductions are outside this calculator.</p>';
          return;
        }
        output.innerHTML = '<dl>' +
          '<dt>Total eligible payments entered</dt><dd>' + money(result.totalEligible) + '</dd>' +
          '<dt>Estimated deduction allowed (old regime)</dt><dd>' + money(result.allowedDeduction) + '</dd>' +
          '<dt>Unused part of the ₹1,50,000 limit</dt><dd>' + money(result.remainingLimit) + '</dd>' +
          '<dt>Amount above the aggregate limit</dt><dd>' + money(result.aboveLimit) + '</dd>' +
          '</dl><p class="muted">This is a deduction estimate, not tax saved. Eligibility is not independently verified.</p>';
      } catch (err) {
        output.textContent = 'Please correct the amounts and calculate again.';
        error.textContent = err && err.message ? err.message : 'Enter valid non-negative amounts.';
      }
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      render();
    });
    form.addEventListener('input', render);
    form.addEventListener('change', render);
    render();
  };

  if (root.document.readyState === 'loading') {
    root.document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  const LIMIT = 150000;
  const FIELDS = ['epf', 'insurance', 'ppf', 'elss', 'tuition', 'other'];

  function calculate(values, regime) {
    if (!values || typeof values !== 'object') {
      throw new TypeError('Enter the eligible payment amounts.');
    }
    if (regime !== 'old' && regime !== 'new') {
      throw new TypeError('Select a valid tax regime.');
    }
    const amounts = FIELDS.map(key => {
      const raw = values[key] === undefined || values[key] === null || values[key] === '' ? 0 : Number(values[key]);
      if (!Number.isFinite(raw) || raw < 0) {
        throw new RangeError('Amounts must be valid, non-negative numbers.');
      }
      return raw;
    });
    const totalEligible = amounts.reduce((sum, amount) => sum + amount, 0);
    if (!Number.isFinite(totalEligible)) {
      throw new RangeError('The combined amount is too large.');
    }
    const allowedDeduction = regime === 'old' ? Math.min(totalEligible, LIMIT) : 0;
    return {
      regime,
      totalEligible,
      allowedDeduction,
      remainingLimit: regime === 'old' ? Math.max(0, LIMIT - allowedDeduction) : null,
      aboveLimit: regime === 'old' ? Math.max(0, totalEligible - LIMIT) : null
    };
  }

  return { LIMIT, FIELDS, calculate };
});
