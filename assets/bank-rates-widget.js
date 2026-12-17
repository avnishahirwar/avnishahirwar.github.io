(() => {
  'use strict';
  if (window.__fcBankRatesWidget) return;
  window.__fcBankRatesWidget = true;
  const path = location.pathname.toLowerCase();
  const locale = (document.documentElement.lang || (path.match(/^\/([a-z]{2,3})\//) || [])[1] || 'en').toLowerCase().split('-')[0];
  const isHindi = locale === 'hi';
  const tx = (english, hindi) => isHindi ? hindi : english;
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
  const title = isSimpleInterest ? tx('Savings account rates (reference)', 'बचत खाते की ब्याज दरें (संदर्भ)') : isSavings ? tx('Savings account interest rates', 'बचत खाते की ब्याज दरें') : isSip ? tx('Investment return assumptions', 'निवेश रिटर्न की मान्यताएँ') : isLoan ? tx('Official lending benchmarks & rate sources', 'आधिकारिक ऋण मानक और ब्याज दर स्रोत') : tx('Bank deposit interest rates', 'बैंक जमा ब्याज दरें');
  section.innerHTML = '<h2>' + title + '</h2><p>' + tx('Loading the latest verified public rate data…', 'नवीनतम सत्यापित सार्वजनिक दरों का डेटा लोड हो रहा है…') + '</p>';
  const heading = main.querySelector('h1');
  const intro = heading && heading.parentElement;
  if (intro && intro.parentNode) intro.parentNode.insertBefore(section, intro.nextSibling);
  else main.insertBefore(section, main.firstChild);

  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const date = value => {
    if (!value) return tx('date not supplied by source', 'स्रोत ने तारीख नहीं दी');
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
        html += '<p>' + tx('These are published savings-account rates for reference only. This calculator continues to apply the simple-interest formula to the rate and time entered by the visitor. A bank may calculate savings interest on daily balances and credit it periodically, so the bank product terms are not identical to this calculator model.', 'ये प्रकाशित बचत-खाता दरें केवल संदर्भ के लिए हैं। यह कैलकुलेटर आगंतुक द्वारा दर्ज दर और अवधि पर साधारण ब्याज का सूत्र लागू करता है। बैंक दैनिक शेष राशि पर ब्याज की गणना करके उसे समय-समय पर जमा कर सकता है, इसलिए बैंक की उत्पाद-शर्तें इस कैलकुलेटर की गणना से अलग हो सकती हैं।') + '</p>';
      }
      if (isSip) {
        html += '<p><strong>' + tx('SIP is not a bank deposit.', 'SIP बैंक जमा नहीं है।') + '</strong> ' + tx('The return entered in this calculator is a hypothetical market-linked assumption, not a bank interest rate or guaranteed return. Bank FD/RD rates are not used in the SIP formula.', 'इस कैलकुलेटर में दर्ज रिटर्न एक काल्पनिक बाजार-संबंधित मान्यता है, बैंक की ब्याज दर या गारंटीकृत रिटर्न नहीं। SIP के सूत्र में बैंक की सावधि जमा या आवर्ती जमा दरों का उपयोग नहीं होता।') + '</p>';
        html += '<p>' + tx('Compare published FD rates as a separate deposit alternative when available. These rates are not applied to the SIP projection.', 'जहाँ उपलब्ध हो, प्रकाशित सावधि जमा दरों की अलग जमा विकल्प के रूप में तुलना करें। इन दरों को SIP अनुमान में लागू नहीं किया जाता।') + '</p>';
      } else if (isLoan) {
        html += '<p>' + tx('RBI policy benchmarks are not the same as a bank\'s customer loan APR. Actual loan offers depend on credit profile, product, fees and lender terms.', 'RBI के नीतिगत मानक बैंक की ग्राहक ऋण वार्षिक दर के समान नहीं होते। वास्तविक ऋण प्रस्ताव आपकी क्रेडिट प्रोफ़ाइल, उत्पाद, शुल्क और ऋणदाता की शर्तों पर निर्भर करते हैं।') + '</p>';
      }
      if (showBankRates && active.length) {
        html += '<div class="fc-rate-scroll"><table><thead><tr><th>' + tx('Bank', 'बैंक') + '</th><th>' + tx('Product', 'उत्पाद') + '</th><th>' + tx('Tenure', 'अवधि') + '</th><th>' + tx('General', 'सामान्य') + '</th><th>' + tx('Senior citizen', 'वरिष्ठ नागरिक') + '</th><th>' + tx('Effective from', 'लागू होने की तारीख') + '</th><th>' + tx('Official source', 'आधिकारिक स्रोत') + '</th></tr></thead><tbody>';
        active.forEach(row => {
          html += '<tr><td>' + esc(row.bank) + '</td><td>' + esc(isHindi && row.product === 'FD' ? 'सावधि जमा' : isHindi && row.product === 'RD' ? 'आवर्ती जमा' : row.product) + '</td><td>' + esc(row.tenure) + '</td><td>' + esc(row.general_rate) + '%</td><td>' + (row.senior_rate == null ? '—' : esc(row.senior_rate) + '%') + '</td><td>' + esc(effectiveDateIsCredible(row.effective_date, data.checked_at) ? row.effective_date : tx('Not stated by source', 'स्रोत ने नहीं बताया')) + '</td><td><a href="' + esc(row.source) + '" target="_blank" rel="noopener noreferrer">' + tx('View bank', 'बैंक पेज देखें') + '</a></td></tr>';
        });
        html += '</tbody></table></div>';
      } else if (showBankRates) {
        html += '<p>' + tx('No recently verified bank deposit rows are available for this view. Unverified rates are withheld; check the official source links below for current terms.', 'इस दृश्य के लिए हाल में सत्यापित बैंक जमा दरें उपलब्ध नहीं हैं। असत्यापित दरें नहीं दिखाई जातीं; वर्तमान शर्तों के लिए नीचे दिए आधिकारिक स्रोत लिंक देखें।') + '</p>';
      }
      if (isLoan && rbi.length) {
        const visibleRbi = rbi.filter(row => /Policy Repo Rate|Bank Rate|Base Rate|MCLR|Standing Deposit Facility Rate/i.test(row.label));
        if (visibleRbi.length) {
        html += '<p><strong>' + (isLoan ? tx('RBI lending / policy benchmarks', 'RBI ऋण / नीतिगत मानक') : tx('RBI reference rates', 'RBI संदर्भ दरें')) + '</strong></p><div class="fc-rate-scroll"><table><thead><tr><th>' + tx('Benchmark', 'मानक') + '</th><th>' + tx('Rate', 'दर') + '</th><th>' + tx('Effective / as at', 'लागू / तारीख') + '</th></tr></thead><tbody>';
        visibleRbi.forEach(row => { html += '<tr><td>' + esc(isHindi && row.label === 'Policy Repo Rate' ? 'नीति रेपो दर' : isHindi && row.label === 'Bank Rate' ? 'बैंक दर' : isHindi && row.label === 'Base Rate' ? 'बेस दर' : isHindi && row.label === 'MCLR' ? 'MCLR' : isHindi && row.label === 'Standing Deposit Facility Rate' ? 'स्थायी जमा सुविधा दर' : row.label) + '</td><td>' + esc(row.rate) + '</td><td>' + esc(effectiveDateIsCredible(row.effective_date, data.checked_at) ? row.effective_date : tx('Not stated by source', 'स्रोत ने नहीं बताया')) + '</td></tr>'; });
        html += '</tbody></table></div>';
        }
      }
      if (isLoan) {
        const loanProduct = /education/.test(path) ? 'Education Loan'
          : /car|vehicle/.test(path) ? 'Car Loan'
          : /personal/.test(path) ? 'Personal Loan'
          : /gold/.test(path) ? 'Gold Loan'
          : 'Home Loan';
        const loanSources = (Array.isArray(data.loan_rate_sources) ? data.loan_rate_sources : [])
          .filter(item => item.product === loanProduct);
        if (loanSources.length) {
          const localizedLoanProduct = isHindi ? ({'Education Loan':'शिक्षा ऋण','Car Loan':'कार ऋण','Personal Loan':'व्यक्तिगत ऋण','Gold Loan':'गोल्ड लोन','Home Loan':'गृह ऋण'}[loanProduct] || loanProduct) : loanProduct.toLowerCase();
          html += '<p><strong>' + tx('Official bank ' + loanProduct.toLowerCase() + ' rate pages', 'बैंक के आधिकारिक ' + localizedLoanProduct + ' दर पेज') + '</strong></p><p>' +
            loanSources.map(item => '<a href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">' + esc(item.bank) + '</a>').join(' · ') +
            '</p><p class="fc-rate-note">' + tx('Customer rates depend on credit score, income, loan type, amount and fees. Check the lender page for the offer applicable to you; RBI benchmarks are not individual loan quotes.', 'ग्राहक दरें क्रेडिट स्कोर, आय, ऋण के प्रकार, राशि और शुल्क पर निर्भर करती हैं। अपने लिए लागू प्रस्ताव के लिए ऋणदाता का पेज देखें; RBI मानक किसी व्यक्ति के ऋण प्रस्ताव नहीं हैं।') + '</p>';
        }
      }
      if (showBankRates && active.length) {
        html += '<p class="fc-rate-note">' + tx('Each figure is copied from the bank\'s own published rate card. Where the column says "Not stated by source", the bank published the rate without a machine-readable effective date, so confirm it on the bank page before acting on it.', 'हर आँकड़ा बैंक की अपनी प्रकाशित दर-सूची से लिया गया है। जहाँ "स्रोत ने नहीं बताया" लिखा है, वहाँ बैंक ने मशीन-पठनीय लागू तारीख के बिना दर प्रकाशित की है; इसलिए कोई निर्णय लेने से पहले बैंक पेज पर इसकी पुष्टि करें।') + '</p>';
      }
      html += '<p class="fc-rate-meta">' + tx('Data checked: ', 'डेटा जाँच: ') + (data.checked_at ? date(data.checked_at) : tx('No automated rate refresh has completed yet', 'अभी तक कोई स्वचालित दर-संशोधन पूरा नहीं हुआ है')) + tx('. Rates may change without notice. Verify the exact amount, tenure, payout option, eligibility and booking-date rate directly with the bank.', '। दरें बिना सूचना बदल सकती हैं। सही राशि, अवधि, भुगतान विकल्प, पात्रता और बुकिंग-तारीख की दर की सीधे बैंक से पुष्टि करें।') + '</p>';
      if (visibleStatuses.length) {
        html += '<p class="fc-rate-note">' + tx('Official source pages: ', 'आधिकारिक स्रोत पेज: ') + visibleStatuses.map(item => '<a href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">' + esc(item.bank) + '</a>').join(' · ') + '</p>';
      } else if (!status.length) {
        const fallback = isLoan ? fallbackSources.filter(item => /RBI/.test(item.bank))
          : (isSavings || isSimpleInterest) ? fallbackSources.filter(item => item.product === 'Savings')
          : fallbackSources.filter(item => item.bank !== 'RBI');
        html += '<p class="fc-rate-note">' + tx('Official sources: ', 'आधिकारिक स्रोत: ') + fallback.map(item => '<a href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">' + esc(item.bank) + '</a>').join(' · ') + '</p>';
      }
      html += '<p class="fc-rate-note"><a href="' + (isHindi ? '/hi/calculators/bank-interest-rates-directory.html' : '/calculators/bank-interest-rates-directory.html') + '">' + tx('Official rate pages for more Indian banks &rarr;', 'भारत के अधिक बैंकों के आधिकारिक दर पेज &rarr;') + '</a></p>';
      const disclaimer = isHindi ? 'ये संकेतात्मक दरें आधिकारिक सार्वजनिक पेजों से ली गई हैं। बैंक की दरें राशि, अवधि, ग्राहक के प्रकार, निकासी विकल्प और बुकिंग की तारीख पर निर्भर करती हैं। RBI मानक व्यक्तिगत ऋण प्रस्ताव नहीं हैं। लागू उत्पाद की शर्तों की सीधे संबंधित संस्था से पुष्टि करें। SIP रिटर्न बाजार से जुड़े अनुमान हैं, बैंक जमा दरें नहीं।' : (data.disclaimer || '');
      html += '<p class="fc-rate-note">' + esc(disclaimer) + '</p>';
      section.innerHTML = '<h2>' + title + '</h2>' + html;
    })
    .catch(() => {
      section.innerHTML = '<h2>' + title + '</h2><p>' + tx('Live rate data is temporarily unavailable. No rate is being estimated. Please check the linked bank or RBI source directly.', 'लाइव दरों का डेटा अस्थायी रूप से उपलब्ध नहीं है। कोई दर अनुमानित नहीं की जा रही है। कृपया जुड़े हुए बैंक या RBI स्रोत को सीधे देखें।') + '</p><p><a href="https://www.rbi.org.in/?id=12656" target="_blank" rel="noopener noreferrer">' + tx('Reserve Bank of India', 'भारतीय रिज़र्व बैंक') + '</a> · <a href="https://sbi.bank.in/web/interest-rates/deposit-rates/retail-domestic-term-deposits" target="_blank" rel="noopener noreferrer">' + tx('SBI deposit rates', 'SBI जमा दरें') + '</a> · <a href="https://www.icici.bank.in/personal-banking/deposits/fixed-deposit/fd-interest-rates" target="_blank" rel="noopener noreferrer">' + tx('ICICI FD rates', 'ICICI सावधि जमा दरें') + '</a></p>';
    });
})();
