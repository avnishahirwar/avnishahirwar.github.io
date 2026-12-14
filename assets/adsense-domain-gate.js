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

  // The Google CMP must finish its consent-mode data callback before the
  // publisher script is requested. A ready signal is not consent to ads;
  // Google's consent signals and the visitor's choice still govern serving.
  function loadAdsAfterCmp() {
    if (window.__fcCmpLoaded !== true) return;
    if (document.querySelector('script[src*="adsbygoogle.js"]')) return;

    // Never show ads on noindex pages or on pages with too little original text.
    var robots = document.querySelector('meta[name="robots"]');
    if (robots && /noindex/i.test(robots.getAttribute('content') || '')) return;
    var main = document.querySelector('main');
    if (!main) return;
    var words = String(main.innerText || main.textContent || '').trim().split(/\\s+/).filter(Boolean).length;
    if (words < 400) return;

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
  }

  function afterDomReady() {
    if (window.__fcCmpLoaded === true) {
      loadAdsAfterCmp();
    } else {
      window.addEventListener('fc:consent-mode-ready', loadAdsAfterCmp, { once: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', afterDomReady, { once: true });
  } else {
    afterDomReady();
  }
})();
