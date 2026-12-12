(() => {
  "use strict";

  const style = document.createElement("style");
  style.id = "fc-geo-style";
  document.head.appendChild(style);

  function applyCountry(country) {
    const code = typeof country === "string" && /^[A-Z]{2}$/.test(country) ? country : "";
    const isIndia = code === "IN";
    document.documentElement.classList.toggle("fc-in", isIndia);
    document.documentElement.classList.toggle("fc-intl", !!code && !isIndia);
    if (code) document.documentElement.dataset.fcCountry = code;
    else delete document.documentElement.dataset.fcCountry;

    const rules = ["#world-top-20-calculators{display:block!important}"];
    rules.push(isIndia
      ? "#top-20-calculators{display:block!important}"
      : "#top-20-calculators{display:none!important}");
    if (code) {
      rules.push('[data-fc-country]:not([data-fc-country-auto]):not([data-fc-country="' + code + '"]){display:none!important}');
    } else {
      rules.push('[data-fc-country]:not([data-fc-country-auto]){display:none!important}');
    }
    style.textContent = rules.join("\n");

    // World Top 20 leads in every edition; India Top 20 follows it only in India.
    const world = document.getElementById("world-top-20-calculators");
    const india = document.getElementById("top-20-calculators");
    if (world && india && world.parentNode && india.parentNode === world.parentNode) {
      world.parentNode.insertBefore(world, india);
    }
  }

  window.addEventListener("fc:country-detected", (event) => {
    applyCountry(event.detail && event.detail.countryCode);
  });

  document.addEventListener("DOMContentLoaded", () => {
    applyCountry(document.documentElement.dataset.fcCountry || "");
  }, { once: true });
})();