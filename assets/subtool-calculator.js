(() => {
  'use strict';
  const config = window.FriendlySubToolConfig;
  if (!config) return;
  const form = document.querySelector('#subtool-form');
  const result = document.querySelector('#subtool-result');
  if (!form || !result) return;
  const money = n => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n);
  const num = name => Number(form.elements[name]?.value || 0);
  const output = rows => {
    result.replaceChildren();
    const table = document.createElement('table'); table.className = 'result-table';
    const caption = document.createElement('caption'); caption.textContent = 'Illustrative result'; table.appendChild(caption);
    const body = document.createElement('tbody');
    rows.forEach(([label, value]) => { const tr = document.createElement('tr'); const th = document.createElement('th'); th.scope = 'row'; th.textContent = label; const td = document.createElement('td'); td.textContent = typeof value === 'number' ? money(value) : value; tr.append(th, td); body.appendChild(tr); });
    table.appendChild(body); result.appendChild(table); result.hidden = false;
  };
  const emi = (principal, rate, months) => { const r = rate / 1200; return r === 0 ? principal / months : principal * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1); };
  const calculate = () => {
    const type = config.type;
    if (type === 'loan') {
      const principal = num('principal'), rate = num('rate'), years = num('years'), months = Math.round(years * 12), payment = emi(principal, rate, months), total = payment * months;
      if (!(principal > 0 && rate >= 0 && years > 0 && months <= 600)) return output([['Status', 'Enter a positive amount, valid rate and a tenure up to 50 years.']]);
      return output([['Loan amount', principal], ['Monthly EMI', payment], ['Total repayment', total], ['Total interest', total - principal]]);
    }
    if (type === 'prepayment') {
      const principal = num('principal'), rate = num('rate'), years = num('years'), prepayment = Math.min(principal, Math.max(0, num('prepayment'))), months = Math.round(years * 12), payment = emi(principal, rate, months), revised = emi(principal - prepayment, rate, months), oldInterest = payment * months - principal, revisedInterest = revised * months - (principal - prepayment);
      if (!(principal > 0 && rate >= 0 && years > 0 && months <= 600)) return output([['Status', 'Enter a positive amount, valid rate and a tenure up to 50 years.']]);
      return output([['Outstanding loan', principal], ['One-time prepayment', prepayment], ['Current EMI estimate', payment], ['Revised EMI estimate', revised], ['Estimated interest saved', Math.max(0, oldInterest - revisedInterest)]]);
    }
    if (type === 'sip') {
      const monthly = num('monthly'), rate = num('rate'), years = num('years'), n = Math.round(years * 12), r = rate / 1200, value = r === 0 ? monthly * n : monthly * (Math.pow(1 + r, n) - 1) / r, invested = monthly * n;
      if (!(monthly > 0 && rate >= 0 && years > 0 && years <= 50)) return output([['Status', 'Enter a positive monthly amount and a valid period.']]);
      return output([['Monthly investment', monthly], ['Total contributions', invested], ['Illustrative future value', value], ['Illustrative gain', value - invested]]);
    }
    if (type === 'fd') {
      const principal = num('principal'), rate = num('rate'), years = num('years'), value = principal * Math.pow(1 + rate / 400, years * 4);
      if (!(principal > 0 && rate >= 0 && years > 0 && years <= 50)) return output([['Status', 'Enter a positive deposit, valid rate and period.']]);
      return output([['Deposit amount', principal], ['Estimated maturity value', value], ['Estimated interest', value - principal]]);
    }
    if (type === 'pay') {
      const basic = num('basic'), fitment = num('fitment'), da = num('da'), hra = num('hra');
      if (!(basic > 0 && fitment > 0 && da >= 0 && hra >= 0)) return output([['Status', 'Enter valid basic pay and allowance assumptions.']]);
      const revisedBasic = basic * fitment, dearness = revisedBasic * da / 100, hraValue = revisedBasic * hra / 100, gross = revisedBasic + dearness + hraValue;
      return output([['Current basic pay', basic], ['Illustrative revised basic pay', revisedBasic], ['Dearness allowance', dearness], ['HRA estimate', hraValue], ['Illustrative gross monthly pay', gross], ['Illustrative annual gross pay', gross * 12]]);
    }
    if (type === 'salary') {
      const salary = num('salary'), hike = num('hike'), revised = salary * (1 + hike / 100);
      if (!(salary > 0 && hike >= 0 && hike <= 200)) return output([['Status', 'Enter valid salary and a hike from 0% to 200%.']]);
      return output([['Current annual salary', salary], ['Annual increase', revised - salary], ['Revised annual salary', revised], ['Revised monthly gross', revised / 12]]);
    }
    if (type === 'gst') {
      const amount = num('amount'), rate = num('rate'), tax = amount * rate / 100;
      if (!(amount >= 0 && rate >= 0 && rate <= 100)) return output([['Status', 'Enter valid amount and GST rate.']]);
      return output([['Taxable amount', amount], ['GST amount', tax], ['Invoice total', amount + tax]]);
    }
  };
  form.addEventListener('submit', event => { event.preventDefault(); calculate(); });
  calculate();
})();
