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
    // Both Top 20 collections and every public country section remain visible worldwide.
    style.textContent = [
      "#top-20-calculators{display:block!important}",
      "#world-top-20-calculators{display:block!important}"
    ].join("\\n");
  }

  window.addEventListener("fc:country-detected", (event) => applyCountry(event.detail && event.detail.countryCode));
  document.addEventListener("DOMContentLoaded", () => {
    applyCountry(document.documentElement.dataset.fcCountry || "");
  }, { once: true });
})();
