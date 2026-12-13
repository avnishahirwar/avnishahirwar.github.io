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
      // Unknown/slow geo must never blank a page. Both collections remain
      // available until a visitor chooses a local preference.
      style.textContent = "";
      return;
    }

    document.documentElement.classList.toggle("fc-in", isIndia);
    document.documentElement.classList.toggle("fc-intl", !isIndia);

    // Detection only prioritizes ordering. It must not hide public tools or
    // country collections, because every visitor is allowed to use them.
    style.textContent = "";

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
