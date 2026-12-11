(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FCHomeCountryCatalogue = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // These entries have been reviewed as general-purpose or country-specific.
  // Unreviewed catalogue entries are deliberately excluded from local results.
  var general = new Set([
    '/calculators/basic-calculator.html', '/calculators/scientific-calculator.html',
    '/calculators/graphing-calculator.html', '/calculators/advanced-math-calculator.html',
    '/calculators/percentage-calculator.html', '/calculators/age-calculator.html',
    '/calculators/bmi-calculator.html', '/calculators/friendship-calculator.html'
  ]);
  var country = {
    IN: new Set([
      '/calculators/gst-calculator.html', '/calculators/loan-emi-calculator.html',
      '/calculators/sip-calculator.html', '/calculators/fd-calculator.html',
      '/calculators/income-tax-calculator.html', '/calculators/home-loan-emi-calculator.html',
      '/calculators/salary-calculator.html', '/calculators/hra-calculator.html',
      '/calculators/rd-calculator.html', '/calculators/ppf-calculator.html',
      '/calculators/epf-pf-calculator.html', '/calculators/gratuity-calculator.html',
      '/calculators/ctc-salary-calculator.html', '/calculators/crypto-tax-india-calculator.html'
    ]),
    US: new Set(['/calculators/401k-calculator.html'])
  };
  function isLocal(url, code) {
    return general.has(url) || !!(country[code] && country[code].has(url));
  }
  return { isLocal: isLocal };
});
