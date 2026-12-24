(function () {
  'use strict';

  var PROVIDER_URL = 'https://a.magsrv.com/ad-provider.js';
  var VENDOR_ID = 997;
  var ALLOWED_ZONES = Object.freeze({ '6149048': true, '6149068': true });
  var providerRequested = false;
  var tcfListenerRegistered = false;

  function getSlots() {
    return Array.prototype.slice.call(
      document.querySelectorAll('[data-fc-exoclick-zone]')
    ).filter(function (slot) {
      return !!ALLOWED_ZONES[slot.getAttribute('data-fc-exoclick-zone')];
    });
  }

  function getSafeSlots() {
    return getSlots().filter(function (slot) {
      // Closed by default until this particular ExoClick zone is confirmed No Refresh.
      return slot.getAttribute('data-fc-exoclick-refresh') === 'no-refresh-confirmed';
    });
  }

  function requestAllowed() {
    return window.__fcCmpLoaded === true && typeof window.__tcfapi === 'function';
  }

  function injectZones(slots) {
    if (providerRequested || !slots.length || !requestAllowed()) return;

    var ready = [];
    slots.forEach(function (slot) {
      if (slot.getAttribute('data-fc-exoclick-loaded') === 'true') return;

      var mount = slot.querySelector('.fc-exoclick-unit');
      if (!mount || mount.querySelector('ins.eas6a97888e2')) return;

      var zoneId = slot.getAttribute('data-fc-exoclick-zone');
      if (!ALLOWED_ZONES[zoneId]) return;

      var zone = document.createElement('ins');
      zone.className = 'eas6a97888e2';
      zone.setAttribute('data-zoneid', zoneId);
      mount.appendChild(zone);

      slot.setAttribute('data-fc-exoclick-tcf-vendor', String(VENDOR_ID));
      slot.setAttribute('data-fc-exoclick-loaded', 'true');
      slot.hidden = false;
      ready.push(slot);
    });

    if (!ready.length) return;
    providerRequested = true;

    var style = document.createElement('style');
    style.textContent =
      '.fc-exoclick-slot{width:min(300px,100%);margin:36px auto 32px;padding:8px;text-align:center;clear:both}' +
      '.fc-exoclick-label{margin:0 0 6px;color:#687684;font:11px/1.5 system-ui,sans-serif;letter-spacing:.07em;text-transform:uppercase}' +
      '.fc-exoclick-unit{display:flex;justify-content:center;align-items:flex-start;max-width:100%;min-height:250px;overflow:hidden}' +
      '.fc-exoclick-unit ins.eas6a97888e2{display:block;width:300px;max-width:100%;min-height:250px}';
    document.head.appendChild(style);

    // ExoClick supports one async provider call for multiple banner zones.
    window.AdProvider = window.AdProvider || [];
    window.AdProvider.push({ serve: {} });

    var provider = document.createElement('script');
    provider.async = true;
    provider.type = 'application/javascript';
    provider.src = PROVIDER_URL;
    provider.setAttribute('data-fc-exoclick-zones', ready.map(function (slot) {
      return slot.getAttribute('data-fc-exoclick-zone');
    }).join(','));
    document.head.appendChild(provider);
  }

  function waitForTcf() {
    if (providerRequested || tcfListenerRegistered || !requestAllowed()) return;
    tcfListenerRegistered = true;

    // Funding Choices supplies IAB TCF v2 data. ExoClick vendor ID is 997.
    // ExoClick documents that Reject All remains eligible for Limited Ads;
    // TCData is therefore passed through, rather than blocking all ad requests.
    window.__tcfapi('addEventListener', 2, function (tcData, success) {
      if (!success || !tcData || !tcData.tcString) return;
      if (tcData.cmpStatus !== 'loaded') return;
      if (tcData.eventStatus !== 'tcloaded' &&
          tcData.eventStatus !== 'useractioncomplete') return;
      injectZones(getSafeSlots());
    });
  }

  function start() {
    if (!getSafeSlots().length) return;
    if (requestAllowed()) {
      waitForTcf();
      return;
    }
    window.addEventListener('fc:cmp-ready', waitForTcf, { once: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
