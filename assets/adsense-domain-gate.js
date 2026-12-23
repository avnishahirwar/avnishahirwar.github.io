(function () {
  'use strict';
  if (String(window.location.hostname || '').toLowerCase() !== 'friendlycalculator.in') return;
  if (document.documentElement.dataset.fcEnableAutoAds !== 'true') return;
  if (document.documentElement.dataset.localePublication === 'fallback' ||
      document.documentElement.dataset.qualityPass === 'thin') return;

  var cmpFallbackUsed = false;
  function loadAdsAfterCmp(useNonPersonalisedFallback) {
    if (window.__fcCmpLoaded !== true) {
      // Do not bypass Funding Choices for EEA-like browsers. For other
      // regions, a temporary CMP network failure must not make every eligible
      // page permanently ad-free; load conservative non-personalised ads.
      if (!useNonPersonalisedFallback || window.__fcCmpEeaLike !== false || cmpFallbackUsed) return;
      cmpFallbackUsed = true;
      window.google_ad_personalization_signals = 0;
    }
    // Keep ads away from account, consent, policy, contact, embed and software
    // surfaces. These routes are navigation/utility experiences, not ad content
    // pages, and should remain unambiguous for users and crawlers.
    var pathname = String(window.location.pathname || '');
    if (/^\/(?:calculator\/(?:about|admin|advertise|content-license|cookies|contact|dashboard|disclaimer|editorial-policy|legal-compliance|methodology|privacy|terms)|(?:affiliate-disclosure|dmca|privacy-policy)(?:\.html)?$|custom-calculator(?:\/|$)|embed(?:\/|$)|extension(?:\/|$)|api(?:\/|$)|developers(?:\/|$)|partners(?:\/|$))/i.test(pathname)) return;
    if (document.documentElement.dataset.fcAdPolicy === 'no-ads') return;
    var selector = 'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]';
    if (document.querySelector(selector)) return;
    var MIN_WORDS = 400;
    function contentEligible() {
      var robots = document.querySelector('meta[name="robots"]');
      if (robots && /noindex/i.test(robots.getAttribute('content') || '')) return false;
      var main = document.querySelector('main');
      if (!main) return false;
      var title = document.querySelector('title');
      var description = document.querySelector('meta[name="description"]');
      var canonical = document.querySelector('link[rel="canonical"]');
      // Count content headings only. Funding Choices can inject its own consent H1 outside the page content.
      var h1Count = document.querySelectorAll('main h1, .home-intro h1').length;
      if (!title || !String(title.textContent || '').trim()) return false;
      if (!description || String(description.getAttribute('content') || '').trim().length < 80) return false;
      if (!canonical || !String(canonical.getAttribute('href') || '').trim()) return false;
      if (h1Count !== 1) return false;
      var words = String(main.innerText || main.textContent || '').trim().split(/\s+/).filter(Boolean).length;
      return words >= MIN_WORDS;
    }
    if (!contentEligible()) return;
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7201974268016404';
    script.crossOrigin = 'anonymous';
    document.head.appendChild(script);
    var safety = document.createElement('script');
    safety.src = '/assets/ad-safety.js';
    safety.defer = true;
    document.head.appendChild(safety);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { loadAdsAfterCmp(false); }, { once: true });
  } else {
    loadAdsAfterCmp(false);
  }
  // Funding Choices can finish after DOMContentLoaded. Keep listening so the
  // gate never needs to load the publisher script before the CMP is ready.
  window.addEventListener('fc:cmp-ready', function () { loadAdsAfterCmp(false); }, { once: true });
  window.addEventListener('fc:cmp-error', function () { loadAdsAfterCmp(true); }, { once: true });
  // If the CMP request hangs instead of emitting an error, recover only for
  // non-EEA-like browsers after a short timeout. Consent protection remains
  // intact for EEA-like browsers.
  if (typeof window.setTimeout === 'function') {
    window.setTimeout(function () { loadAdsAfterCmp(true); }, 5000);
  }
})();
