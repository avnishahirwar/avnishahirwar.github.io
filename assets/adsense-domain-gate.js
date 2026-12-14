(function () {
  'use strict';
  if (String(window.location.hostname || '').toLowerCase() !== 'friendlycalculator.in') return;
  if (document.documentElement.dataset.fcEnableAutoAds !== 'true') return;
  if (document.documentElement.dataset.localePublication === 'fallback' ||
      document.documentElement.dataset.qualityPass === 'thin') return;

  function loadAdsAfterCmp() {
    if (window.__fcCmpLoaded !== true) return;
    var selector = 'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]';
    if (document.querySelector(selector)) return;
    var MIN_WORDS = 400;
    function contentEligible() {
      var robots = document.querySelector('meta[name="robots"]');
      if (robots && /noindex/i.test(robots.getAttribute('content') || '')) return false;
      var main = document.querySelector('main');
      if (!main) return false;
      var words = String(main.innerText || main.textContent || '').trim().split(/\s+/).filter(Boolean).length;
      return words >= MIN_WORDS;
    }
    if (!contentEligible()) return;
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7201974268016404';
    script.crossOrigin = 'anonymous';
    document.head.appendChild(script);
    if (!document.querySelector('script[src*="ad-safety.js"]')) {
      var safety = document.createElement('script');
      safety.src = '/assets/ad-safety.js';
      safety.defer = true;
      document.head.appendChild(safety);
    }
  }

  // The CMP may become ready after DOMContentLoaded. Listen for its explicit
  // readiness event and also handle the already-ready case without a race.
  window.addEventListener('fc:consent-mode-ready', loadAdsAfterCmp);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadAdsAfterCmp, { once: true });
  } else {
    loadAdsAfterCmp();
  }
})();
