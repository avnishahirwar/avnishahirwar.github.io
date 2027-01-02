(function (root) {
  'use strict';

  const round2 = value => Math.round((value + Number.EPSILON) * 100) / 100;
  const nonNegative = (value, label) => {
    if (typeof value === 'string' && value.trim() === '') throw new RangeError(label + ' is required.');
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0) throw new RangeError(label + ' must be a valid non-negative amount.');
    return number;
  };

  function progressiveTax(amount, bands) {
    let lower = 0;
    let tax = 0;
    for (const [upper, rate] of bands) {
      if (amount <= lower) break;
      tax += (Math.min(amount, upper) - lower) * rate;
      lower = upper;
    }
    return tax;
  }

  function calculateJapanNationalIncomeTax(taxableIncome) {
    const raw = nonNegative(taxableIncome, 'Taxable income');
    const taxable = Math.floor(raw / 1000) * 1000;
    const bands = [
      [1950000, 0.05, 0],
      [3300000, 0.10, 97500],
      [6950000, 0.20, 427500],
      [9000000, 0.23, 636000],
      [18000000, 0.33, 1536000],
      [40000000, 0.40, 2796000],
      [Infinity, 0.45, 4796000]
    ];
    const band = bands.find(([limit]) => taxable <= limit) || bands[bands.length - 1];
    const nationalIncomeTax = Math.max(0, taxable * band[1] - band[2]);
    const totalWithReconstructionSurtax = Math.floor((nationalIncomeTax * 1.021) / 100) * 100;
    return {
      taxYear: '2026',
      taxableIncome: taxable,
      nationalIncomeTax,
      reconstructionSurtax: totalWithReconstructionSurtax - nationalIncomeTax,
      totalNationalTax: totalWithReconstructionSurtax
    };
  }

  function calculateFranceIncomeTax(householdTaxableIncome, { taxParts = 1 } = {}) {
    const income = nonNegative(householdTaxableIncome, 'Household taxable income');
    const parts = Number(taxParts);
    if (!Number.isFinite(parts) || parts < 0.5 || parts > 10 || Math.abs(parts * 2 - Math.round(parts * 2)) > 1e-9) {
      throw new RangeError('Tax shares must be from 0.5 to 10 in half-share steps.');
    }
    const incomePerPart = income / parts;
    const taxPerPart = progressiveTax(incomePerPart, [
      [11600, 0],
      [29579, 0.11],
      [84577, 0.30],
      [181917, 0.41],
      [Infinity, 0.45]
    ]);
    const totalIncomeTax = Math.round(taxPerPart * parts);
    return {
      taxYear: '2026 (income 2025)',
      householdTaxableIncome: round2(income),
      taxParts: parts,
      taxableIncomePerPart: round2(incomePerPart),
      taxPerPart: round2(taxPerPart),
      totalIncomeTax
    };
  }

  function calculateItalyIRPEF(taxableIncome) {
    const income = nonNegative(taxableIncome, 'Taxable income');
    const incomeTax = progressiveTax(income, [
      [28000, 0.23],
      [50000, 0.33],
      [Infinity, 0.43]
    ]);
    return {
      taxYear: '2026',
      taxableIncome: round2(income),
      nationalIRPEF: round2(incomeTax),
      monthlyAverage: round2(incomeTax / 12)
    };
  }

  function calculateNetherlandsBox1(taxableIncome) {
    const income = nonNegative(taxableIncome, 'Box 1 taxable income');
    const box1TaxAndNationalInsurance = progressiveTax(income, [
      [38883, 0.3575],
      [78426, 0.3756],
      [Infinity, 0.495]
    ]);
    return {
      taxYear: '2026',
      taxableBox1Income: round2(income),
      box1TaxAndNationalInsurance: round2(box1TaxAndNationalInsurance),
      monthlyAverage: round2(box1TaxAndNationalInsurance / 12),
      pensionAgeAssumption: 'Below AOW state pension age'
    };
  }

  function calculateIrelandPAYEAndUSC(grossPAYEIncome) {
    const gross = nonNegative(grossPAYEIncome, 'Annual PAYE income');
    const grossIncomeTax = progressiveTax(gross, [[44000, 0.20], [Infinity, 0.40]]);
    const personalTaxCredit = 2000;
    const employeeTaxCredit = Math.min(2000, gross * 0.20);
    const incomeTax = round2(Math.max(0, grossIncomeTax - personalTaxCredit - employeeTaxCredit));

    let usc = 0;
    if (gross > 13000) {
      usc = progressiveTax(gross, [
        [12012, 0.005],
        [28700, 0.02],
        [70044, 0.03],
        [Infinity, 0.08]
      ]);
    }
    const universalSocialCharge = round2(usc);
    const totalIncomeTaxAndUSC = round2(incomeTax + universalSocialCharge);
    return {
      taxYear: '2026',
      grossPAYEIncome: round2(gross),
      grossIncomeTax: round2(grossIncomeTax),
      personalTaxCredit,
      employeeTaxCredit: round2(employeeTaxCredit),
      incomeTax,
      universalSocialCharge,
      totalIncomeTaxAndUSC,
      incomeAfterIncomeTaxAndUSC: round2(Math.max(0, gross - totalIncomeTaxAndUSC))
    };
  }

  const api = {
    calculateJapanNationalIncomeTax,
    calculateFranceIncomeTax,
    calculateItalyIRPEF,
    calculateNetherlandsBox1,
    calculateIrelandPAYEAndUSC
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FCNextFiveCountryTax = api;

  if (typeof document === 'undefined') return;
  const currency = (value, code, locale) =>
    new Intl.NumberFormat(locale, { style: 'currency', currency: code, maximumFractionDigits: code === 'JPY' ? 0 : 2 }).format(value);
  const display = (target, title, rows, code, locale) => {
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
      detail.textContent = currency(value, code, locale);
      list.append(term, detail);
    }
    output.append(heading, list);
  };
  const bind = ({ form, error, result, input, action, options, code, locale, title, rows }) => {
    const element = document.getElementById(form);
    if (!element) return;
    element.addEventListener('submit', event => {
      event.preventDefault();
      const errorNode = document.getElementById(error);
      try {
        const args = [document.getElementById(input).value];
        if (options) args.push(options());
        const calculation = action(...args);
        display(result, title(calculation), rows(calculation), code, locale);
        errorNode.textContent = '';
      } catch (err) {
        errorNode.textContent = err.message || 'Please check the entered values.';
      }
    });
  };

  bind({
    form: 'jp-tax-form', error: 'jp-tax-error', result: 'jp-tax-result', input: 'jp-taxable',
    action: calculateJapanNationalIncomeTax, code: 'JPY', locale: 'ja-JP',
    title: r => 'Estimated national tax: ' + currency(r.totalNationalTax, 'JPY', 'ja-JP'),
    rows: r => [['Taxable income after ¥1,000 truncation', r.taxableIncome], ['National income tax', r.nationalIncomeTax], ['Reconstruction special income tax (rounded)', r.reconstructionSurtax], ['Total national tax', r.totalNationalTax]]
  });
  bind({
    form: 'fr-tax-form', error: 'fr-tax-error', result: 'fr-tax-result', input: 'fr-household-income',
    options: () => ({ taxParts: document.getElementById('fr-tax-parts').value }),
    action: calculateFranceIncomeTax, code: 'EUR', locale: 'fr-FR',
    title: r => 'Estimated household income tax: ' + currency(r.totalIncomeTax, 'EUR', 'fr-FR'),
    rows: r => [['Household taxable income', r.householdTaxableIncome], ['Tax shares (parts)', r.taxParts], ['Taxable income per share', r.taxableIncomePerPart], ['Tax per share', r.taxPerPart], ['Estimated total income tax', r.totalIncomeTax]]
  });
  bind({
    form: 'it-tax-form', error: 'it-tax-error', result: 'it-tax-result', input: 'it-taxable',
    action: calculateItalyIRPEF, code: 'EUR', locale: 'it-IT',
    title: r => 'Estimated national IRPEF: ' + currency(r.nationalIRPEF, 'EUR', 'it-IT'),
    rows: r => [['Taxable income', r.taxableIncome], ['National IRPEF before deductions and credits', r.nationalIRPEF], ['Monthly average (illustrative)', r.monthlyAverage]]
  });
  bind({
    form: 'nl-tax-form', error: 'nl-tax-error', result: 'nl-tax-result', input: 'nl-taxable',
    action: calculateNetherlandsBox1, code: 'EUR', locale: 'nl-NL',
    title: r => 'Estimated Box 1 tax and national insurance: ' + currency(r.box1TaxAndNationalInsurance, 'EUR', 'nl-NL'),
    rows: r => [['Taxable Box 1 income', r.taxableBox1Income], ['Box 1 tax and national insurance', r.box1TaxAndNationalInsurance], ['Monthly average (before tax credits)', r.monthlyAverage]]
  });
  bind({
    form: 'ie-tax-form', error: 'ie-tax-error', result: 'ie-tax-result', input: 'ie-gross',
    action: calculateIrelandPAYEAndUSC, code: 'EUR', locale: 'en-IE',
    title: r => 'Income remaining after Income Tax and USC: ' + currency(r.incomeAfterIncomeTaxAndUSC, 'EUR', 'en-IE'),
    rows: r => [['Gross PAYE income', r.grossPAYEIncome], ['Income tax before credits', r.grossIncomeTax], ['Single person tax credit', r.personalTaxCredit], ['Employee tax credit', r.employeeTaxCredit], ['Income Tax after credits', r.incomeTax], ['Universal Social Charge (USC)', r.universalSocialCharge], ['Total Income Tax and USC', r.totalIncomeTaxAndUSC], ['Income after Income Tax and USC', r.incomeAfterIncomeTaxAndUSC]]
  });
})(typeof window !== 'undefined' ? window : globalThis);
