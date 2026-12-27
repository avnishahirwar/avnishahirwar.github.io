(function (root) {
  'use strict';

  const roundMoney = value => Math.round((value + Number.EPSILON) * 100) / 100;
  const positiveAmount = (value, label) => {
    if (typeof value === 'string' && value.trim() === '') {
      throw new RangeError(label + ' must be a valid non-negative amount.');
    }
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount < 0) {
      throw new RangeError(label + ' must be a valid non-negative amount.');
    }
    return amount;
  };

  function calculateNewZealandTakeHome(annualGross, { studentLoan = false } = {}) {
    const gross = positiveAmount(annualGross, 'Annual gross income');
    const bands = [
      [15600, 0.105],
      [53500, 0.175],
      [78100, 0.30],
      [180000, 0.33],
      [Infinity, 0.39]
    ];
    let lower = 0;
    let incomeTax = 0;
    for (const [upper, rate] of bands) {
      if (gross <= lower) break;
      incomeTax += (Math.min(gross, upper) - lower) * rate;
      lower = upper;
    }
    incomeTax = roundMoney(incomeTax);
    const accLiableEarnings = Math.min(gross, 156641);
    const accEarnersLevy = roundMoney(accLiableEarnings * 0.0175);
    const studentLoanRepayment = studentLoan
      ? roundMoney(Math.max(0, gross - 24128) * 0.12)
      : 0;
    const totalDeductions = roundMoney(incomeTax + accEarnersLevy + studentLoanRepayment);
    return {
      taxYear: '2026-27',
      grossAnnualIncome: roundMoney(gross),
      incomeTax,
      accLiableEarnings: roundMoney(accLiableEarnings),
      accEarnersLevy,
      studentLoanRepayment,
      totalDeductions,
      netAnnualIncome: roundMoney(Math.max(0, gross - totalDeductions)),
      netMonthlyIncome: roundMoney(Math.max(0, gross - totalDeductions) / 12)
    };
  }

  function calculateSouthAfricaIncomeTax(annualTaxableIncome, { ageGroup = 'under65' } = {}) {
    const taxableIncome = positiveAmount(annualTaxableIncome, 'Annual taxable income');
    const brackets = [
      [245100, 0.18, 0],
      [383100, 0.26, 44118],
      [530200, 0.31, 79998],
      [695800, 0.36, 125599],
      [887000, 0.39, 185215],
      [1878600, 0.41, 259783],
      [Infinity, 0.45, 666339]
    ];
    const bracket = brackets.find(([upper]) => taxableIncome <= upper) || brackets[brackets.length - 1];
    const lowerBounds = [0, 245100, 383100, 530200, 695800, 887000, 1878600];
    const index = brackets.indexOf(bracket);
    const grossTax = index === 0
      ? taxableIncome * bracket[1]
      : bracket[2] + (taxableIncome - lowerBounds[index]) * bracket[1];
    const rebates = {
      under65: 17820,
      age65to74: 17820 + 9765,
      age75plus: 17820 + 9765 + 3249
    };
    if (!Object.prototype.hasOwnProperty.call(rebates, ageGroup)) {
      throw new RangeError('Choose a supported age group.');
    }
    const rebate = rebates[ageGroup];
    const annualTax = roundMoney(Math.max(0, grossTax - rebate));
    return {
      taxYear: '2027',
      period: '1 March 2026 to 28 February 2027',
      annualTaxableIncome: roundMoney(taxableIncome),
      grossTax: roundMoney(grossTax),
      rebate,
      annualTax,
      monthlyAverageTax: roundMoney(annualTax / 12),
      netAnnualIncomeAfterTax: roundMoney(Math.max(0, taxableIncome - annualTax)),
      ageGroup
    };
  }

  const api = { calculateNewZealandTakeHome, calculateSouthAfricaIncomeTax };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FCNZSATaxCalculators = api;

  if (typeof document === 'undefined') return;

  const money = (value, currency, locale) =>
    new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
  const renderRows = (target, title, rows, currency, locale) => {
    const output = document.getElementById(target);
    if (!output) return;
    output.replaceChildren();
    const heading = document.createElement('strong');
    heading.textContent = title;
    const list = document.createElement('dl');
    for (const [label, value] of rows) {
      const term = document.createElement('dt');
      term.textContent = label;
      const detail = document.createElement('dd');
      detail.textContent = money(value, currency, locale);
      list.append(term, detail);
    }
    output.append(heading, list);
  };

  const nzForm = document.getElementById('nz-tax-form');
  if (nzForm) {
    nzForm.addEventListener('submit', event => {
      event.preventDefault();
      const error = document.getElementById('nz-tax-error');
      try {
        const result = calculateNewZealandTakeHome(
          document.getElementById('nz-gross').value,
          { studentLoan: document.getElementById('nz-student-loan').checked }
        );
        renderRows('nz-tax-result', 'Estimated annual take-home: ' + money(result.netAnnualIncome, 'NZD', 'en-NZ'), [
          ['Gross annual income', result.grossAnnualIncome],
          ['Income tax', result.incomeTax],
          ['ACC earners’ levy', result.accEarnersLevy],
          ['Student loan repayment', result.studentLoanRepayment],
          ['Total deductions', result.totalDeductions],
          ['Annual take-home', result.netAnnualIncome],
          ['Monthly average take-home', result.netMonthlyIncome]
        ], 'NZD', 'en-NZ');
        error.textContent = '';
      } catch (err) { error.textContent = err.message; }
    });
  }

  const zaForm = document.getElementById('za-tax-form');
  if (zaForm) {
    zaForm.addEventListener('submit', event => {
      event.preventDefault();
      const error = document.getElementById('za-tax-error');
      try {
        const result = calculateSouthAfricaIncomeTax(
          document.getElementById('za-taxable').value,
          { ageGroup: document.getElementById('za-age').value }
        );
        renderRows('za-tax-result', 'Estimated annual tax: ' + money(result.annualTax, 'ZAR', 'en-ZA'), [
          ['Annual taxable income', result.annualTaxableIncome],
          ['Tax before rebates', result.grossTax],
          ['Age-based tax rebates', result.rebate],
          ['Estimated annual tax', result.annualTax],
          ['Monthly average tax', result.monthlyAverageTax],
          ['Income after estimated tax', result.netAnnualIncomeAfterTax]
        ], 'ZAR', 'en-ZA');
        error.textContent = '';
      } catch (err) { error.textContent = err.message; }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
