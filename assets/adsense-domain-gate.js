(function () {
  'use strict';

  // Preview deployments and other hostnames must never load this publisher's ads.
  if (window.location.hostname.toLowerCase() !== 'friendlycalculator.in') return;
  // Automatic ads are disabled by default; pages must explicitly opt in after
  // a manual placement review so ads cannot cover primary content or controls.
  if (document.documentElement.dataset.fcEnableAutoAds !== 'true') return;

  var selector = 'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]';
  if (document.querySelector(selector)) return;

  // Never show ads on noindex pages or on pages with too little original text.
  var MIN_WORDS = 400;
  function contentEligible() {
    var robots = document.querySelector('meta[name="robots"]');
    if (robots && /noindex/i.test(robots.getAttribute('content') || '')) return false;
    var main = document.querySelector('main');
    if (main) {
      var words = String(main.innerText || main.textContent || '').trim().split(/\s+/).filter(Boolean).length;
      if (words < MIN_WORDS) return false;
    }
    return true;
  }
  if (!contentEligible()) return;

  var script = document.createElement('script');
  script.async = true;
  script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7201974268016404';
  script.crossOrigin = 'anonymous';
  document.head.appendChild(script);
  // No bottom overlay/anchor ads; ad-safety.js also keeps ads away from controls.
  var safety = document.createElement('script');
  safety.src = '/assets/ad-safety.js';
  safety.defer = true;
  document.head.appendChild(safety);
})();
