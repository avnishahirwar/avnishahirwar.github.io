(() => {
  "use strict";

  const style = document.createElement("style");
  style.id = "fc-geo-style";
  // Keep public links visible while country preference is being resolved.
  // Only manually scoped regional content may be hidden.
  style.textContent = "[data-fc-country]:not([data-fc-country-auto]){display:none!important}";
  document.head.appendChild(style);

  function applyCountry(country) {
    const isIndia = country === "IN";
    const isKnown = typeof country === "string" && /^[A-Z]{2}$/.test(country);
    document.documentElement.classList.toggle("fc-in", isIndia);
    document.documentElement.classList.toggle("fc-intl", !isIndia);
    const rules = [
      "#world-top-20-calculators{display:block!important}",
      isIndia
        ? "#top-20-calculators{display:block!important}"
        : "#top-20-calculators{display:none!important}"
    ];
    if (isKnown) {
      rules.push('[data-fc-country]:not([data-fc-country-auto]):not([data-fc-country="' + country + '"]){display:none!important}');
    } else {
      rules.push("[data-fc-country]:not([data-fc-country-auto]){display:none!important}");
    }
    style.textContent = rules.join("\n");

    // World Top 20 is always first; India Top 20 follows only for India.
    const world = document.getElementById("world-top-20-calculators");
    const india = document.getElementById("top-20-calculators");
    if (world && india && india.parentNode) india.parentNode.insertBefore(world, india);
  }

  window.addEventListener("fc:country-detected", (event) => {
    applyCountry(event.detail && event.detail.countryCode);
  });

  document.addEventListener("DOMContentLoaded", () => {
    applyCountry(document.documentElement.dataset.fcCountry || "");
  }, { once: true });
})();