(() => {
  'use strict';
  if (window.__fcBankRatesWidget) return;
  window.__fcBankRatesWidget = true;
  const path = location.pathname.toLowerCase();
  // Match whole slug segments. A naive /rd-/ test also matches "bird-seed",
  // "benford-s-law" and "lord-date", which would place a deposit table on
  // pages that have nothing to do with bank rates.
  const segments = path.split(/[^a-z]+/).filter(Boolean);
  const hasSegment = (...words) => words.some(word => segments.includes(word));
  const isSip = hasSegment('sip', 'lumpsum') || path.includes('mutual-fund');
  const isSavings = hasSegment('savings');
  const isSimpleInterest = path.includes('simple-interest');
  const isDeposit = hasSegment('fd', 'rd', 'deposit') || path.includes('fixed-deposit') ||
    path.includes('recurring-deposit') || path.includes('compound-interest') ||
    isSavings || isSimpleInterest;
  const isLoan = hasSegment('loan', 'emi', 'mortgage');
  const isFdPath = hasSegment('fd') || path.includes('fixed-deposit');
  const isRdPath = hasSegment('rd') || path.includes('recurring-deposit');
  const showBankRates = isDeposit || isSip;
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
  const title = isSimpleInterest ? 'Savings account rates (reference)' : isSavings ? 'Savings account interest rates' : isSip ? 'Investment return assumptions' : isLoan ? 'Official lending benchmarks & rate sources' : 'Bank deposit interest rates';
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
  // A date is only shown when it parses and is not in the future. The window is
  // deliberately wider than the refresh cadence: savings rates can legitimately
  // stay unchanged for years, and hiding a correctly published rate is worse
  // than showing it with its own effective date.
  const effectiveDateIsCredible = (value, checkedAt) => {
    if (!value || !checkedAt) return false;
    const raw = String(value).trim();
    let effective;
    const numeric = raw.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
    if (numeric) effective = Date.UTC(Number(numeric[3]), Number(numeric[2]) - 1, Number(numeric[1]));
    else {
      const normalized = raw.replace(/(\d+)(st|nd|rd|th)/gi, '$1').replace(/[’']/g, ' ').replace(/,/g, ' ');
      effective = Date.parse(normalized);
    }
    const checked = Date.parse(checkedAt);
    if (!Number.isFinite(effective) || !Number.isFinite(checked)) return false;
    const maxAge = 3 * 365 * 24 * 60 * 60 * 1000;
    return effective <= checked + 24 * 60 * 60 * 1000 && effective >= checked - maxAge;
  };
  fetch('/data/bank-rates.json', {cache:'no-store'})
    .then(response => { if (!response.ok) throw new Error('Rate data unavailable'); return response.json(); })
    .then(data => {
      const rates = Array.isArray(data.bank_rates) ? data.bank_rates : [];
      const rbi = Array.isArray(data.rbi_benchmarks) ? data.rbi_benchmarks : [];
      const status = Array.isArray(data.sources) ? data.sources : [];
      // Every displayed figure must come from an official page that refreshed
      // successfully in the last automated run. Unrefreshed sources stay hidden.
      const active = rates.filter(row => row && row.bank && row.tenure && showBankRates &&
        status.some(item => item.url === row.source && item.status === 'updated') &&
        (isSavings || isSimpleInterest ? row.product === 'Savings' : isFdPath ? row.product === 'FD' : isRdPath ? row.product === 'RD' : isSip ? row.product === 'FD' : row.product === 'FD' || row.product === 'RD'));
      const visibleStatuses = status.filter(item => isLoan
        ? item.product === 'benchmark'
        : showBankRates
          ? (isSavings || isSimpleInterest ? item.product === 'Savings' : isFdPath ? item.product === 'FD' : isRdPath ? item.product === 'RD' : isSip ? item.product === 'FD' : item.product === 'FD' || item.product === 'RD')
          : false);
      const fallbackSources = [
        {bank:'SBI', product:'FD', url:'https://sbi.bank.in/web/interest-rates/deposit-rates/retail-domestic-term-deposits'},
        {bank:'ICICI Bank', product:'FD', url:'https://www.icici.bank.in/personal-banking/deposits/fixed-deposit/fd-interest-rates'},
        {bank:'Axis Bank', product:'RD', url:'https://www.axis.bank.in/deposits/recurring-deposits/interest-rates'},
        {bank:'HDFC Bank', product:'FD', url:'https://www.hdfc.bank.in/fixed-deposit/fd-interest-rate'},
        {bank:'PNB', product:'FD', url:'https://pnb.bank.in/Interest-Rates-Deposit.html'},
        {bank:'SBI', product:'Savings', url:'https://sbi.bank.in/web/interest-rates/savings-bank-deposits'},
        {bank:'ICICI Bank', product:'Savings', url:'https://www.icici.bank.in/personal-banking/accounts/savings-account/interest-rates'},
        {bank:'HDFC Bank', product:'Savings', url:'https://www.hdfc.bank.in/savings-account/savings-interest-rate'},
        {bank:'Axis Bank', product:'Savings', url:'https://www.axis.bank.in/accounts/savings-account/savings-account-interest-rate'},
        {bank:'RBI', product:'benchmark', url:'https://www.rbi.org.in/?id=12656'}
      ];
      let html = '';
      if (isSimpleInterest) {
        html += '<p>These are published savings-account rates for reference only. This calculator continues to apply the simple-interest formula to the rate and time entered by the visitor. A bank may calculate savings interest on daily balances and credit it periodically, so the bank product terms are not identical to this calculator model.</p>';
      }
      if (isSip) {
        html += '<p><strong>SIP is not a bank deposit.</strong> The return entered in this calculator is a hypothetical market-linked assumption, not a bank interest rate or guaranteed return. Bank FD/RD rates are not used in the SIP formula.</p>';
        html += '<p>Compare published FD rates as a separate deposit alternative when available. These rates are not applied to the SIP projection.</p>';
      } else if (isLoan) {
        html += '<p>RBI policy benchmarks are not the same as a bank\'s customer loan APR. Actual loan offers depend on credit profile, product, fees and lender terms.</p>';
      }
      if (showBankRates && active.length) {
        html += '<div class="fc-rate-scroll"><table><thead><tr><th>Bank</th><th>Product</th><th>Tenure</th><th>General</th><th>Senior citizen</th><th>Effective from</th><th>Official source</th></tr></thead><tbody>';
        active.forEach(row => {
          html += '<tr><td>' + esc(row.bank) + '</td><td>' + esc(row.product) + '</td><td>' + esc(row.tenure) + '</td><td>' + esc(row.general_rate) + '%</td><td>' + (row.senior_rate == null ? '—' : esc(row.senior_rate) + '%') + '</td><td>' + esc(effectiveDateIsCredible(row.effective_date, data.checked_at) ? row.effective_date : 'Not stated by source') + '</td><td><a href="' + esc(row.source) + '" target="_blank" rel="noopener noreferrer">View bank</a></td></tr>';
        });
        html += '</tbody></table></div>';
      } else if (showBankRates) {
        html += '<p>No recently verified bank deposit rows are available for this view. Unverified rates are withheld; check the official source links below for current terms.</p>';
      }
      if (isLoan && rbi.length) {
        const visibleRbi = rbi.filter(row => /Policy Repo Rate|Bank Rate|Base Rate|MCLR|Standing Deposit Facility Rate/i.test(row.label));
        if (visibleRbi.length) {
        html += '<p><strong>' + (isLoan ? 'RBI lending / policy benchmarks' : 'RBI reference rates') + '</strong></p><div class="fc-rate-scroll"><table><thead><tr><th>Benchmark</th><th>Rate</th><th>Effective / as at</th></tr></thead><tbody>';
        visibleRbi.forEach(row => { html += '<tr><td>' + esc(row.label) + '</td><td>' + esc(row.rate) + '</td><td>' + esc(effectiveDateIsCredible(row.effective_date, data.checked_at) ? row.effective_date : 'Not stated by source') + '</td></tr>'; });
        html += '</tbody></table></div>';
        }
      }
      if (isLoan) {
        const loanProduct = /education/.test(path) ? 'Education Loan'
          : /car|vehicle/.test(path) ? 'Car Loan'
          : /personal/.test(path) ? 'Personal Loan'
          : 'Home Loan';
        const loanSources = (Array.isArray(data.loan_rate_sources) ? data.loan_rate_sources : [])
          .filter(item => item.product === loanProduct);
        if (loanSources.length) {
          html += '<p><strong>Official bank ' + esc(loanProduct.toLowerCase()) + ' rate pages</strong></p><p>' +
            loanSources.map(item => '<a href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">' + esc(item.bank) + '</a>').join(' · ') +
            '</p><p class="fc-rate-note">Customer rates depend on credit score, income, loan type, amount and fees. Check the lender page for the offer applicable to you; RBI benchmarks are not individual loan quotes.</p>';
        }
      }
      if (showBankRates && active.length) {
        html += '<p class="fc-rate-note">Each figure is copied from the bank\'s own published rate card. Where the column says "Not stated by source", the bank published the rate without a machine-readable effective date, so confirm it on the bank page before acting on it.</p>';
      }
      html += '<p class="fc-rate-meta">Data checked: ' + (data.checked_at ? date(data.checked_at) : 'No automated rate refresh has completed yet') + '. Rates may change without notice. Verify the exact amount, tenure, payout option, eligibility and booking-date rate directly with the bank.</p>';
      if (visibleStatuses.length) {
        html += '<p class="fc-rate-note">Official source pages: ' + visibleStatuses.map(item => '<a href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">' + esc(item.bank) + '</a>').join(' · ') + '</p>';
      } else if (!status.length) {
        const fallback = isLoan ? fallbackSources.filter(item => /RBI/.test(item.bank))
          : (isSavings || isSimpleInterest) ? fallbackSources.filter(item => item.product === 'Savings')
          : fallbackSources.filter(item => item.bank !== 'RBI');
        html += '<p class="fc-rate-note">Official sources: ' + fallback.map(item => '<a href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">' + esc(item.bank) + '</a>').join(' · ') + '</p>';
      }
      html += '<p class="fc-rate-note"><a href="/calculators/bank-interest-rates-directory.html">Official rate pages for more Indian banks &rarr;</a></p>';
      html += '<p class="fc-rate-note">' + esc(data.disclaimer || '') + '</p>';
      section.innerHTML = '<h2>' + title + '</h2>' + html;
    })
    .catch(() => {
      section.innerHTML = '<h2>' + title + '</h2><p>Live rate data is temporarily unavailable. No rate is being estimated. Please check the linked bank or RBI source directly.</p><p><a href="https://www.rbi.org.in/?id=12656" target="_blank" rel="noopener noreferrer">Reserve Bank of India</a> · <a href="https://sbi.bank.in/web/interest-rates/deposit-rates/retail-domestic-term-deposits" target="_blank" rel="noopener noreferrer">SBI deposit rates</a> · <a href="https://www.icici.bank.in/personal-banking/deposits/fixed-deposit/fd-interest-rates" target="_blank" rel="noopener noreferrer">ICICI FD rates</a></p>';
    });
})();
