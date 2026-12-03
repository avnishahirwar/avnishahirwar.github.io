(function () {
  'use strict';

  // Preview deployments and other hostnames must never load this publisher's ads.
  if (window.location.hostname.toLowerCase() !== 'friendlycalculator.in') return;
  // Google AdSense supports only specific primary content languages. Keep ads
  // disabled on unsupported or unlabelled locale pages; search/translation
  // availability is separate from ad-serving eligibility.
  var language = String(document.documentElement.lang || '').toLowerCase().split('-')[0];
  var supportedAdLanguages = new Set([
    'ar','bn','bg','ca','zh','hr','cs','da','nl','en','et','fil','fi','fr',
    'de','el','gu','he','hi','hu','id','it','ja','kn','ko','lv','lt','ms',
    'ml','mr','no','pl','pt','pa','ro','ru','sr','sk','sl','es','sv','ta',
    'te','th','tr','uk','ur','vi'
  ]);
  if (!supportedAdLanguages.has(language)) return;
  // Automatic ads are disabled by default; pages must explicitly opt in after
  // a manual placement review so ads cannot cover primary content or controls.
  if (document.documentElement.dataset.fcEnableAutoAds !== 'true') return;

  var selector = 'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]';
  if (document.querySelector(selector)) return;

  var script = document.createElement('script');
  script.async = true;
  script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7201974268016404';
  script.crossOrigin = 'anonymous';
  document.head.appendChild(script);
})();
