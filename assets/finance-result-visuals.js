(() => {
  'use strict';

  const FINANCE_PATH = /(?:loan|emi|mortgage|sip|mutual|lump|fd-|fixed-deposit|rd-|recurring-deposit|ppf|epf|pf-|interest|investment|deposit|savings|cagr|tax|gst|salary|paycheck|finance|bond|retirement|inflation|credit-card|debt|dividend|stock|profit|commission|cash-flow|rent|property)/i;
  const LOAN_PATH = /(?:loan|emi|mortgage|credit-card|debt)/i;
  const INVESTMENT_PATH = /(?:sip|mutual|lump|fd-|fixed-deposit|rd-|recurring-deposit|ppf|epf|pf-|interest|investment|deposit|savings|cagr|bond|retirement|inflation)/i;
  const TAX_PATH = /(?:tax|gst|salary|paycheck)/i;
  const num = value => {
    if (value === null || value === undefined || String(value).trim() === '') return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  };
  const money = value => window.FCLocale?.formatCurrency
    ? window.FCLocale.formatCurrency(value, window.FCLocale.getCurrency(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '₹' + Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const clampYears = value => Math.max(1, Math.min(50, Math.round(Number(value) || 1)));

  function fieldValue(form, names) {
    for (const name of names) {
      const field = form?.elements?.namedItem(name) || document.getElementById(name);
      const value = num(field?.value);
      if (value !== null) return value;
    }
    return null;
  }

  function getInputs() {
    const form = document.querySelector('#live-page-calculator form, main form');
    const path = location.pathname + ' ' + (document.querySelector('h1')?.textContent || '') + ' ' + document.title;
    const principal = fieldValue(form, ['principal', 'amount', 'initial', 'investment', 'deposit', 'balance', 'income', 'grossSalary', 'salary', 'price']);
    const down = fieldValue(form, ['down', 'downPayment']);
    const monthly = fieldValue(form, ['monthly', 'sipMonthly', 'rdMonthly', 'contribution', 'payment']);
    const rate = fieldValue(form, ['rate', 'annualRate', 'sipRate', 'fdRate', 'rdRate', 'returnRate', 'interestRate', 'apr']);
    const years = fieldValue(form, ['years', 'tenure', 'period', 'duration']);
    const months = fieldValue(form, ['months']);
    return { form, path, principal: principal === null ? 0 : Math.max(0, principal - (down || 0)), monthly: monthly || 0, rate: rate || 0, years: years || (months ? months / 12 : 1) };
  }

  function model(inputs) {
    const { path, principal, monthly, rate } = inputs;
    if (principal === null || principal < 0) return null;
    const years = clampYears(inputs.years);
    const loan = LOAN_PATH.test(path) && !/eligibility/i.test(path);
    const tax = TAX_PATH.test(path) && !LOAN_PATH.test(path) && !INVESTMENT_PATH.test(path);
    const investment = INVESTMENT_PATH.test(path) && !LOAN_PATH.test(path);
    let base = principal;
    let total = principal;
    let interest = 0;
    let annual = [];

    if (loan) {
      const months = Math.max(1, Math.min(600, Math.round(years * 12)));
      const r = rate / 1200;
      const emi = r === 0 ? principal / months : principal * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1);
      let balance = principal;
      for (let year = 1; year <= Math.ceil(months / 12); year++) {
        let principalPaid = 0, interestPaid = 0, paid = 0;
        for (let month = 0; month < 12 && (year - 1) * 12 + month < months; month++) {
          const opening = balance;
          const monthInterest = opening * r;
          const payment = Math.min(emi, opening + monthInterest);
          const monthPrincipal = Math.min(opening, Math.max(0, payment - monthInterest));
          balance = Math.max(0, opening - monthPrincipal);
          principalPaid += monthPrincipal; interestPaid += monthInterest; paid += payment;
        }
        annual.push({ year: String(year), base: principalPaid, interest: interestPaid, total: paid, balance });
      }
      total = emi * months;
      interest = Math.max(0, total - principal);
    } else if (investment) {
      const n = Math.max(1, Math.round(years * 12));
      const monthlyRate = rate / 1200;
      const recurring = monthly > 0;
      base = principal + (recurring ? monthly * n : 0);
      for (let year = 1; year <= years; year++) {
        const periods = year * 12;
        const lump = principal * Math.pow(1 + monthlyRate, periods);
        const contributions = recurring
          ? (monthlyRate === 0 ? monthly * periods : monthly * (Math.pow(1 + monthlyRate, periods) - 1) / monthlyRate)
          : 0;
        const value = lump + contributions;
        const invested = principal + (recurring ? monthly * periods : 0);
        annual.push({ year: String(year), base: invested, interest: value - invested, total: value });
      }
      total = annual.at(-1)?.total || principal;
      interest = total - base;
    } else if (tax) {
      const deduction = fieldValue(inputs.form, ['standardDeduction', 'deduction']) || 0;
      const taxable = Math.max(0, principal - deduction);
      const output = findResultNumber(/(?:estimated|indicative|total|balance).*tax|tax.*(?:including|total|balance)/i);
      base = taxable; interest = Math.max(0, output || 0); total = base + interest;
      annual = [{ year: 'Current', base, interest, total }];
    } else {
      const output = findResultNumber(/(?:final|future|maturity|total|estimated|revised|closing|invoice)/i);
      base = principal; total = output !== null ? Math.max(0, output) : principal; interest = Math.max(0, total - base);
      annual = [{ year: 'Current', base, interest, total }];
    }
    if (!Number.isFinite(total) || !Number.isFinite(interest)) return null;
    if (!annual.length) annual = [{ year: 'Current', base, interest, total }];
    return { base: Math.max(0, base), interest: Math.max(0, interest), total: Math.max(0, total), annual, loan, tax };
  }

  function findResultNumber(labelPattern) {
    const root = document.querySelector('#live-page-calculator, #sipResult, #financeResult, .results');
    if (!root) return null;
    for (const row of root.querySelectorAll('tr')) {
      const label = row.querySelector('th')?.textContent || row.textContent || '';
      const value = row.querySelector('td')?.textContent || '';
      if (labelPattern.test(label)) {
        const match = value.replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
        if (match) return Number(match[0]);
      }
    }
    return null;
  }

  function el(tag, text, attrs = {}) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    return node;
  }

  function pieChart(base, interest, title) {
    const section = el('section'); section.className = 'fc-finance-pie'; section.setAttribute('aria-labelledby', 'fc-finance-pie-title');
    section.style.cssText = 'margin-top:18px;padding:14px;background:#fff;border:1px solid #d9e2ea;border-radius:10px';
    section.appendChild(el('h3', title, { id: 'fc-finance-pie-title' }));
    const total = Math.max(base + interest, 1), basePct = Math.max(0, Math.min(100, base / total * 100)), interestPct = Math.max(0, 100 - basePct);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 42 42'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', `${money(base)} principal or contributions and ${money(interest)} interest or gain`); svg.style.cssText = 'width:150px;height:150px;display:block;margin:4px auto';
    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); bg.setAttribute('cx','21'); bg.setAttribute('cy','21'); bg.setAttribute('r','15.9155'); bg.setAttribute('fill','none'); bg.setAttribute('stroke','#e8eef3'); bg.setAttribute('stroke-width','7'); svg.appendChild(bg);
    const arc = (colour, length, offset) => { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx','21'); c.setAttribute('cy','21'); c.setAttribute('r','15.9155'); c.setAttribute('fill','none'); c.setAttribute('stroke',colour); c.setAttribute('stroke-width','7'); c.setAttribute('stroke-dasharray',`${length} ${100-length}`); c.setAttribute('stroke-dashoffset',String(offset)); c.setAttribute('transform','rotate(-90 21 21)'); return c; };
    svg.appendChild(arc('#315c7d', basePct, 0)); if (interestPct > 0) svg.appendChild(arc('#d39a45', interestPct, -basePct));
    section.appendChild(svg);
    const legend = el('ul'); legend.style.cssText = 'list-style:none;padding:0;margin:0;display:grid;gap:6px';
    [[`Principal / contributions (${basePct.toFixed(1)}%)`, '#315c7d', base], [`Interest / gain (${interestPct.toFixed(1)}%)`, '#d39a45', interest]].forEach(([label, colour, value]) => { const li = el('li'); li.style.cssText = 'display:flex;justify-content:space-between;gap:12px'; const swatch = el('span', '●', { 'aria-hidden':'true' }); swatch.style.color = colour; li.append(swatch, el('span', label), el('strong', money(value))); legend.appendChild(li); });
    section.appendChild(legend); section.appendChild(el('p', 'Illustrative breakdown based on the values and assumptions entered; it does not change the calculator result.'));
    return section;
  }

  function downloadCsv(rows) {
    const escape = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const lines = [['Year', 'Principal / contributions', 'Interest / gain', 'Estimated total', 'Balance'], ...rows.map(row => [row.year, row.base, row.interest, row.total, row.balance === undefined ? '' : row.balance])];
    const blob = new Blob([lines.map(row => row.map(escape).join(',')).join('\n') + '\n'], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'friendly-calculator-yearly-summary.csv';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function annualTable(rows, loan) {
    const section = el('section'); section.className = 'fc-finance-annual'; section.style.cssText = 'margin-top:18px;padding:14px;background:#fff;border:1px solid #d9e2ea;border-radius:10px';
    section.appendChild(el('h3', 'Year-by-year summary'));
    section.appendChild(el('p', loan ? 'Annual totals are aggregated from the constant-rate monthly amortization model.' : 'Annual values are formula-based illustrations using the entered assumptions; actual rates, fees, taxes and market returns may differ.'));
    const wrap = el('div'); wrap.style.cssText = 'overflow:auto;max-height:420px;border:1px solid #e1e7ed;border-radius:8px';
    const table = el('table'); table.className = 'fc-result-table'; table.style.cssText = 'width:100%;min-width:560px;border-collapse:collapse';
    const caption = el('caption', 'Year-by-year finance summary'); table.appendChild(caption);
    const head = el('thead'), tr = el('tr'); ['Year','Principal / contributions','Interest / gain','Estimated total','Balance'].forEach(label => { const th = el('th', label, { scope:'col' }); th.style.cssText = 'position:sticky;top:0;background:#edf3f7;z-index:1;padding:9px;text-align:right'; tr.appendChild(th); }); head.appendChild(tr); table.appendChild(head);
    const body = el('tbody'); rows.forEach(row => { const r = el('tr'); [row.year, money(row.base), money(row.interest), money(row.total), row.balance === undefined ? '—' : money(row.balance)].forEach((value, i) => { const cell = el(i === 0 ? 'th' : 'td', value, i === 0 ? { scope:'row' } : {}); cell.style.cssText = 'padding:8px;border-bottom:1px solid #e7edf2;text-align:right;white-space:nowrap'; r.appendChild(cell); }); body.appendChild(r); }); table.appendChild(body); wrap.appendChild(table); section.appendChild(wrap);
    const actions = el('div'); actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;margin-top:12px';
    const csv = el('button', 'Download CSV', { type: 'button', 'aria-label': 'Download year-by-year summary as CSV' }); csv.className = 'fc-button'; csv.style.cssText = 'min-height:44px;padding:10px 14px;cursor:pointer'; csv.addEventListener('click', () => downloadCsv(rows)); actions.appendChild(csv);
    section.appendChild(actions);
    section.appendChild(el('p', 'CSV contains only the values calculated in this browser. It does not include account, payment-card or other sensitive information.', { class: 'fc-phase1-note' }));
    return section;
  }

  function target() { return document.querySelector('#live-page-calculator, #sipResult, #financeResult, #subtool-result, .results'); }
  let lastSignature = '';
  function render() {
    if (!FINANCE_PATH.test(location.pathname + ' ' + (document.title || ''))) return;
    const root = target(); if (!root) return;
    const inputs = getInputs(); const result = model(inputs); if (!result) return;
    const signature = [inputs.principal, inputs.monthly, inputs.rate, inputs.years, result.base, result.interest, result.total].join('|');
    const old = root.querySelector('.fc-finance-visuals');
    if (old && signature === lastSignature) return;
    if (old) old.remove();
    lastSignature = signature;
    const box = el('div'); box.className = 'fc-finance-visuals'; box.appendChild(pieChart(result.base, result.interest, result.loan ? 'Principal versus interest' : result.tax ? 'Tax base versus estimated tax' : 'Principal / contributions versus interest / gain')); box.appendChild(annualTable(result.annual, result.loan)); root.appendChild(box);
  }

  function init() {
    if (!FINANCE_PATH.test(location.pathname + ' ' + (document.title || ''))) return;
    let timer = 0; const schedule = () => { window.clearTimeout(timer); timer = window.setTimeout(render, 80); };
    const observer = new MutationObserver(schedule); observer.observe(document.body, { childList: true, subtree: true });
    ['input', 'change', 'click'].forEach(type => document.addEventListener(type, schedule, { passive: true }));
    window.addEventListener('fc:localechange', schedule); window.addEventListener('fc:locale-ready', schedule); schedule();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
})();
