(() => {
  "use strict";

  const style = document.createElement("style");
  style.id = "fc-geo-style";
  document.head.appendChild(style);

  function applyCountry(country) {
    const code = typeof country === "string" ? country.toUpperCase() : "";
    const isKnown = /^[A-Z]{2}$/.test(code);
    const isIndia = code === "IN";

    if (!isKnown) {
      document.documentElement.classList.remove("fc-in", "fc-intl");
      style.textContent = "#top-20-calculators,#world-top-20-calculators{display:block!important}";
      return;
    }

    document.documentElement.classList.toggle("fc-in", isIndia);
    document.documentElement.classList.toggle("fc-intl", !isIndia);

    const rules = isIndia
      ? [
          "#top-20-calculators{display:block!important}",
          "#world-top-20-calculators{display:none!important}"
        ]
      : [
          "#top-20-calculators{display:none!important}",
          "#world-top-20-calculators{display:block!important}"
        ];
    // Never match <html>/<body> (they carry data-fc-country as state) and never hide auto-tagged navigation links.
    rules.push('body [data-fc-country]:not([data-fc-country-auto]):not([data-fc-country="' + code + '"]){display:none!important}');
    style.textContent = rules.join("\n");

    if (!isIndia) {
      const world = document.getElementById("world-top-20-calculators");
      const india = document.getElementById("top-20-calculators");
      if (world && india && india.parentNode) india.parentNode.insertBefore(world, india);
    }
  }

  window.addEventListener("fc:country-detected", (event) => {
    applyCountry(event.detail && event.detail.countryCode);
  });

  document.addEventListener("DOMContentLoaded", () => {
    applyCountry(document.documentElement.dataset.fcCountry || "");
  }, { once: true });
})();