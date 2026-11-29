(() => {
  'use strict';
  if (window.__fcBankRatesWidget) return;
  window.__fcBankRatesWidget = true;
  const path = location.pathname.toLowerCase();
  const isSip = /sip|mutual-fund|lumpsum/.test(path);
  const isDeposit = /fd-|fixed-deposit|rd-|recurring-deposit|simple-interest|compound-interest|savings-interest|deposit/.test(path);
  const isLoan = /loan|emi|mortgage|home-loan|car-loan|personal-loan|education-loan/.test(path);
  if (!isSip && !isDeposit && !isLoan) return;
  const main = document.querySelector('main');
  if (!main || document.querySelector('[data-fc-bank-rates]')) return;

  const style = document.createElement('style');
  style.textContent = `
    .fc-bank-rates{margin:20px auto;padding:18px;background:#fff;border:1px solid #dfe5eb;border-radius:14px;color:#172638;max-width:100%;font:inherit}
    .fc-bank-rates h2{margin:0 0 8px;font-size:1.2rem;color:#24384b}
    .fc-bank-rates p{margin:7px 0;color:#596b7c;font-size:.9rem}
    .fc-bank-rates .fc-rate-meta{font-size:.78rem;color:#64717d}
    .fc-bank-rates .fc-rate-scroll{overflow-x:auto}
    .fc-bank-rates table{width:100%;border-collapse:collapse;font-size:.9rem;margin:12px 0}
    .fc-bank-rates th,.fc-bank-rates td{padding:9px 10px;border:1px solid #e0e5ea;text-align:left;white-space:nowrap}
    .fc-bank-rates th{background:#edf3f7}
    .fc-bank-rates a{color:#795a1c;font-weight:700}
    .fc-bank-rates .fc-rate-note{font-size:.82rem}
    @media(max-width:600px){.fc-bank-rates{padding:14px}.fc-bank-rates table{font-size:.82rem}}
  `;
  document.head.appendChild(style);

  const section = document.createElement('section');
  section.className = 'fc-bank-rates';
  section.setAttribute('data-fc-bank-rates', '1');
  section.setAttribute('aria-live', 'polite');
  const title = isSip ? 'Investment return assumptions' : isLoan ? 'Official lending benchmarks & rate sources' : 'Bank deposit interest rates';
  section.innerHTML = '<h2>' + title + '</h2><p>Loading the latest verified public rate data…</p>';
  const heading = main.querySelector('h1');
  const intro = heading && heading.parentElement;
  if (intro && intro.parentNode) intro.parentNode.insertBefore(section, intro.nextSibling);
  else main.insertBefore(section, main.firstChild);

  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const date = value => {
    if (!value) return 'date not supplied by source';
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? esc(value) : d.toLocaleString(undefined, {dateStyle:'medium', timeStyle:'short'});
  };
  fetch('/data/bank-rates.json', {cache:'no-store'})
    .then(response => { if (!response.ok) throw new Error('Rate data unavailable'); return response.json(); })
    .then(data => {
      const rates = Array.isArray(data.bank_rates) ? data.bank_rates : [];
      const rbi = Array.isArray(data.rbi_benchmarks) ? data.rbi_benchmarks : [];
      const status = Array.isArray(data.sources) ? data.sources : [];
      const active = rates.filter(row => row && row.bank && row.tenure && (isDeposit ? row.product === 'FD' || row.product === 'RD' : false));
      let html = '';
      if (isSip) {
        html += '<p><strong>SIP is not a bank deposit.</strong> The return entered in this calculator is a hypothetical market-linked assumption, not a bank interest rate or guaranteed return. Bank FD/RD rates are not used in the SIP formula.</p>';
        if (rates.length) html += '<p>For a separate fixed-deposit comparison, see the official bank rate sources below.</p>';
      } else if (isLoan) {
        html += '<p>RBI policy benchmarks are not the same as a bank\'s customer loan APR. Actual loan offers depend on credit profile, product, fees and lender terms.</p>';
      }
      if (isDeposit && active.length) {
        html += '<div class="fc-rate-scroll"><table><thead><tr><th>Bank</th><th>Product</th><th>Tenure</th><th>General</th><th>Senior citizen</th><th>Official source</th></tr></thead><tbody>';
        active.forEach(row => {
          const source = status.find(item => item.url === row.source);
          const stale = source && source.status !== 'updated';
          html += '<tr><td>' + esc(row.bank) + (stale ? ' (last available)' : '') + '</td><td>' + esc(row.product) + '</td><td>' + esc(row.tenure) + '</td><td>' + esc(row.general_rate) + '%</td><td>' + (row.senior_rate == null ? '—' : esc(row.senior_rate) + '%') + '</td><td><a href="' + esc(row.source) + '" target="_blank" rel="noopener noreferrer">View bank</a></td></tr>';
        });
        html += '</tbody></table></div>';
      } else if (isDeposit) {
        html += '<p>Verified bank deposit rows are not available yet. Use the official source links below; no estimated or invented rate is shown.</p>';
      }
      if (rbi.length) {
        html += '<p><strong>RBI reference rates</strong></p><div class="fc-rate-scroll"><table><thead><tr><th>Benchmark</th><th>Rate</th></tr></thead><tbody>';
        rbi.forEach(row => { html += '<tr><td>' + esc(row.label) + '</td><td>' + esc(row.rate) + '%</td></tr>'; });
        html += '</tbody></table></div>';
      }
      html += '<p class="fc-rate-meta">Data checked: ' + date(data.checked_at) + '. Rates may change without notice. Verify the exact amount, tenure, payout option, eligibility and booking-date rate directly with the bank.</p>';
      html += '<p class="fc-rate-note">Sources: ' + status.map(item => '<a href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">' + esc(item.bank) + '</a> (' + esc(item.status) + ')').join(' · ') + '</p>';
      html += '<p class="fc-rate-note">' + esc(data.disclaimer || '') + '</p>';
      section.innerHTML = '<h2>' + title + '</h2>' + html;
    })
    .catch(() => {
      section.innerHTML = '<h2>' + title + '</h2><p>Live rate data is temporarily unavailable. No rate is being estimated. Please check the linked bank or RBI source directly.</p><p><a href="https://www.rbi.org.in/" target="_blank" rel="noopener noreferrer">Reserve Bank of India</a> · <a href="https://sbi.bank.in/web/interest-rates/deposit-rates/retail-domestic-term-deposits" target="_blank" rel="noopener noreferrer">SBI deposit rates</a> · <a href="https://www.icici.bank.in/personal-banking/deposits/fixed-deposit/fd-interest-rates" target="_blank" rel="noopener noreferrer">ICICI FD rates</a></p>';
    });
})();
