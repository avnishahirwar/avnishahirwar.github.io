(() => {
  "use strict";

  function applyCountry(country) {
    const code = typeof country === "string" && /^[A-Z]{2}$/.test(country) ? country : "";
    const isIndia = code === "IN";
    document.documentElement.classList.toggle("fc-in", isIndia);
    document.documentElement.classList.toggle("fc-intl", !!code && !isIndia);
    if (code) document.documentElement.dataset.fcCountry = code;
    else delete document.documentElement.dataset.fcCountry;

    // Keep every country-specific and global section visible. Only reorder
    // the local recommendation section; never gate or hide public content.
    const world = document.getElementById("world-top-20-calculators");
    const india = document.getElementById("top-20-calculators");
    if (world && india && india.parentNode) {
      if (isIndia) india.parentNode.insertBefore(india, world);
      else world.parentNode.insertBefore(world, india);
    }
  }

  window.addEventListener("fc:country-detected", (event) => {
    applyCountry(event.detail && event.detail.countryCode);
  });

  document.addEventListener("DOMContentLoaded", () => {
    applyCountry(document.documentElement.dataset.fcCountry || "");
  }, { once: true });
})();
