/*!
 * Friendly Calculator - Google-certified CMP loader (Funding Choices)
 * Sets Consent Mode v2 defaults before any ad or analytics request and
 * loads Google's Privacy & Messaging widget; the active TCF message/version is managed by Google, not this loader.
 */
(function () {
  "use strict";
  if (window.__fcCmpStarted) return;
  window.__fcCmpStarted = true;
  // This remains false until the published Funding Choices script has loaded.
  // Ad code must not treat loader initialization as proof that the CMP is ready.
  window.__fcCmpLoaded = false;

  window.dataLayer = window.dataLayer || [];
  var gtag = function () { window.dataLayer.push(arguments); };
  window.gtag = window.gtag || gtag;

  // Consent Mode v2 defaults.
  // Advertising storage, user data and ad personalisation stay DENIED until
  // the published Funding Choices message records a choice. Analytics keeps
  // the existing region-aware behaviour, but no ad is authorised by default.
  var tz = "";
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch (e) { tz = ""; }
  var eeaLike = tz.indexOf("Europe/") === 0 || tz === "Atlantic/Canary" || tz === "Atlantic/Reykjavik";
  // EEA-like browsers must never bypass the published consent message. In
  // other regions the ad gate may use a conservative non-personalised
  // fallback if the CMP endpoint is temporarily unavailable.
  window.__fcCmpEeaLike = eeaLike;
  var denied = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied", personalization_storage: "denied" };
  var grantedAnalytics = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted", personalization_storage: "granted" };
  gtag("consent", "default", Object.assign({}, eeaLike ? denied : grantedAnalytics, {
    functionality_storage: "granted",
    security_storage: "granted",
    wait_for_update: 500
  }));


  if (!document.querySelector('script[src*="fundingchoicesmessages.google.com"]')) {
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://fundingchoicesmessages.google.com/i/pub-7201974268016404?ers=1";
    script.onload = function () {
      window.__fcCmpLoaded = true;
      window.dispatchEvent(new Event("fc:cmp-ready"));
    };
    script.onerror = function () {
      window.__fcCmpLoaded = false;
      window.__fcCmpFailed = true;
      window.dispatchEvent(new Event("fc:cmp-error"));
    };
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
