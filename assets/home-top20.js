/* Top 20 calculators for India: lightweight homepage widget.
 * Pure formula functions are exported for tests (CommonJS); the UI mounts on [data-top20]. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    var api = factory();
    root.FCTop20 = api;
    var start = function () { api.mount(document); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var INR = function (n) { return '₹' + Number(n).toLocaleString('en-IN', {maximumFractionDigits: 2, minimumFractionDigits: 0}); };
  var NUM = function (n, d) { return Number(n).toLocaleString('en-IN', {maximumFractionDigits: d == null ? 2 : d}); };
  var PCT = function (n) { return NUM(n, 2) + '%'; };
  var bad = function (m) { return {error: m}; };
  var finite = function () { for (var i = 0; i < arguments.length; i++) if (!isFinite(arguments[i])) return false; return true; };

  function emi(P, rate, years) {
    var n = Math.round(years * 12), r = rate / 1200;
    return r === 0 ? P / n : P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
  }
  function sipFV(m, rate, years) { // instalment at start of each month
    var i = rate / 1200, n = Math.round(years * 12);
    return i === 0 ? m * n : m * ((Math.pow(1 + i, n) - 1) / i) * (1 + i);
  }
  function rdMaturity(m, rate, months) { // quarterly compounding, deposit at start of each month
    var q = Math.pow(1 + rate / 400, 1 / 3), sum = 0;
    for (var k = 1; k <= months; k++) sum += m * Math.pow(q, months - k + 1);
    return sum;
  }
  function ppfMaturity(dep, rate, years) { // deposit at start of each year, annual compounding
    var bal = 0;
    for (var y = 0; y < years; y++) bal = (bal + dep) * (1 + rate / 100);
    return bal;
  }
  function newRegimeTax(gross) {
    var std = 75000, taxable = Math.max(0, gross - std);
    var slabs = [[400000, 0], [800000, 0.05], [1200000, 0.10], [1600000, 0.15], [2000000, 0.20], [2400000, 0.25], [Infinity, 0.30]];
    var tax = 0, prev = 0;
    for (var i = 0; i < slabs.length; i++) {
      if (taxable > prev) tax += (Math.min(taxable, slabs[i][0]) - prev) * slabs[i][1];
      prev = slabs[i][0];
    }
    var rebate = taxable <= 1200000 ? Math.min(tax, 60000) : Math.min(tax, Math.max(0, tax - (taxable - 1200000)));
    var after = Math.max(0, tax - rebate), cess = after * 0.04;
    return {taxable: taxable, before: tax, rebate: rebate, cess: cess, total: after + cess};
  }
  function hraExemption(basic, hra, rent, metro) {
    var a = hra, b = Math.max(0, rent - 0.10 * basic), c = (metro ? 0.5 : 0.4) * basic;
    return Math.min(a, b, c);
  }
  function ageParts(dob, asOf) {
    var y = asOf.getFullYear() - dob.getFullYear(), m = asOf.getMonth() - dob.getMonth(), d = asOf.getDate() - dob.getDate();
    if (d < 0) { m--; d += new Date(asOf.getFullYear(), asOf.getMonth(), 0).getDate(); }
    if (m < 0) { y--; m += 12; }
    return {years: y, months: m, days: d};
  }
  function swp(corpus, withdraw, rate, years) {
    var bal = corpus, i = rate / 1200, n = Math.round(years * 12), total = 0, month = 0;
    for (month = 1; month <= n; month++) {
      bal = bal * (1 + i);
      if (bal <= withdraw) { total += bal; bal = 0; break; }
      bal -= withdraw; total += withdraw;
    }
    return {balance: bal, withdrawn: total, months: Math.min(month, n)};
  }
  function eligibility(income, existing, rate, years, foir) {
    var maxEmi = Math.max(0, income * foir / 100 - existing), r = rate / 1200, n = Math.round(years * 12);
    var loan = r === 0 ? maxEmi * n : maxEmi * (1 - Math.pow(1 + r, -n)) / r;
    return {maxEmi: maxEmi, loan: loan};
  }

  var F = function (k, label, v, extra) { var o = {k: k, label: label, v: v}; for (var x in (extra || {})) o[x] = extra[x]; return o; };

  function loanRows(v) {
    if (!(v.P > 0 && v.rate >= 0 && v.years > 0)) return bad('Enter a loan amount and tenure above zero.');
    var n = Math.round(v.years * 12), e = emi(v.P, v.rate, v.years);
    return {rows: [['Monthly EMI', INR(e), 1], ['Total interest', INR(e * n - v.P)], ['Total repayment', INR(e * n)]]};
  }

  function epfEstimate(basic, employeePct, employerPct, rate, years) {
    var monthly = basic * (employeePct + employerPct) / 100;
    var balance = 0, months = Math.round(years * 12), i = rate / 1200;
    for (var m = 0; m < months; m++) balance = balance * (1 + i) + monthly;
    return {balance: balance, contributions: monthly * months};
  }

  var CALCS = [
    {id: 'emi', name: 'EMI', url: '/calculators/loan-emi-calculator.html', fields: [F('P', 'Loan amount (₹)', 1000000), F('rate', 'Interest rate (% per year)', 9, {step: 0.01}), F('years', 'Tenure (years)', 20)],
      calc: loanRows},
    {id: 'sip', name: 'SIP', url: '/calculators/sip-calculator.html', fields: [F('m', 'Monthly investment (₹)', 5000), F('rate', 'Expected return (% per year)', 12, {step: 0.1}), F('years', 'Period (years)', 10)],
      note: 'Illustrative compounding only. Mutual fund returns are market-linked and not guaranteed.',
      calc: function (v) {
        if (!(v.m > 0 && v.rate >= 0 && v.years > 0)) return bad('Enter a monthly amount and period above zero.');
        var fv = sipFV(v.m, v.rate, v.years), inv = v.m * Math.round(v.years * 12);
        return {rows: [['Estimated future value', INR(fv), 1], ['Amount invested', INR(inv)], ['Estimated growth', INR(fv - inv)]]};
      }},
    {id: 'fd', name: 'FD', url: '/calculators/fd-calculator.html', fields: [F('P', 'Deposit (₹)', 500000), F('rate', 'Interest rate (% per year)', 7, {step: 0.01}), F('years', 'Tenure (years)', 5)],
      note: 'Quarterly compounding. Confirm the applicable rate and compounding method with your bank.',
      calc: function (v) {
        if (!(v.P > 0 && v.rate >= 0 && v.years > 0)) return bad('Enter a deposit and tenure above zero.');
        var a = v.P * Math.pow(1 + v.rate / 400, 4 * v.years);
        return {rows: [['Maturity amount', INR(a), 1], ['Interest earned', INR(a - v.P)], ['Deposit', INR(v.P)]]};
      }},
    {id: 'rd', name: 'RD', url: '/calculators/rd-calculator.html', fields: [F('m', 'Monthly deposit (₹)', 5000), F('rate', 'Interest rate (% per year)', 6.5, {step: 0.01}), F('months', 'Tenure (months)', 60)],
      note: 'Quarterly compounding with monthly deposits. Bank maturity values may differ slightly.',
      calc: function (v) {
        if (!(v.m > 0 && v.rate >= 0 && v.months >= 1)) return bad('Enter a monthly deposit and tenure above zero.');
        var months = Math.round(v.months), a = rdMaturity(v.m, v.rate, months);
        return {rows: [['Maturity amount', INR(a), 1], ['Total deposited', INR(v.m * months)], ['Interest earned', INR(a - v.m * months)]]};
      }},
    {id: 'tax', name: 'Income Tax', url: '/calculators/income-tax-calculator.html', fields: [F('gross', 'Annual salary income (₹)', 1500000)],
      note: 'Illustrative new-regime estimate for Tax Year 2026–27, resident individual, salary income and standard deduction. Other income and special cases need the full calculator.',
      calc: function (v) {
        if (!(v.gross >= 0)) return bad('Enter your annual salary income.');
        if (v.gross - 75000 > 5000000) return bad('Surcharge may apply. Please use the full income tax calculator.');
        var t = newRegimeTax(v.gross);
        return {rows: [['Estimated tax payable', INR(t.total), 1], ['Taxable income', INR(t.taxable)], ['Tax before rebate', INR(t.before)], ['Section 87A rebate', INR(t.rebate)], ['Health & education cess', INR(t.cess)]]};
      }},
    {id: 'gst', name: 'GST', url: '/calculators/gst-calculator.html', fields: [F('amt', 'Amount (₹)', 10000), F('rate', 'GST rate (%)', 18, {step: 0.01}), F('mode', 'Amount is', 'excl', {type: 'select', options: [['excl', 'Without GST (add GST)'], ['incl', 'With GST (remove GST)']]})],
      calc: function (v) {
        if (!(v.amt > 0 && v.rate >= 0)) return bad('Enter an amount above zero.');
        var base = v.mode === 'incl' ? v.amt / (1 + v.rate / 100) : v.amt, gst = base * v.rate / 100;
        return {rows: [['GST amount', INR(gst), 1], ['Amount without GST', INR(base)], ['Amount with GST', INR(base + gst)], ['CGST + SGST (each)', INR(gst / 2)]]};
      }},
    {id: 'hra', name: 'HRA', url: '/calculators/hra-calculator.html', fields: [F('basic', 'Monthly basic + DA (₹)', 50000), F('hra', 'Monthly HRA received (₹)', 20000), F('rent', 'Monthly rent paid (₹)', 18000), F('metro', 'City', 'yes', {type: 'select', options: [['yes', 'Delhi, Mumbai, Kolkata, Chennai (50%)'], ['no', 'Other city (40%)']]})],
      note: 'Old tax regime only. Exemption is the least of HRA received, rent minus 10% of basic, and 50%/40% of basic.',
      calc: function (v) {
        if (!(v.basic > 0 && v.hra >= 0 && v.rent >= 0)) return bad('Enter basic salary, HRA and rent.');
        var e = hraExemption(v.basic, v.hra, v.rent, v.metro === 'yes');
        return {rows: [['Monthly HRA exemption', INR(e), 1], ['Yearly HRA exemption', INR(e * 12)], ['Taxable HRA per year', INR((v.hra - e) * 12)]]};
      }},
    {id: 'ppf', name: 'PPF', url: '/calculators/ppf-calculator.html', fields: [F('dep', 'Yearly deposit (₹, max 1,50,000)', 150000), F('rate', 'Interest rate (% per year)', 7.1, {step: 0.01}), F('years', 'Years (minimum 15)', 15)],
      note: 'Government-notified rates can change. Deposit assumed at the start of each year.',
      calc: function (v) {
        if (!(v.dep > 0 && v.dep <= 150000)) return bad('The yearly PPF deposit must be between ₹1 and ₹1,50,000.');
        if (!(v.years >= 15 && v.rate >= 0)) return bad('PPF runs for at least 15 years.');
        var a = ppfMaturity(v.dep, v.rate, Math.round(v.years));
        return {rows: [['Maturity amount', INR(a), 1], ['Total deposited', INR(v.dep * Math.round(v.years))], ['Interest earned', INR(a - v.dep * Math.round(v.years))]]};
      }},
    {id: 'home-loan', name: 'Home Loan', url: '/calculators/home-loan-emi-calculator.html', fields: [F('P', 'Home loan amount (₹)', 5000000), F('rate', 'Interest rate (% per year)', 8.5, {step: 0.01}), F('years', 'Tenure (years)', 20)],
      note: 'Estimate only. The lender’s sanctioned rate, fees and repayment terms control the actual schedule.',
      calc: loanRows},
    {id: 'personal-loan', name: 'Personal Loan', url: '/calculators/personal-loan-emi-calculator.html', fields: [F('P', 'Loan amount (₹)', 500000), F('rate', 'Interest rate (% per year)', 12, {step: 0.01}), F('years', 'Tenure (years)', 5)],
      note: 'Estimate only. Check lender fees, reducing-balance method and prepayment terms.',
      calc: loanRows},
    {id: 'car-loan', name: 'Car Loan', url: '/calculators/car-loan-emi-calculator.html', fields: [F('P', 'Car loan amount (₹)', 1000000), F('rate', 'Interest rate (% per year)', 9.5, {step: 0.01}), F('years', 'Tenure (years)', 5)],
      note: 'Estimate only. The final repayment schedule depends on lender terms and fees.',
      calc: loanRows},
    {id: 'salary', name: 'Salary', url: '/calculators/salary-calculator.html', fields: [F('gross', 'Monthly gross salary (₹)', 75000), F('pf', 'Monthly PF deduction (₹)', 9000), F('tds', 'Monthly TDS (₹)', 3000), F('pt', 'Monthly professional tax (₹)', 200)],
      note: 'A simple take-home estimate. Actual payslips may include additional allowances, deductions and tax adjustments.',
      calc: function (v) {
        if (!(v.gross > 0 && v.pf >= 0 && v.tds >= 0 && v.pt >= 0 && v.pf + v.tds + v.pt <= v.gross)) return bad('Check gross salary and deductions.');
        var net = v.gross - v.pf - v.tds - v.pt;
        return {rows: [['Estimated monthly take-home', INR(net), 1], ['Annual gross salary', INR(v.gross * 12)], ['Annual deductions', INR((v.pf + v.tds + v.pt) * 12)], ['Estimated annual take-home', INR(net * 12)]]};
      }},
    {id: 'age', name: 'Age', url: '/calculators/age-calculator.html', fields: [F('dob', 'Date of birth', '1995-06-15', {type: 'date'}), F('asof', 'Age as on', '', {type: 'date', today: true})],
      calc: function (v) {
        var dob = new Date(v.dob + 'T00:00:00'), asOf = new Date((v.asof || '') + 'T00:00:00');
        if (isNaN(dob) || isNaN(asOf) || dob > asOf) return bad('Enter a valid date of birth that is not after the “age as on” date.');
        var p = ageParts(dob, asOf), days = Math.round((asOf - dob) / 86400000);
        return {rows: [['Age', p.years + ' years, ' + p.months + ' months, ' + p.days + ' days', 1], ['Total days lived', NUM(days, 0)]]};
      }},
    {id: 'bmi', name: 'BMI', url: '/calculators/bmi-calculator.html', fields: [F('w', 'Weight (kg)', 70, {step: 0.1}), F('h', 'Height (cm)', 170, {step: 0.1})],
      note: 'Adult screening estimate only, not a diagnosis. BMI categories are not suitable for children or teenagers; use an age-appropriate clinical assessment.',
      calc: function (v) {
        if (!(v.w > 0 && v.h > 0)) return bad('Enter weight and height above zero.');
        var b = v.w / Math.pow(v.h / 100, 2), category = b < 18.5 ? 'Below adult reference range' : b < 25 ? 'Within adult reference range' : b < 30 ? 'Above adult reference range' : 'Higher adult reference range';
        return {rows: [['BMI', NUM(b, 1), 1], ['Adult screening category', category, 1]]};
      }},
    {id: 'percentage', name: 'Percentage', url: '/calculators/percentage-calculator.html', fields: [F('a', 'Value A', 20), F('b', 'Value B', 500)],
      calc: function (v) {
        if (!finite(v.a, v.b)) return bad('Enter both values.');
        var rows = [['A% of B', NUM(v.a / 100 * v.b, 4), 1]];
        if (v.b !== 0) rows.push(['A is what % of B', PCT(v.a / v.b * 100)]);
        if (v.a !== 0) rows.push(['Change from A to B', PCT((v.b - v.a) / Math.abs(v.a) * 100)]);
        return {rows: rows};
      }},
    {id: 'elig', name: 'Loan Eligibility', url: '/calculators/home-loan-eligibility-calculator.html', fields: [F('inc', 'Monthly income (₹)', 100000), F('ex', 'Existing monthly EMIs (₹)', 10000), F('rate', 'Interest rate (% per year)', 8.5, {step: 0.01}), F('years', 'Tenure (years)', 20), F('foir', 'Share of income for EMIs (%)', 50)],
      note: 'An estimate only. Banks apply their own income, credit-score and obligation rules.',
      calc: function (v) {
        if (!(v.inc > 0 && v.years > 0 && v.foir > 0 && v.foir <= 100 && v.rate >= 0 && v.ex >= 0)) return bad('Enter income, tenure and a share between 1 and 100%.');
        var e = eligibility(v.inc, v.ex, v.rate, v.years, v.foir);
        return {rows: [['Estimated eligible loan', INR(e.loan), 1], ['Maximum affordable EMI', INR(e.maxEmi)]]};
      }},
    {id: 'mutual-fund', name: 'Mutual Fund', url: '/calculators/mutual-fund-return-calculator.html', fields: [F('P', 'Lump-sum investment (₹)', 100000), F('rate', 'Assumed annual return (%)', 12, {step: 0.1}), F('years', 'Holding period (years)', 10)],
      note: 'Illustrative lump-sum compounding. Market-linked returns are not guaranteed and actual fund expenses and taxes are not included.',
      calc: function (v) {
        if (!(v.P > 0 && v.rate >= 0 && v.years > 0)) return bad('Enter an investment and holding period above zero.');
        var fv = v.P * Math.pow(1 + v.rate / 100, v.years);
        return {rows: [['Estimated future value', INR(fv), 1], ['Amount invested', INR(v.P)], ['Estimated growth', INR(fv - v.P)]]};
      }},
    {id: 'retirement', name: 'Retirement', url: '/calculators/retirement-corpus-calculator.html', fields: [F('corpus', 'Current retirement savings (₹)', 1000000), F('m', 'Monthly contribution (₹)', 10000), F('rate', 'Assumed annual return (%)', 10, {step: 0.1}), F('years', 'Years to retirement', 20)],
      note: 'Illustrative projection, not a guaranteed return or pension entitlement.',
      calc: function (v) {
        if (!(v.corpus >= 0 && v.m >= 0 && (v.corpus + v.m) > 0 && v.rate >= 0 && v.years > 0)) return bad('Enter a current corpus or monthly contribution and a positive period.');
        var n = Math.round(v.years * 12), currentFV = v.corpus * Math.pow(1 + v.rate / 1200, n);
        var contributionsFV = sipFV(v.m, v.rate, v.years), invested = v.corpus + v.m * n, fv = currentFV + contributionsFV;
        return {rows: [['Projected retirement corpus', INR(fv), 1], ['Total contributions', INR(invested)], ['Estimated growth', INR(fv - invested)]]};
      }},
    {id: 'gratuity', name: 'Gratuity', url: '/calculators/gratuity-calculator.html', fields: [F('salary', 'Last drawn monthly basic + DA (₹)', 60000), F('years', 'Completed years of service', 10)],
      note: 'For employees covered by the Payment of Gratuity Act. Eligibility and tax treatment depend on the applicable rules.',
      calc: function (v) {
        if (!(v.salary > 0 && v.years >= 5)) return bad('Enter wages and at least 5 completed years of service.');
        var g = v.salary * 15 / 26 * Math.floor(v.years);
        return {rows: [['Estimated gratuity', INR(g), 1], ['Illustrative tax-exempt ceiling', INR(2000000)], ['Amount above ceiling', INR(Math.max(0, g - 2000000))]]};
      }},
    {id: 'pf', name: 'PF', url: '/calculators/epf-calculator.html', fields: [F('basic', 'Monthly basic + DA (₹)', 40000), F('employee', 'Employee contribution (%)', 12, {step: 0.01}), F('employer', 'Employer EPF share (%)', 3.67, {step: 0.01}), F('rate', 'Assumed annual interest (%)', 8.25, {step: 0.01}), F('years', 'Years', 20)],
      note: 'Illustrative EPF projection. Employer contributions may be split between EPF and EPS; verify current EPFO rates and your payslip.',
      calc: function (v) {
        if (!(v.basic > 0 && v.employee >= 0 && v.employer >= 0 && v.rate >= 0 && v.years > 0)) return bad('Check salary, contribution rates and years.');
        var estimate = epfEstimate(v.basic, v.employee, v.employer, v.rate, v.years);
        return {rows: [['Estimated PF balance', INR(estimate.balance), 1], ['Total employee + employer contributions', INR(estimate.contributions)], ['Estimated interest', INR(estimate.balance - estimate.contributions)]]};
      }}
  ];
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in (attrs || {})) { if (k === 'text') n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { n.appendChild(c); });
    return n;
  }
  function todayISO() { var d = new Date(), p = function (x) { return String(x).padStart(2, '0'); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }

  function mount(doc) {
    var host = doc.querySelector('[data-top20]');
    if (!host || host.getAttribute('data-ready')) return;
    host.setAttribute('data-ready', '1');
    var tabs = el('div', {'class': 'top20-tabs', role: 'tablist', 'aria-label': 'Top 20 calculators in India'});
    var panel = el('div', {'class': 'top20-panel', role: 'tabpanel', id: 'top20-panel'});
    host.appendChild(tabs); host.appendChild(panel);
    var current = null, buttons = {};

    function render() {
      var c = current, form = el('form', {'class': 'top20-form', novalidate: 'novalidate'});
      form.addEventListener('submit', function (e) { e.preventDefault(); });
      c.fields.forEach(function (f) {
        var id = 'top20-' + c.id + '-' + f.k, input;
        if (f.type === 'select') {
          input = el('select', {id: id, name: f.k}, f.options.map(function (o) { var op = el('option', {value: o[0], text: o[1]}); if (String(o[0]) === String(f.v)) op.selected = true; return op; }));
        } else if (f.type === 'date') {
          input = el('input', {id: id, name: f.k, type: 'date', value: f.today ? todayISO() : f.v});
        } else {
          input = el('input', {id: id, name: f.k, type: 'number', inputmode: 'decimal', min: '0', step: f.step || 'any', value: f.v});
        }
        form.appendChild(el('label', {'for': id}, [el('span', {text: f.label}), input]));
      });
      var out = el('div', {'class': 'top20-result', 'aria-live': 'polite'});
      var foot = el('p', {'class': 'top20-foot'});
      var link = el('a', {href: c.url, text: 'Open the full ' + c.name + ' calculator →'});
      function compute() {
        var v = {};
        c.fields.forEach(function (f) {
          var raw = form.elements.namedItem(f.k).value;
          v[f.k] = (f.type === 'select' ? (isNaN(Number(raw)) ? raw : Number(raw)) : f.type === 'date' ? raw : (raw === '' ? NaN : Number(raw)));
        });
        var r;
        try { r = c.calc(v); } catch (err) { r = bad('Please check the values entered.'); }
        out.textContent = '';
        if (r.error) { out.appendChild(el('p', {'class': 'top20-error', text: r.error})); return; }
        r.rows.forEach(function (row) {
          out.appendChild(el('div', {'class': 'top20-row' + (row[2] ? ' top20-main' : '')}, [el('span', {text: row[0]}), el('strong', {text: row[1]})]));
        });
      }
      form.addEventListener('input', compute); form.addEventListener('change', compute);
      panel.textContent = '';
      panel.setAttribute('aria-labelledby', 'top20-tab-' + c.id);
      panel.appendChild(el('h3', {text: c.name + ' Calculator'}));
      panel.appendChild(form); panel.appendChild(out);
      if (c.note) panel.appendChild(el('p', {'class': 'top20-note', text: c.note}));
      foot.appendChild(link); panel.appendChild(foot);
      compute();
    }
    function select(id, focus) {
      current = CALCS.filter(function (c) { return c.id === id; })[0] || CALCS[0];
      Object.keys(buttons).forEach(function (k) { var on = k === current.id; buttons[k].setAttribute('aria-selected', on ? 'true' : 'false'); buttons[k].tabIndex = on ? 0 : -1; });
      render();
      if (focus) buttons[current.id].focus();
    }
    CALCS.forEach(function (c) {
      var b = el('button', {type: 'button', role: 'tab', id: 'top20-tab-' + c.id, 'aria-controls': 'top20-panel', 'aria-selected': 'false', text: c.name});
      b.addEventListener('click', function () { select(c.id); });
      b.addEventListener('keydown', function (e) {
        var i = CALCS.indexOf(current), j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
        if (j === null) return; e.preventDefault(); select(CALCS[(j + CALCS.length) % CALCS.length].id, true);
      });
      buttons[c.id] = b; tabs.appendChild(b);
    });
    select(CALCS[0].id);
  }

  return {CALCS: CALCS, mount: mount, emi: emi, sipFV: sipFV, rdMaturity: rdMaturity, ppfMaturity: ppfMaturity, newRegimeTax: newRegimeTax, hraExemption: hraExemption, ageParts: ageParts, swp: swp, eligibility: eligibility};
});
