(function () {
  'use strict';
  // Adsterra banner placement for the canonical homepage only.
  if (window.location.hostname !== 'friendlycalculator.in' || window.location.pathname !== '/') return;
  var slot = document.getElementById('fc-adsterra-banner');
  if (!slot || slot.dataset.loaded === 'true') return;
  // Wait for the site's published Funding Choices CMP to finish loading.
  // EEA-like visitors are excluded pending a verified vendor-specific consent integration.
  function load() {
    if (window.__fcCmpLoaded !== true || window.__fcCmpEeaLike !== false || slot.dataset.loaded === 'true') return;
    slot.dataset.loaded = 'true';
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
  if (window.__fcCmpLoaded === true) load();
  window.addEventListener('fc:cmp-ready', load, { once: true });
})();
