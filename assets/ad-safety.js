(function () {
  'use strict';
  // Keeps ads away from controls so visitors do not click them by accident.
  // Loaded only on pages that opt in to ads. Removes any ad that is fixed or
  // sticky (anchor/overlay/vignette), sits inside a form or result area, or is
  // closer than MIN_GAP pixels to a button, input, menu or navigation.
  var MIN_GAP = 160;
  var AD = '.google-auto-placed, ins.adsbygoogle, iframe[id^="aswift"], div[id^="google_ads_iframe"]';
  var PROTECTED = 'form, button, input, select, textarea, summary, nav, header, [role="button"], [role="navigation"], #calcForm, #result, .fc-global-header, .fc-global-nav, .calculator, .calculator-panel, .fc-footer-links, .fc-trust nav';
  var style = document.createElement('style');
  // Ads are clearly labelled and given breathing room so they are never mistaken for content or controls.
  style.textContent = '.google-auto-placed,ins.adsbygoogle{display:block;clear:both;margin:40px auto!important;max-width:100%;overflow:hidden}' +
    '.google-auto-placed::before{content:"Advertisement";display:block;text-align:center;font:11px/1.6 system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#6b7a89;margin-bottom:4px}' +
    'ins.adsbygoogle[data-ad-status="unfilled"],.google-auto-placed:has(ins[data-ad-status="unfilled"]){display:none!important}';
  document.head.appendChild(style);

  function tooClose(ad) {
    var r = ad.getBoundingClientRect();
    if (!r.width && !r.height) return false;
    var cs = window.getComputedStyle(ad);
    if (cs.position === 'fixed' || cs.position === 'sticky') return true;
    if (ad.closest('form, #result, #calcForm, nav, header, button')) return true;
    var list = document.querySelectorAll(PROTECTED);
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el === ad || ad.contains(el) || el.contains(ad)) continue;
      var b = el.getBoundingClientRect();
      if (!b.width && !b.height) continue;
      var gap = r.top >= b.bottom ? r.top - b.bottom : (b.top >= r.bottom ? b.top - r.bottom : 0);
      var overlapX = r.left < b.right && r.right > b.left;
      if (gap < MIN_GAP && overlapX) return true;
    }
    return false;
  }

  var timer;
  function sweep() {
    clearTimeout(timer);
    timer = setTimeout(function () {
      document.querySelectorAll(AD).forEach(function (ad) {
        var box = ad.closest('.google-auto-placed') || ad;
        if (tooClose(box)) box.remove();
      });
    }, 250);
  }

  new MutationObserver(sweep).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('resize', sweep);
  window.addEventListener('load', sweep);
  window.addEventListener('scroll', sweep, { passive: true });
})();
