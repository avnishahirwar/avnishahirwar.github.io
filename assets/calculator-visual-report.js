(() => {
  'use strict';
  if (window.__fcVisualReportLoaded) return;
  window.__fcVisualReportLoaded = true;

  const money = value => {
    try { return new Intl.NumberFormat(document.documentElement.lang || 'en-IN', { maximumFractionDigits: 2 }).format(value); }
    catch (_) { return Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 }); }
  };
  const parseNumber = text => {
    const clean = String(text || '').replace(/,/g, '').replace(/₹|Rs\.?|INR|%/gi, '').trim();
    const match = clean.match(/[-+]?\d+(?:\.\d+)?(?:e[-+]?\d+)?/i);
    return match ? Number(match[0]) : NaN;
  };
  const getRows = output => {
    const rows = [];
    output.querySelectorAll('table tbody tr').forEach(row => {
      const cells = [...row.children];
      if (cells.length < 2) return;
      const label = (cells[0].textContent || '').trim();
      const value = parseNumber(cells[cells.length - 1].textContent);
      if (label && Number.isFinite(value)) rows.push({ label, value });
    });
    output.querySelectorAll('dl dt').forEach(dt => {
      const dd = dt.nextElementSibling;
      const value = parseNumber(dd && dd.textContent);
      if (dd && Number.isFinite(value)) rows.push({ label: dt.textContent.trim(), value });
    });
    if (!rows.length) output.querySelectorAll('.result').forEach(node => {
      const value = parseNumber(node.textContent);
      const label = (node.querySelector('strong')?.textContent || '').trim();
      if (label && Number.isFinite(value)) rows.push({ label, value });
    });
    return rows.filter((row, index, all) => all.findIndex(other => other.label === row.label) === index);
  };
  const make = (tag, text, cls) => { const node = document.createElement(tag); if (cls) node.className = cls; if (text !== undefined) node.textContent = text; return node; };
  const card = (title, cls) => { const node = make('section', undefined, `fc-visual-card ${cls || ''}`); node.appendChild(make('h3', title)); return node; };

  function addBarChart(parent, rows) {
    if (parent.querySelector('.fc-action-bar-chart')) return;
    const chart = card('Bar chart', 'fc-action-bar-chart');
    chart.appendChild(make('p', 'Relative comparison of numeric result values from this calculation.'));
    const max = Math.max(...rows.map(row => Math.abs(row.value)), 1);
    rows.slice(0, 10).forEach(row => {
      const item = make('div', undefined, 'fc-visual-bar-item');
      const label = make('div', undefined, 'fc-visual-bar-label'); label.append(make('span', row.label), make('strong', money(row.value)));
      const track = make('div', undefined, 'fc-visual-bar-track'); const bar = make('span', undefined, 'fc-visual-bar-fill');
      bar.style.width = `${Math.max(2, Math.min(100, Math.abs(row.value) / max * 100))}%`;
      track.appendChild(bar); item.append(label, track); chart.appendChild(item);
    });
    parent.appendChild(chart);
  }

  function addPieChart(parent, rows) {
    if (parent.querySelector('.fc-action-pie-chart')) return;
    const positive = rows.slice(0, 8).map(row => ({ ...row, value: Math.abs(row.value) })).filter(row => row.value > 0);
    if (positive.length < 2) return;
    const total = positive.reduce((sum, row) => sum + row.value, 0); if (!total) return;
    let cursor = 0; const stops = [];
    positive.forEach((row, index) => { const end = cursor + row.value / total * 360; stops.push(`hsl(${index * 47 % 360} 62% 52%) ${cursor}deg ${end}deg`); cursor = end; });
    const chart = card('Pie chart', 'fc-action-pie-chart');
    chart.appendChild(make('p', 'Relative share of the displayed numeric outputs. For financial decisions, compare like-for-like components only.'));
    const visual = make('div', undefined, 'fc-pie-layout');
    const pie = make('div', undefined, 'fc-pie'); pie.style.background = `conic-gradient(${stops.join(',')})`; pie.setAttribute('role', 'img'); pie.setAttribute('aria-label', 'Pie chart of result values'); visual.appendChild(pie);
    const legend = make('ul', undefined, 'fc-pie-legend');
    positive.forEach((row, index) => { const li = make('li'); const swatch = make('span', undefined, 'fc-pie-swatch'); swatch.style.background = `hsl(${index * 47 % 360} 62% 52%)`; li.append(swatch, make('span', `${row.label}: ${money(row.value)} (${(row.value / total * 100).toFixed(1)}%)`)); legend.appendChild(li); });
    visual.appendChild(legend); chart.appendChild(visual); parent.appendChild(chart);
  }

  function addActionable(parent, rows) {
    if (parent.querySelector('.fc-actionable-output')) return;
    const cardNode = card('Actionable output', 'fc-actionable-output');
    const labels = rows.map(row => row.label.toLowerCase());
    const preferred = rows.find(row => /emi|monthly payment|future value|maturity|estimated tax|profit|saving|total interest|total repayment|closing balance|loan-to-value/.test(row.label.toLowerCase())) || rows[0];
    if (preferred) cardNode.appendChild(make('p', `Key result: ${preferred.label} is ${money(preferred.value)}. Use this figure as the starting point for comparing scenarios.`));
    const list = make('ul');
    if (labels.some(label => /interest|rate|return|yield|profit|gain/.test(label))) list.appendChild(make('li', 'Run a second scenario with a different rate and compare the total cost or gain, not only the headline number.'));
    if (labels.some(label => /emi|payment|repayment|balance|maturity/.test(label))) list.appendChild(make('li', 'Check the year-wise table below to see when interest, contributions and outstanding balance change.'));
    list.appendChild(make('li', 'Verify fees, taxes, rate resets, inflation and provider terms before making a financial decision.'));
    cardNode.appendChild(list); parent.appendChild(cardNode);
  }

  function addYearTable(parent, output, rows) {
    if (parent.querySelector('.fc-year-report')) return;
    const form = document.querySelector('#calc, #live-page-calculator form'); if (!form) return;
    const value = name => Number(form.elements[name]?.value);
    const principal = value('principal') || value('loanAmount') || value('amount');
    const monthly = value('monthly');
    const rate = value('rate') || value('annualRate');
    const years = value('years') || value('termYears');
    if (![principal, rate, years].every(Number.isFinite) || principal <= 0 || rate < 0 || years <= 0 || years > 50) return;
    const isInvestment = Number.isFinite(monthly) && monthly > 0 && !/loan|emi|mortgage|repayment|debt/i.test(document.title);
    const totalYears = Math.min(50, Math.floor(years));
    const section = card('Year-wise report', 'fc-year-report');
    section.appendChild(make('p', isInvestment ? 'Illustrative annual projection using the entered contribution and assumed rate. Returns are not guaranteed.' : 'Illustrative annual amortization summary using the entered rate and regular monthly payments.')); 
    const wrap = make('div', undefined, 'fc-year-table-wrap'); const table = make('table');
    const head = make('thead'); const tr = make('tr'); ['Year', isInvestment ? 'Contributions' : 'Principal paid', isInvestment ? 'Estimated value' : 'Interest paid', isInvestment ? 'Estimated gain' : 'Closing balance'].forEach(label => tr.appendChild(make('th', label))); head.appendChild(tr); table.appendChild(head);
    const body = make('tbody'); let balance = principal, invested = principal, valueNow = principal; const r = rate / 1200; const n = Math.max(1, Math.round(years * 12)); const payment = isInvestment ? 0 : (r === 0 ? principal / n : principal * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1));
    for (let year = 1; year <= totalYears; year++) {
      let principalPaid = 0, interestPaid = 0;
      for (let month = 0; month < 12 && (year - 1) * 12 + month < n; month++) {
        if (isInvestment) { invested += monthly; valueNow = valueNow * (1 + r) + monthly; }
        else { const interest = balance * r; const paid = Math.min(payment, balance + interest); interestPaid += interest; principalPaid += Math.min(balance, Math.max(0, paid - interest)); balance = Math.max(0, balance - Math.min(balance, Math.max(0, paid - interest))); }
      }
      const row = make('tr'); const vals = isInvestment ? [year, money(monthly * 12), money(valueNow), money(valueNow - invested)] : [year, money(principalPaid), money(interestPaid), money(balance)]; vals.forEach((v, i) => row.appendChild(make(i === 0 ? 'th' : 'td', String(v)))); body.appendChild(row);
    }
    table.appendChild(body); wrap.appendChild(table); section.appendChild(wrap); parent.appendChild(section);
  }

  function enhance(output) {
    if (!output || output.dataset.fcVisualEnhanced === '1' || output.textContent.trim().length < 2) return;
    const rows = getRows(output); if (!rows.length) return;
    output.dataset.fcVisualEnhanced = '1';
    addBarChart(output, rows); addPieChart(output, rows); addActionable(output, rows); addYearTable(output, output, rows);
  }
  const watched = new WeakSet();
  function watchOutput(output) {
    if (!output || watched.has(output)) return;
    watched.add(output);
    new MutationObserver(() => enhance(output)).observe(output, { childList: true, subtree: true });
    enhance(output);
  }
  function scanOutputs(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.matches?.('#out, .fc-loan-emi-results, #live-page-calculator [aria-live="polite"]')) watchOutput(root);
    root.querySelectorAll?.('#out, .fc-loan-emi-results, #live-page-calculator [aria-live="polite"]').forEach(watchOutput);
  }
  function install() {
    scanOutputs(document.body);
    new MutationObserver(mutations => mutations.forEach(mutation => mutation.addedNodes.forEach(scanOutputs))).observe(document.body, { childList: true, subtree: true });
  }
  const style = document.createElement('style');
  style.textContent = `.fc-visual-card{margin-top:18px;padding:15px;background:#fff;border:1px solid #d9e2ea;border-radius:12px;color:#172638}.fc-visual-card h3{margin:0 0 8px}.fc-visual-card p{margin:6px 0 12px;color:#596b7c}.fc-visual-bar-label{display:flex;justify-content:space-between;gap:12px;margin:8px 0 4px}.fc-visual-bar-track{height:12px;border-radius:999px;background:#e6edf3;overflow:hidden}.fc-visual-bar-fill{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#1b6ca8,#d8bd82)}.fc-pie-layout{display:flex;align-items:center;gap:22px;flex-wrap:wrap}.fc-pie{width:180px;height:180px;flex:0 0 180px;border-radius:50%;box-shadow:inset 0 0 0 1px #fff8}.fc-pie-legend{margin:0;padding-left:20px}.fc-pie-legend li{margin:5px 0;list-style:none}.fc-pie-swatch{display:inline-block;width:11px;height:11px;margin-right:7px;border-radius:3px}.fc-actionable-output ul{margin:8px 0 0;padding-left:22px}.fc-year-table-wrap{max-height:390px;overflow:auto;border:1px solid #e1e7ed;border-radius:8px}.fc-year-report table{width:100%;min-width:620px;border-collapse:collapse}.fc-year-report th,.fc-year-report td{padding:9px;border-bottom:1px solid #e7edf2;text-align:right;white-space:nowrap}.fc-year-report th:first-child,.fc-year-report td:first-child{text-align:left}.fc-year-report thead th{position:sticky;top:0;background:#edf3f7;z-index:1}@media(max-width:600px){.fc-pie-layout{align-items:flex-start}.fc-pie{width:150px;height:150px;flex-basis:150px}}`;
  document.head.appendChild(style);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true }); else install();
})();
