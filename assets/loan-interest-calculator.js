(function (root) {
  'use strict';

  function numberValue(value, label) {
    if (value === '' || value === null || value === undefined) {
      throw new RangeError(label + ' is required.');
    }
    var number = Number(value);
    if (!Number.isFinite(number)) throw new RangeError(label + ' must be a valid number.');
    return number;
  }

  function calculateLoanInterest(input) {
    input = input || {};
    var principal = numberValue(input.principal, 'Loan amount');
    var annualRate = numberValue(input.annualRate, 'Annual interest rate');
    var months = numberValue(input.months, 'Repayment tenure');
    var method = input.method || 'reducing-balance';

    if (principal <= 0) throw new RangeError('Loan amount must be greater than zero.');
    if (annualRate < 0) throw new RangeError('Annual interest rate cannot be negative.');
    if (!Number.isInteger(months) || months < 1 || months > 600) {
      throw new RangeError('Repayment tenure must be a whole number from 1 to 600 months.');
    }
    if (method !== 'reducing-balance' && method !== 'flat-rate') {
      throw new RangeError('Choose a supported interest method.');
    }

    var monthlyRate = annualRate / 1200;
    var installment = 0;
    var schedule = [];
    var balance = principal;
    var totalInterest = 0;
    var totalPayment = 0;

    if (method === 'reducing-balance') {
      installment = monthlyRate === 0
        ? principal / months
        : principal * monthlyRate / (1 - Math.pow(1 + monthlyRate, -months));
      if (!Number.isFinite(installment)) throw new RangeError('These values exceed the calculator range.');

      for (var month = 1; month <= months; month++) {
        var opening = balance;
        var interest = opening * monthlyRate;
        var payment = installment;
        var principalPaid = payment - interest;
        if (month === months) {
          principalPaid = balance;
          payment = principalPaid + interest;
        }
        balance = Math.max(0, balance - principalPaid);
        totalInterest += interest;
        totalPayment += payment;
        schedule.push({
          month: month,
          openingBalance: opening,
          payment: payment,
          interest: interest,
          principal: principalPaid,
          closingBalance: balance
        });
      }
    } else {
      var years = months / 12;
      totalInterest = principal * (annualRate / 100) * years;
      installment = (principal + totalInterest) / months;
      if (!Number.isFinite(installment) || !Number.isFinite(totalInterest)) {
        throw new RangeError('These values exceed the calculator range.');
      }
      var flatMonthlyInterest = totalInterest / months;
      for (var flatMonth = 1; flatMonth <= months; flatMonth++) {
        var flatOpening = balance;
        var flatPrincipal = flatMonth === months ? balance : principal / months;
        var flatPayment = flatPrincipal + flatMonthlyInterest;
        balance = Math.max(0, balance - flatPrincipal);
        totalPayment += flatPayment;
        schedule.push({
          month: flatMonth,
          openingBalance: flatOpening,
          payment: flatPayment,
          interest: flatMonthlyInterest,
          principal: flatPrincipal,
          closingBalance: balance
        });
      }
    }

    if (method === 'reducing-balance') {
      totalInterest = totalPayment - principal;
      if (Math.abs(totalInterest) < 1e-8) totalInterest = 0;
    } else {
      totalPayment = principal + totalInterest;
    }

    return {
      principal: principal,
      annualRate: annualRate,
      months: months,
      method: method,
      monthlyInstallment: installment,
      totalInterest: totalInterest,
      totalPayment: totalPayment,
      schedule: schedule
    };
  }

  var api = { calculateLoanInterest: calculateLoanInterest };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FCLoanInterest = api;
  if (typeof document === 'undefined') return;

  var form = document.getElementById('loan-interest-form');
  var output = document.getElementById('loan-interest-result');
  var error = document.getElementById('loan-interest-error');
  var method = document.getElementById('interest-method');
  var methodHelp = document.getElementById('interest-method-help');
  if (!form || !output || !error || !method) return;

  var money = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  function element(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function updateMethodHelp() {
    if (!methodHelp) return;
    methodHelp.textContent = method.value === 'flat-rate'
      ? 'Flat-rate mode calculates simple interest on the original loan amount for the full tenure.'
      : 'Reducing-balance mode calculates monthly interest on the remaining principal and derives a fixed monthly instalment.';
  }

  function render(result) {
    output.replaceChildren();
    var heading = element('h2', '', 'Your loan interest estimate');
    output.appendChild(heading);

    var grid = element('div', 'result-grid');
    [
      ['Estimated monthly instalment', money.format(result.monthlyInstallment)],
      ['Total interest', money.format(result.totalInterest)],
      ['Total scheduled repayment', money.format(result.totalPayment)]
    ].forEach(function (item) {
      var card = element('div', 'result-card');
      card.appendChild(element('span', '', item[0]));
      card.appendChild(element('strong', '', item[1]));
      grid.appendChild(card);
    });
    output.appendChild(grid);

    var note = result.method === 'flat-rate'
      ? 'Flat-rate estimate: interest is calculated on the original principal, not on the declining balance.'
      : 'Reducing-balance estimate: each month’s interest is calculated on the opening outstanding balance.';
    output.appendChild(element('p', 'result-note', note));

    var details = element('details', 'schedule-details');
    details.appendChild(element('summary', '', 'View amortisation schedule (' + result.months + ' monthly payments)'));
    var tableWrap = element('div', 'schedule-table-wrap');
    var table = element('table', 'schedule-table');
    var thead = document.createElement('thead');
    var header = document.createElement('tr');
    ['Month', 'Opening balance', 'Payment', 'Interest', 'Principal repaid', 'Closing balance'].forEach(function (label) {
      header.appendChild(element('th', '', label));
    });
    thead.appendChild(header);
    table.appendChild(thead);
    var tbody = document.createElement('tbody');
    result.schedule.forEach(function (row) {
      var tr = document.createElement('tr');
      [String(row.month), money.format(row.openingBalance), money.format(row.payment),
        money.format(row.interest), money.format(row.principal), money.format(row.closingBalance)]
        .forEach(function (value) { tr.appendChild(element('td', '', value)); });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    tableWrap.appendChild(table);
    details.appendChild(tableWrap);
    output.appendChild(details);
    output.hidden = false;
    output.style.display = 'block';
    error.hidden = true;
    error.textContent = '';
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    error.hidden = true;
    try {
      render(calculateLoanInterest({
        principal: document.getElementById('loan-principal').value,
        annualRate: document.getElementById('annual-interest-rate').value,
        months: document.getElementById('repayment-months').value,
        method: method.value
      }));
    } catch (problem) {
      output.hidden = true;
      output.style.display = 'none';
      error.textContent = problem && problem.message ? problem.message : 'Check the values and try again.';
      error.hidden = false;
    }
  });

  form.addEventListener('reset', function () {
    output.hidden = true;
    output.style.display = 'none';
    error.hidden = true;
    error.textContent = '';
  });
  method.addEventListener('change', updateMethodHelp);
  updateMethodHelp();
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
