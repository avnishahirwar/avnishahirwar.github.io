(function () {
  'use strict';

  // Preview deployments and other hostnames must never load this publisher's ads.
  if (window.location.hostname.toLowerCase() !== 'friendlycalculator.in') return;
  // Automatic ads are disabled by default; pages must explicitly opt in after
  // a manual placement review so ads cannot cover primary content or controls.
  if (document.documentElement.dataset.fcEnableAutoAds !== 'true') return;
  // Fallback translations and thin-review pages must never receive ads, even
  // if a future template accidentally adds an automatic-ads flag.
  if (document.documentElement.dataset.localePublication === 'fallback' ||
      document.documentElement.dataset.qualityPass === 'thin') return;

  var selector = 'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]';
  if (document.querySelector(selector)) return;

  // Never show ads on noindex pages or on pages with too little original text.
  var MIN_WORDS = 400;
  function contentEligible() {
    var robots = document.querySelector('meta[name="robots"]');
    if (robots && /noindex/i.test(robots.getAttribute('content') || '')) return false;
    var main = document.querySelector('main');
    // Fail closed: missing main content is not evidence of a substantial page.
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
  // No bottom overlay/anchor ads; ad-safety.js also keeps ads away from controls.
  var safety = document.createElement('script');
  safety.src = '/assets/ad-safety.js';
  safety.defer = true;
  document.head.appendChild(safety);
})();
