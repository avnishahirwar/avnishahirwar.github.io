(function () {
  'use strict';

  var ZONE_ID = '6149048';
  var PROVIDER_URL = 'https://a.magsrv.com/ad-provider.js';
  var VENDOR_ID = 997;
  var SLOT_SELECTOR = '[data-fc-exoclick-zone="' + ZONE_ID + '"]';
  var started = false;
  var tcfListenerRegistered = false;

  function getSlot() {
    return document.querySelector(SLOT_SELECTOR);
  }

  function refreshIsSafe(slot) {
    // ExoClick zone-level refresh must be set to No Refresh in its dashboard.
    // Keep the site-side switch closed until that account setting is confirmed.
    return !!slot && slot.getAttribute('data-fc-exoclick-refresh') === 'no-refresh-confirmed';
  }

  function requestAllowed() {
    return window.__fcCmpLoaded === true && typeof window.__tcfapi === 'function';
  }

  function injectZone(slot) {
    if (started || !slot || !refreshIsSafe(slot) || !requestAllowed()) return;
    var mount = slot.querySelector('.fc-exoclick-unit');
    if (!mount || mount.querySelector('ins.eas6a97888e2')) return;

    started = true;

    var style = document.createElement('style');
    style.textContent =
      '.fc-exoclick-slot{width:min(300px,100%);margin:36px auto 32px;padding:8px;text-align:center;clear:both}' +
      '.fc-exoclick-label{margin:0 0 6px;color:#687684;font:11px/1.5 system-ui,sans-serif;letter-spacing:.07em;text-transform:uppercase}' +
      '.fc-exoclick-unit{display:flex;justify-content:center;align-items:flex-start;max-width:100%;min-height:250px;overflow:hidden}' +
      '.fc-exoclick-unit ins.eas6a97888e2{display:block;width:300px;max-width:100%;min-height:250px}';
    document.head.appendChild(style);

    var zone = document.createElement('ins');
    zone.className = 'eas6a97888e2';
    zone.setAttribute('data-zoneid', ZONE_ID);
    mount.appendChild(zone);

    slot.setAttribute('data-fc-exoclick-tcf-vendor', String(VENDOR_ID));
    slot.hidden = false;

    // Match ExoClick's asynchronous tag queue pattern and load one zone only.
    window.AdProvider = window.AdProvider || [];
    window.AdProvider.push({ serve: {} });

    var provider = document.createElement('script');
    provider.async = true;
    provider.type = 'application/javascript';
    provider.src = PROVIDER_URL;
    provider.setAttribute('data-fc-exoclick-zone', ZONE_ID);
    document.head.appendChild(provider);
  }

  function waitForTcf() {
    if (started || tcfListenerRegistered || !requestAllowed()) return;
    tcfListenerRegistered = true;

    // Funding Choices exposes the IAB TCF API. ExoClick (TCF vendor 997)
    // receives the TC string and decides between personalized and Limited Ads.
    // We wait until the CMP has produced a usable TCData record. Rejecting
    // consent does not block Limited Ads; it is still passed through TCF.
    window.__tcfapi('addEventListener', 2, function (tcData, success) {
      if (!success || !tcData || !tcData.tcString) return;
      if (tcData.cmpStatus !== 'loaded') return;
      if (tcData.eventStatus !== 'tcloaded' &&
          tcData.eventStatus !== 'useractioncomplete') return;

      var slot = getSlot();
      if (!refreshIsSafe(slot)) return;
      injectZone(slot);
    });
  }

  function start() {
    var slot = getSlot();
    if (!slot || !refreshIsSafe(slot)) return;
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
