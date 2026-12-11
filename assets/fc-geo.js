(function () {
  'use strict';

  if (window.__fcCountryExperienceStarted) return;
  window.__fcCountryExperienceStarted = true;

  var COUNTRY_KEY = 'fc-preferred-country';
  var USER_CHOICE_KEY = 'fc-country-user-selected';
  var SESSION_KEY = 'fc-ip-country-cache';
  var HUBS = { IN: '/in/', US: '/us/', GB: '/uk/', AU: '/au/' };
  var COUNTRY_NAMES = {
    IN: 'India', US: 'United States', GB: 'United Kingdom', CN: 'China',
    AE: 'United Arab Emirates', AU: 'Australia', CA: 'Canada', SG: 'Singapore',
    NZ: 'New Zealand', DE: 'Germany', FR: 'France', ES: 'Spain', BR: 'Brazil',
    MX: 'Mexico', ID: 'Indonesia', PH: 'Philippines', NG: 'Nigeria',
    ZA: 'South Africa', PK: 'Pakistan', BD: 'Bangladesh', JP: 'Japan',
    KR: 'South Korea', RU: 'Russia', TR: 'Türkiye', SA: 'Saudi Arabia',
    VN: 'Vietnam', AR: 'Argentina', CL: 'Chile', CO: 'Colombia',
    CH: 'Switzerland', MY: 'Malaysia', IE: 'Ireland', IT: 'Italy',
    NL: 'Netherlands', PT: 'Portugal', PL: 'Poland', SE: 'Sweden',
    NO: 'Norway', DK: 'Denmark', KE: 'Kenya', NP: 'Nepal',
    IL: 'Israel', EG: 'Egypt', QA: 'Qatar', KW: 'Kuwait', OM: 'Oman'
  };

  var visitorCountry = '';
  var homePage = location.pathname === '/' || location.pathname === '/index.html';

  function readStorage(store, key) {
    try { return store && store.getItem(key) || ''; } catch (_) { return ''; }
  }

  function writeStorage(store, key, value) {
    try { if (store) store.setItem(key, value); } catch (_) { /* optional storage */ }
  }

  function isManualChoice() {
    return readStorage(window.localStorage, USER_CHOICE_KEY) === '1';
  }

  function manualCountry() {
    var value = readStorage(window.localStorage, COUNTRY_KEY);
    return /^[A-Z]{2}$/.test(value) ? value : '';
  }

  function routeCountry() {
    var match = /^\/(in|us|uk|au)(?:\/|$)/i.exec(location.pathname || '');
    if (!match) return '';
    return { in: 'IN', us: 'US', uk: 'GB', au: 'AU' }[match[1].toLowerCase()] || '';
  }

  function browserCountry() {
    try {
      var candidates = (navigator.languages || [navigator.language || '']).concat(
        [Intl.DateTimeFormat().resolvedOptions().locale || '']
      );
      for (var i = 0; i < candidates.length; i++) {
        var match = /-([A-Z]{2})(?:-|$)/i.exec(String(candidates[i] || ''));
        if (match) return match[1].toUpperCase();
      }
      var timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (timezone === 'Asia/Kolkata' || timezone === 'Asia/Calcutta') return 'IN';
    } catch (_) { /* locale is only a fallback signal */ }
    return '';
  }

  function countryName(code) {
    if (!code) return 'Global';
    if (COUNTRY_NAMES[code]) return COUNTRY_NAMES[code];
    try {
      var name = new Intl.DisplayNames(['en'], { type: 'region' }).of(code);
      if (name && name !== code) return name;
    } catch (_) { /* use ISO code below */ }
    return code;
  }

  function applyHomeExperience(code) {
    if (!homePage) return;
    var isIndia = code === 'IN';
    var indiaTop = document.getElementById('top-20-calculators');
    var worldTop = document.getElementById('world-top-20-calculators');
    var indiaGuides = document.querySelector('.home-learning');
    if (indiaTop) indiaTop.hidden = !isIndia;
    if (worldTop) worldTop.hidden = isIndia;
    if (indiaGuides) indiaGuides.hidden = !isIndia;

    document.querySelectorAll('[data-country-only], [data-region="in"], .fc-india-only').forEach(function (node) {
      node.hidden = !isIndia;
    });

    var heading = document.querySelector('.home-intro h1');
    if (heading && !isIndia) {
      heading.textContent = code
        ? 'Free Online Calculators for ' + countryName(code) + ' and Worldwide'
        : 'Free Online Calculators for Everyone';
    }
    var intro = document.querySelector('.home-intro .page-wrap > p');
    if (intro && !isIndia) {
      intro.textContent = code
        ? 'Explore global calculators and tools relevant to ' + countryName(code) + ' where local coverage is available. Tax, payroll, banking and legal rules differ by country.'
        : 'Explore worldwide calculators for finance, business, education, measurement and everyday use. Choose your country to see local tools where available.';
    }
  }

  function ensureBanner() {
    if (!homePage || document.getElementById('fc-country-edition-banner')) return;
    var banner = document.createElement('section');
    banner.id = 'fc-country-edition-banner';
    banner.className = 'fc-country-edition-banner';
    banner.setAttribute('aria-label', 'Country-specific website experience');

    var title = document.createElement('strong');
    title.className = 'fc-country-edition-title';
    var description = document.createElement('span');
    description.className = 'fc-country-edition-description';
    var link = document.createElement('a');
    link.className = 'fc-country-edition-link';
    var inner = document.createElement('div');
    inner.className = 'fc-country-edition-inner';
    inner.appendChild(title);
    inner.appendChild(description);
    inner.appendChild(link);
    banner.appendChild(inner);

    var header = document.querySelector('header.fc-global-header');
    if (header && header.parentNode) header.parentNode.insertBefore(banner, header.nextSibling);
    else if (document.body) document.body.insertBefore(banner, document.body.firstChild);

    var style = document.createElement('style');
    style.id = 'fc-country-edition-style';
    style.textContent = '.fc-country-edition-banner{width:100%;padding:10px 3%;background:#f5f0e4;border-bottom:1px solid #dfd1b5;color:#172638}.fc-country-edition-inner{width:min(1160px,100%);margin:auto;display:flex;align-items:center;gap:10px;flex-wrap:wrap;font:600 13px/1.45 system-ui,sans-serif}.fc-country-edition-title{font-weight:800}.fc-country-edition-description{color:#4d5b69;font-weight:500}.fc-country-edition-link{color:#153b5d;font-weight:800;text-decoration:underline}.fc-country-edition-banner[hidden]{display:none!important}';
    document.head.appendChild(style);
  }

  function syncExperience(code) {
    visitorCountry = /^[A-Z]{2}$/.test(code || '') ? code : '';
    document.documentElement.dataset.fcVisitorCountry = visitorCountry || 'GLOBAL';
    applyHomeExperience(visitorCountry);
    ensureBanner();

    var banner = document.getElementById('fc-country-edition-banner');
    if (!banner) return;
    var title = banner.querySelector('.fc-country-edition-title');
    var description = banner.querySelector('.fc-country-edition-description');
    var link = banner.querySelector('.fc-country-edition-link');
    if (!title || !description || !link) return;

    title.textContent = visitorCountry
      ? 'Your country experience: ' + countryName(visitorCountry)
      : 'Your experience: Global calculators';
    description.textContent = visitorCountry
      ? ' Local tax and financial tools are shown only where a country edition is available.'
      : ' Choose a country to see available local calculators and formats.';
    link.href = HUBS[visitorCountry] || '/international/countries/';
    link.textContent = HUBS[visitorCountry]
      ? 'Open ' + countryName(visitorCountry) + ' calculators'
      : 'Browse country directory';
  }

  function setDetectedCountry(code) {
    if (!/^[A-Z]{2}$/.test(code || '') || isManualChoice()) return false;
    visitorCountry = code;
    var api = window.FCLocale;
    if (api && typeof api.setCountry === 'function' && api.getCountry && api.getCountry() !== code) {
      api.setCountry(code);
    }
    syncExperience(code);
    return true;
  }

  function initialCountry() {
    if (isManualChoice()) return manualCountry();
    return routeCountry() || browserCountry();
  }

  function cachedIpCountry() {
    try {
      var cached = JSON.parse(readStorage(window.sessionStorage, SESSION_KEY) || 'null');
      if (cached && /^[A-Z]{2}$/.test(cached.country || '') &&
          Number(cached.savedAt) > Date.now() - 6 * 60 * 60 * 1000) {
        return cached.country;
      }
    } catch (_) { /* ignore stale or invalid session data */ }
    return '';
  }

  function rememberIpCountry(code) {
    try {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        country: code,
        savedAt: Date.now()
      }));
    } catch (_) { /* private browsing can disable session storage */ }
  }

  function detectByIp() {
    if (isManualChoice() || routeCountry()) return;
    var token = window.FC_IPINFO_TOKEN || '';
    if (!token || typeof fetch !== 'function') return;

    var cached = cachedIpCountry();
    if (cached) {
      if (!isManualChoice()) setDetectedCountry(cached);
      return;
    }

    fetch('https://api.ipinfo.io/lite/me?token=' + encodeURIComponent(token), {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'strict-origin-when-cross-origin'
    }).then(function (response) {
      if (!response.ok) throw new Error('IP country lookup failed');
      return response.json();
    }).then(function (data) {
      if (isManualChoice()) return;
      var code = data && (data.country_code || data.countryCode);
      if (!/^[A-Z]{2}$/.test(code || '')) return;
      rememberIpCountry(code);
      setDetectedCountry(code);
    }).catch(function () {
      // Keep the browser locale or explicit country preference; never guess US.
    });
  }

  function start() {
    var initial = initialCountry();
    syncExperience(initial);
    if (initial && !isManualChoice() && !routeCountry() &&
        window.FCLocale && window.FCLocale.setCountry &&
        window.FCLocale.getCountry && window.FCLocale.getCountry() !== initial) {
      window.FCLocale.setCountry(initial);
    }
    detectByIp();
    window.addEventListener('fc:localechange', function () {
      if (window.FCLocale && window.FCLocale.getCountry) {
        var current = window.FCLocale.getCountry();
        if (isManualChoice()) syncExperience(current);
      }
    });
  }

  if (window.FCLocale) start();
  else window.addEventListener('fc:locale-ready', start, { once: true });
  window.FCCountryExperience = { getCountry: function () { return visitorCountry; } };
})();