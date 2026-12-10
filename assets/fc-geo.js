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
      // Put the worldwide Top 20 first when the page has both sections
      function reorder() {
        var world = document.getElementById('world-top-20-calculators');
        var india = document.getElementById('top-20-calculators');
        if (world && india && world.parentNode) {
          india.parentNode.insertBefore(world, india);
        }
      }
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', reorder);
      } else { reorder(); }
    } else {
      document.documentElement.classList.add('fc-in');
    }
  } catch (e) { /* never block the page */ }
})();