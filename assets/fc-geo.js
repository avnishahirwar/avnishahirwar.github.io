(() => {
  "use strict";

  const style = document.createElement("style");
  style.id = "fc-geo-style";
  style.textContent = "#top-20-calculators,#world-top-20-calculators,[data-fc-country]:not([data-fc-country-auto]){display:none!important}";
  document.head.appendChild(style);

  function applyCountry(country) {
    const isIndia = country === "IN";
    const isKnown = typeof country === "string" && /^[A-Z]{2}$/.test(country);
    document.documentElement.classList.toggle("fc-in", isIndia);
    document.documentElement.classList.toggle("fc-intl", !isIndia);
    const rules = [];
    if (isIndia) {
      rules.push("#top-20-calculators{display:block!important}");
      rules.push("#world-top-20-calculators{display:none!important}");
    } else {
      rules.push("#top-20-calculators{display:none!important}");
      rules.push("#world-top-20-calculators{display:block!important}");
    }
    if (isKnown) {
      rules.push('[data-fc-country]:not([data-fc-country-auto]):not([data-fc-country="' + country + '"]){display:none!important}');
    } else {
      rules.push("[data-fc-country]:not([data-fc-country-auto]){display:none!important}");
    }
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