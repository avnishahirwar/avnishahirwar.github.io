(() => {
  "use strict";

  function applyCountry(country) {
    const code = typeof country === "string" && /^[A-Z]{2}$/.test(country) ? country : "";
    const isIndia = code === "IN";
    document.documentElement.classList.toggle("fc-in", isIndia);
    document.documentElement.classList.toggle("fc-intl", !!code && !isIndia);
    if (code) document.documentElement.dataset.fcCountry = code;
    else delete document.documentElement.dataset.fcCountry;

    // The country changes locale defaults only. Both India and worldwide
    // homepage collections stay visible in the same order for every visitor.
  }

  window.addEventListener("fc:country-detected", (event) => {
    applyCountry(event.detail && event.detail.countryCode);
  });

  document.addEventListener("DOMContentLoaded", () => {
    applyCountry(document.documentElement.dataset.fcCountry || "");
  }, { once: true });
})();
