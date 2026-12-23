(function () {
  'use strict';
  // Adsterra runs only on the canonical homepage.
  if (window.location.hostname !== 'friendlycalculator.in' || window.location.pathname !== '/') return;
  var slot = document.getElementById('fc-adsterra-banner');
  if (!slot || slot.dataset.loaded === 'true') return;

  // Funding Choices being downloaded is not the same as the visitor granting
  // permission to this separate ad vendor. A trusted CMP/vendor adapter must
  // set this flag only after it has verified the visitor's Adsterra consent.
  // No vendor ID or consent signal is inferred from timezone or CMP load state.
  slot.hidden = true;
  function hasVendorConsent() {
    return window.__fcCmpLoaded === true && window.__fcAdsterraConsent === true;
  }
  function load() {
    if (!hasVendorConsent() || slot.dataset.loaded === 'true') return;
    slot.dataset.loaded = 'true';
    slot.hidden = false;
    window.atOptions = {
      key: 'a0735e9f445f28fdccbf6e4b00df3b3e',
      format: 'iframe',
      height: 250,
      width: 300,
      params: {}
    };
    var script = document.createElement('script');
    script.async = true;
    script.setAttribute('data-cfasync', 'false');
    script.src = 'https://bauval.org/22/a0735e9f445f28fdccbf6e4b00df3b3e';
    slot.appendChild(script);
  }
  function revoke() {
    window.__fcAdsterraConsent = false;
    if (typeof slot.replaceChildren === 'function') slot.replaceChildren();
    slot.dataset.loaded = 'false';
    slot.hidden = true;
    if (window.atOptions && window.atOptions.key === 'a0735e9f445f28fdccbf6e4b00df3b3e') {
      try { delete window.atOptions; } catch (e) { window.atOptions = undefined; }
    }
  }

  if (window.__fcCmpLoaded === true) load();
  window.addEventListener('fc:cmp-ready', load);
  window.addEventListener('fc:adsterra-consent-granted', load);
  window.addEventListener('fc:adsterra-consent-revoked', revoke);
})();
