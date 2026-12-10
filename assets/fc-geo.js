(function () {
  'use strict';
  try {
    var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    var isIndia = tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta';
    if (!isIndia) {
      document.documentElement.classList.add('fc-intl');
      var style = document.createElement('style');
      style.id = 'fc-geo-style';
      style.textContent =
        '[data-region="in"],.fc-india-only{display:none !important}' +
        '#top-20-calculators{display:none !important}';
      document.head.appendChild(style);
    } else {
      document.documentElement.classList.add('fc-in');
    }
  } catch (e) { /* never block the page */ }
})();