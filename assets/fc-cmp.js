/*!
 * Friendly Calculator - Google Privacy & Messaging loader
 * Sets conservative Consent Mode v2 defaults before Google messaging loads.
 * Ad loading stays blocked until Google's consent-mode data-ready callback.
 */
(function () {
  "use strict";
  if (window.__fcCmpBootstrapStarted) return;
  window.__fcCmpBootstrapStarted = true;
  window.__fcCmpLoaded = false;

  window.dataLayer = window.dataLayer || [];
  var gtag = function () { window.dataLayer.push(arguments); };
  window.gtag = window.gtag || gtag;

  // Keep the existing analytics default behavior while advertising signals
  // remain denied until Google Privacy & Messaging provides consent data.
  var tz = "";
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch (e) { tz = ""; }
  var eeaLike = tz.indexOf("Europe/") === 0 || tz === "Atlantic/Canary" || tz === "Atlantic/Reykjavik";
  var denied = {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
    personalization_storage: "denied"
  };
  var grantedAnalytics = {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "granted",
    personalization_storage: "granted"
  };
  gtag("consent", "default", Object.assign({}, eeaLike ? denied : grantedAnalytics, {
    functionality_storage: "granted",
    security_storage: "granted",
    wait_for_update: 500
  }));

  // Register readiness before loading the asynchronous Google CMP script.
  // This callback means consent-mode data is available; it does not mean the
  // visitor granted advertising consent. AdSense must still honor Google's
  // consent signals and the visitor's saved choice.
  window.googlefc = window.googlefc || {};
  window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
  window.googlefc.callbackQueue.push({
    "CONSENT_MODE_DATA_READY": function () {
      window.__fcCmpLoaded = true;
      if (typeof window.dispatchEvent === "function" && typeof Event === "function") {
        window.dispatchEvent(new Event("fc:consent-mode-ready"));
      }
    }
  });

  if (!document.querySelector('script[src*="fundingchoicesmessages.google.com"]')) {
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://fundingchoicesmessages.google.com/i/pub-7201974268016404?ers=1";
    document.head.appendChild(script);
  }

  // Optional, opt-in browser notifications (banner only; no automatic permission prompt).
  if (!document.querySelector('script[src*="/assets/fc-push.js"]')) {
    var push = document.createElement("script");
    push.defer = true;
    push.src = "/assets/fc-push.js?v=20261210";
    document.head.appendChild(push);
  }
})();
