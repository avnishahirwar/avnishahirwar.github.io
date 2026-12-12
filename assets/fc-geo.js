(() => {
  "use strict";
  const style = document.createElement("style");
  style.id = "fc-geo-style";
  document.head.appendChild(style);
  function applyCountry(country) {
    const code = typeof country === "string" ? country.toUpperCase() : "";
    const isKnown = /^[A-Z]{2}$/.test(code);
    const isIndia = code === "IN";
    document.documentElement.classList.toggle("fc-in", isIndia);
    document.documentElement.classList.toggle("fc-intl", !isIndia);
    // Both curated Top 20 collections stay visible to visitors worldwide.
    const rules = [
      "#top-20-calculators{display:block!important}",
      "#world-top-20-calculators{display:block!important}"
    ];
    // Hide only manually scoped regional content, never auto-tagged public links.
    if (isKnown) {
      rules.push('[data-fc-country]:not([data-fc-country-auto]):not([data-fc-country="' + code + '"]){display:none!important}');
    } else {
      rules.push("[data-fc-country]:not([data-fc-country-auto]){display:none!important}");
    }
    style.textContent = rules.join("\n");
  }
  window.addEventListener("fc:country-detected", (event) => applyCountry(event.detail && event.detail.countryCode));
  document.addEventListener("DOMContentLoaded", () => {
    applyCountry(document.documentElement.dataset.fcCountry || "");
  }, { once: true });
})();