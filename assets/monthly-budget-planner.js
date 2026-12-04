(() => {
  'use strict';
  const isHindi = (document.documentElement.lang || '').toLowerCase().startsWith('hi');
  const text = isHindi ? {
    invalid: 'कृपया सभी राशियों में शून्य या उससे अधिक वैध संख्या दर्ज करें।',
    result: 'गणना पूरी हुई। यह केवल आपके ब्राउज़र में है; डेटा भेजा या सहेजा नहीं गया।',
    income: 'कुल मासिक आय', expenses: 'कुल मासिक खर्च', left: 'आय में से खर्च घटाने पर शेष',
    currency: 'INR',
  } : {
    invalid: 'Enter a valid number of zero or more for every amount.',
    result: 'Calculated in your browser only; your figures were not sent or saved.',
    income: 'Total monthly income', expenses: 'Total monthly outgoings', left: 'Income remaining after listed outgoings',
    currency: 'INR',
  };
  const fields = [...document.querySelectorAll('[data-budget-amount]')];
  const output = document.getElementById('budget-results');
  const status = document.getElementById('budget-status');
  const currency = document.getElementById('budget-currency');
  const calculate = document.getElementById('calculate-budget');
  if (!fields.length || !output || !status || !currency || !calculate) return;
  const ids = fields.map(field => field.id);
  function calculateBudget() {
    const values = fields.map(field => field.value.trim() === '' ? 0 : Number(field.value));
    if (values.some(value => !Number.isFinite(value) || value < 0)) {
      output.replaceChildren();
      status.textContent = text.invalid;
      return;
    }
    const incomeFields = new Set(['monthly-income', 'other-income']);
    const income = values.reduce((sum, value, i) => sum + (incomeFields.has(ids[i]) ? value : 0), 0);
    const outgoings = values.reduce((sum, value, i) => sum + (incomeFields.has(ids[i]) ? 0 : value), 0);
    const remainder = income - outgoings;
    if (![income, outgoings, remainder].every(Number.isFinite)) {
      output.replaceChildren();
      status.textContent = text.invalid;
      return;
    }
    const formatter = new Intl.NumberFormat(isHindi ? 'hi-IN' : 'en-IN', {
      style: 'currency', currency: currency.value, maximumFractionDigits: 2,
    });
    const rows = [
      [text.income, income], [text.expenses, outgoings], [text.left, remainder],
    ];
    output.replaceChildren(...rows.map(([label, amount]) => {
      const row = document.createElement('div'); row.className = 'budget-result-row';
      const title = document.createElement('span'); title.textContent = label;
      const value = document.createElement('strong'); value.textContent = formatter.format(amount);
      row.append(title, value); return row;
    }));
    status.textContent = text.result;
  }
  calculate.addEventListener('click', calculateBudget);
  fields.forEach(field => field.addEventListener('input', calculateBudget));
  currency.addEventListener('change', calculateBudget);
  calculateBudget();
})();
