(function () {
  'use strict';

  var COUNTRY_KEY = 'fc-preferred-country';
  var USER_CHOICE_KEY = 'fc-country-user-selected';
  var supported = ['IN','US','GB','CA','AU','AE','SA','DE','FR','BR','MX','ID','PH','NG','ZA','PK','BD','ES','JP','CN','RU','TR','KR','VN','AR','CL','CO','SG','NZ','CH','MY','IE','IT','NL','PT','PL','SE','NO','DK','KE','NP','IL','EG','QA','KW','OM'];

  function applyRegion(country) {
    if (!country) return;
    var isIndia = country === 'IN';
    document.documentElement.classList.toggle('fc-in', isIndia);
    document.documentElement.classList.toggle('fc-intl', !isIndia);
    var style = document.getElementById('fc-geo-style');
    if (!style) {
      style = document.createElement('style');
      style.id = 'fc-geo-style';
      document.head.appendChild(style);
    }
    style.textContent = isIndia
      ? '#world-top-20-calculators{display:none !important}'
      : '[data-region="in"],.fc-india-only,#top-20-calculators{display:none !important}';
    if (!isIndia) {
      var world = document.getElementById('world-top-20-calculators');
      var india = document.getElementById('top-20-calculators');
      if (world && india && world.parentNode) india.parentNode.insertBefore(world, india);
    }
  }

  function fallbackToTimeZone() {
    try {
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      applyRegion(tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta' ? 'IN' : 'US');
    } catch (_) { /* never block page rendering */ }
  }

  function applyDetectedCountry(country) {
    if (!supported.includes(country)) return;
    applyRegion(country);
    try {
      if (window.FCLocale && typeof window.FCLocale.setCountry === 'function') {
        window.FCLocale.setCountry(country);
      } else {
        window.addEventListener('fc:locale-ready', function () {
          if (!localStorage.getItem(USER_CHOICE_KEY) && window.FCLocale) window.FCLocale.setCountry(country);
        }, { once: true });
      }
    } catch (_) { /* country detection must never block calculator use */ }
  }

  try {
    if (localStorage.getItem(USER_CHOICE_KEY) === '1') {
      applyRegion(localStorage.getItem(COUNTRY_KEY) || 'IN');
      return;
    }
  } catch (_) { /* storage may be unavailable */ }

  var token = window.FC_IPINFO_TOKEN || '';
  if (!token) {
    fallbackToTimeZone();
    return;
  }

  fetch('https://api.ipinfo.io/lite/me?token=' + encodeURIComponent(token), {
    method: 'GET',
    mode: 'cors',
    credentials: 'omit',
    cache: 'no-store'
  }).then(function (response) {
    if (!response.ok) throw new Error('IP country lookup failed');
    return response.json();
  }).then(function (data) {
    if (data && /^[A-Z]{2}$/.test(data.country_code || '')) applyDetectedCountry(data.country_code);
    else fallbackToTimeZone();
  }).catch(fallbackToTimeZone);
})();