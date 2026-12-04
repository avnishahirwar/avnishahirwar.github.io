(function () {
  'use strict';
  // Makes the existing skip link move keyboard focus into the page, adds a polite
  // live region to calculator results, and lets keyboard users scroll wide tables.
  function ready(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }
  ready(function () {
    var main = document.querySelector('main');
    if (main) {
      if (!main.id) main.id = 'fc-main-content';
      if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
      main.style.outline = main.style.outline || 'none';
      var link = document.querySelector('.fc-skip-link');
      if (!link) {
        link = document.createElement('a');
        link.className = 'fc-skip-link';
        link.href = '#' + main.id;
        link.textContent = 'Skip to main content';
        document.body.insertBefore(link, document.body.firstChild);
      }
      link.addEventListener('click', function () { setTimeout(function () { main.focus(); }, 0); });
    }
    document.querySelectorAll('table').forEach(function (t) {
      var w = t.parentElement;
      if (w && w.scrollWidth > w.clientWidth + 1 && /(auto|scroll)/.test(getComputedStyle(w).overflowX) && !w.hasAttribute('tabindex')) {
        w.setAttribute('tabindex', '0');
        w.setAttribute('role', 'region');
        if (!w.hasAttribute('aria-label')) w.setAttribute('aria-label', 'Scrollable table');
      }
    });
    var sel = '#result, #output, .result, [id$="-result"], [id$="Result"], [id*="live-result"]';
    document.querySelectorAll(sel).forEach(function (el) {
      if (!el.hasAttribute('aria-live')) el.setAttribute('aria-live', 'polite');
      if (!el.hasAttribute('aria-atomic')) el.setAttribute('aria-atomic', 'true');
    });
  });
})();
