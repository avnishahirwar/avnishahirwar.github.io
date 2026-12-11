(() => {
  "use strict";
  const COUNTRY_KEY = "fc-preferred-country";
  const SOURCE_KEY = "fc-country-source";
  const MANUAL_KEY = "fc-country-user-selected";
  const ENDPOINT = "https://geo.friendlycalculator.in/country";
  let locationContext = null;
  const ISO_COUNTRIES = new Set("AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW XK".split(" "));
  const COUNTRY_HUBS = {
    AU:"/au/", BD:"/international/bangladesh/", BR:"/international/brazil/",
    CA:"/ca/", DE:"/international/germany/", IN:"/in/",
    ID:"/international/indonesia/", MX:"/international/mexico/",
    SA:"/international/saudi-arabia/", SG:"/international/singapore/",
    ES:"/international/spain/", AE:"/international/uae/", GB:"/uk/", US:"/us/"
  };
  const get = (key) => { try { return localStorage.getItem(key) || ""; } catch (_) { return ""; } };
  const set = (key, value) => { try { localStorage.setItem(key, value); } catch (_) {} };
  const valid = (code) => typeof code === "string" && ISO_COUNTRIES.has(code.toUpperCase());
  function nameFor(code) {
    try { return new Intl.DisplayNames(["en"], { type: "region" }).of(code) || code; }
    catch (_) { return code; }
  }
  function linkFor(code) {
    if (code === "CN") {
      const language = (get("fc-language-preference") || document.documentElement.lang || "").toLowerCase().split("-")[0];
      return language === "zh" ? "/zh/international/china/" : "/international/china/";
    }
    return COUNTRY_HUBS[code] || "/international/countries/?country=" + encodeURIComponent(code);
  }
  function addCountryOptions() {
    const select = document.getElementById("fc-country-select");
    if (select) {
      const existing = new Set(Array.from(select.options).map(option => option.value));
      ISO_COUNTRIES.forEach(code => {
        if (existing.has(code)) return;
        const option = document.createElement("option");
        option.value = code;
        option.textContent = nameFor(code);
        select.appendChild(option);
      });
    }
    const combined = document.getElementById("fc-country-format-display");
    if (combined) {
      const existing = new Set(Array.from(combined.options).map(option => (option.value.split("|")[0] || "").toUpperCase()));
      const locale = window.FCLocale?.getLocale?.() || "en-US";
      ISO_COUNTRIES.forEach(code => {
        if (existing.has(code)) return;
        const option = document.createElement("option");
        option.value = code + "|" + locale;
        option.textContent = nameFor(code) + " · " + locale;
        combined.appendChild(option);
      });
    }
  }
  function renderBanner(code) {
    if (!document.body) {
      document.addEventListener("DOMContentLoaded", () => renderBanner(code), { once: true });
      return;
    }
    let banner = document.getElementById("fc-country-edition-banner");
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "fc-country-edition-banner";
      banner.className = "fc-country-edition-banner";
      banner.setAttribute("aria-label", "Country-specific calculator edition");
      const message = document.createElement("span");
      message.className = "fc-country-edition-message";
      const link = document.createElement("a");
      link.className = "fc-country-edition-link";
      banner.append(message, link);
      const style = document.createElement("style");
      style.id = "fc-country-edition-style";
      style.textContent = ".fc-country-edition-banner{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 12px;padding:8px 4%;background:#f3f6f8;border-bottom:1px solid #d9e0e6;color:#304253;font:600 .86rem/1.4 system-ui,sans-serif;text-align:center}.fc-country-edition-banner a{color:#174d72;font-weight:800;text-decoration:underline}.fc-country-edition-banner[hidden]{display:none}";
      document.head.appendChild(style);
      const header = document.querySelector("header.fc-global-header");
      if (header) header.insertAdjacentElement("afterend", banner);
      else document.body.insertBefore(banner, document.body.firstChild);
    }
    if (!code || !valid(code)) { banner.hidden = true; return; }
    const place = locationContext ? [locationContext.city, locationContext.region].filter(Boolean).join(", ") : "";
    banner.querySelector(".fc-country-edition-message").textContent = "Country edition detected: " + nameFor(code) + (place ? " · " + place : "") + ".";
    const link = banner.querySelector(".fc-country-edition-link");
    link.textContent = "Explore " + nameFor(code) + " tools";
    link.href = linkFor(code);
    banner.hidden = false;
  }
  function announce(code, source) {
    const validCode = code && valid(code) ? code.toUpperCase() : null;
    if (validCode) {
      document.documentElement.dataset.fcCountry = validCode;
      const countrySelect = document.getElementById("fc-country-select");
      if (countrySelect) countrySelect.value = validCode;
    } else delete document.documentElement.dataset.fcCountry;
    let contentScope = document.getElementById("fc-country-content-scope");
    if (!contentScope) {
      contentScope = document.createElement("style");
      contentScope.id = "fc-country-content-scope";
      document.head.appendChild(contentScope);
    }
    tagCountryLinks();
    const scopeCountry = activeCountry();
    const scopeRules = [];
    if (scopeCountry && scopeCountry !== "IN") scopeRules.push('[data-region="in"],.fc-india-only{display:none!important}');
    if (scopeCountry) scopeRules.push('[data-fc-country]:not([data-fc-country="' + scopeCountry + '"]){display:none!important}');
    contentScope.textContent = scopeRules.join("\n");
    renderBanner(code);
    window.dispatchEvent(new CustomEvent("fc:country-detected", {
      detail: { countryCode: code || null, source: source || "unknown" }
    }));
  }
  function browserFallback() {
    // Prefer a small list of reliable time-zone signals before the browser's
    // language region, which may reflect a language preference rather than
    // the visitor's actual country.
    try {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      const reliableZones = {
        "Asia/Kolkata":"IN", "Asia/Calcutta":"IN", "Asia/Shanghai":"CN",
        "Asia/Dubai":"AE", "Asia/Tokyo":"JP", "Asia/Singapore":"SG",
        "Europe/London":"GB", "Europe/Paris":"FR", "Europe/Berlin":"DE",
        "America/New_York":"US", "America/Chicago":"US", "America/Denver":"US",
        "America/Los_Angeles":"US", "America/Toronto":"CA", "Australia/Sydney":"AU"
      };
      if (reliableZones[zone]) return reliableZones[zone];
    } catch (_) {}
    try {
      const locale = (navigator.languages?.[0] || navigator.language || "").toUpperCase();
      const match = locale.match(/-([A-Z]{2})(?:-|$)/);
      if (match && valid(match[1])) return match[1];
    } catch (_) {}
    return null;
  }

  function markManual(code) {
    if (!valid(code)) return;
    code = code.toUpperCase();
    set(COUNTRY_KEY, code);
    set(MANUAL_KEY, "1");
    set(SOURCE_KEY, "manual");
    if (window.FCLocale?.setCountry) window.FCLocale.setCountry(code);
    announce(code, "manual");
  }

  addCountryOptions();
  const countrySelect = document.getElementById("fc-country-select");
  if (countrySelect) countrySelect.addEventListener("change", () => markManual(countrySelect.value));

  const savedCountry = get(COUNTRY_KEY).toUpperCase();
  const savedSource = get(SOURCE_KEY);
  const manual = get(MANUAL_KEY) === "1" || (valid(savedCountry) && savedSource !== "auto");
  function countryForUrl(url) {
    var path = '';
    try { path = new URL(url, location.origin || 'https://friendlycalculator.in').pathname.toLowerCase(); }
    catch (_) { path = String(url || '').toLowerCase().split(/[?#]/)[0]; }
    var rules = [
      ['CA', [/^\/ca\//, /^\/international\/canada(?:\/|[-/])/, /^\/calculators\/(?:canada-gst-hst|gst-qst-calculator-canada)/]],
      ['IN', [/^\/(?:in|india-tools)\//, /^\/international\/india(?:\/|[-/])/, /^\/calculator\/tax\.html$/, /^\/calculator\/indian-ca-tax-calculators\.html$/, /^\/calculator\/(?:india|indian|bhopal)-/, /^\/research\/india-/, /^\/news\/(?:india-|rbi-|upi-)/,
        /^\/calculators\/(?:deduction-optimizer-inr|crore-to-lakh|crypto-tax-india|ctc-salary|daan-deduction|epf-pf|fd-calculator|floating-loan-reset|gratuity|gst-|hra-|income-tax-calculator\.html|income-tax-advance-installment|insurance-surrender-value|land-record-circle|mutual-fund-overlap|nps-|number-to-words-indian|ppf-|india-property-tax|rd-|stamp-duty-registration|tax-harvesting|salary-breakup|tds-)/,
        /^\/blog\/(?:gst-|hra-|tds-|ppf-|epf-|new-vs-old-tax-regime|old-vs-new-tax-regime|income-tax-|india-)/]],
      ['US', [/^\/us\//, /^\/international\/us(?:\/|[-/])/, /^\/calculators\/(?:401k|rmd-calculator|california-(?:stimulus|overtime|sales-tax|tax)-)/, /^\/blog\/us-/]],
      ['GB', [/^\/uk\//, /^\/international\/uk(?:\/|[-/])/, /^\/calculators\/(?:capital-gains-tax-uk|national-insurance-calculator|uk-(?:coin-weight|stamp-duty))/, /^\/blog\/uk-/]],
      ['CN', [/^\/international\/china(?:\/|[-/])/, /^\/zh\/international\/china(?:\/|[-/])/]],
      ['AU', [/^\/au\//, /^\/international\/australia(?:\/|[-/])/, /^\/calculators\/(?:superannuation|income-tax-cuts-calculator-australia)/]],
      ['PK', [/^\/international\/pakistan(?:\/|[-/])/, /^\/calculators\/(?:gpa-calculator-pakistan|income-tax-calculator-pakistan)/]],
      ['PH', [/^\/international\/philippines(?:\/|[-/])/, /^\/calculators\/income-tax-philippines/]],
      ['AE', [/^\/ae\//, /^\/international\/(?:uae|united-arab-emirates)(?:\/|[-/])/]],
      ['SA', [/^\/sa\//, /^\/international\/saudi(?:-arabia)?(?:\/|[-/])/]],
      ['SG', [/^\/international\/singapore(?:\/|[-/])/]],
      ['BD', [/^\/international\/bangladesh(?:\/|[-/])/]],
      ['BR', [/^\/international\/brazil(?:\/|[-/])/]],
      ['DE', [/^\/international\/germany(?:\/|[-/])/]],
      ['ID', [/^\/international\/indonesia(?:\/|[-/])/]],
      ['MX', [/^\/international\/mexico(?:\/|[-/])/]],
      ['ES', [/^\/international\/spain(?:\/|[-/])/]]
    ];
    for (var i = 0; i < rules.length; i++) {
      for (var j = 0; j < rules[i][1].length; j++) {
        if (rules[i][1][j].test(path)) return rules[i][0];
      }
    }
    return '';
  }

  function activeCountry() {
    return countryForUrl(location.pathname) ||
      (document.documentElement.dataset.fcCountry || "").toUpperCase();
  }

  function tagCountryLinks() {
    document.querySelectorAll("a[href]").forEach(link => {
      if (link.hasAttribute("data-fc-country") && !link.hasAttribute("data-fc-country-auto")) return;
      const inferred = countryForUrl(link.getAttribute("href") || link.href);
      if (inferred) {
        link.setAttribute("data-fc-country", inferred);
        link.setAttribute("data-fc-country-auto", "1");
      } else if (link.hasAttribute("data-fc-country-auto")) {
        link.removeAttribute("data-fc-country");
        link.removeAttribute("data-fc-country-auto");
      }
    });
  }

  window.FCCountryExperience = Object.freeze({
    getCountry: activeCountry,
    countryForUrl: countryForUrl,
    allowsUrl: function (url) {
      var current = activeCountry();
      var pageCountry = countryForUrl(url);
      return !current || !pageCountry || current === pageCountry;
    },
    getLocationContext: function () {
      return locationContext ? Object.assign({}, locationContext) : null;
    }
  });

  if (manual && valid(savedCountry)) {
    set(MANUAL_KEY, "1");
    set(SOURCE_KEY, "manual");
    announce(savedCountry, "manual");
    return;
  }

  fetch(ENDPOINT, {
    method: "GET",
    mode: "cors",
    credentials: "omit",
    cache: "no-store",
    headers: { "Accept": "application/json" }
  }).then(response => {
    if (!response.ok) throw new Error("Country lookup unavailable");
    return response.json();
  }).then(data => {
    // Re-check after the asynchronous lookup so a manual choice made mid-request wins.
    if (get(MANUAL_KEY) === "1") return;
    const detected = data && valid(data.countryCode) ? data.countryCode.toUpperCase() : null;
    locationContext = detected ? {
      continentCode: typeof data.continentCode === "string" ? data.continentCode : null,
      region: typeof data.region === "string" ? data.region : null,
      regionCode: typeof data.regionCode === "string" ? data.regionCode : null,
      city: typeof data.city === "string" ? data.city : null,
      timezone: typeof data.timezone === "string" ? data.timezone : null,
      asn: Number.isSafeInteger(data.asn) ? data.asn : null,
      asOrganization: typeof data.asOrganization === "string" ? data.asOrganization : null
    } : null;
    const code = detected || browserFallback();
    if (!code || get(MANUAL_KEY) === "1") {
      announce(null, "global-fallback");
      return;
    }
    if (window.FCLocale && typeof window.FCLocale.setCountry === "function") {
      window.FCLocale.setCountry(code);
    }
    set(COUNTRY_KEY, code);
    set(SOURCE_KEY, "auto");
    announce(code, detected ? "cloudflare-edge" : "browser-fallback");
  }).catch(() => {
    if (get(MANUAL_KEY) === "1") return;
    locationContext = null;
    const code = browserFallback();
    if (code) {
      if (window.FCLocale?.setCountry) window.FCLocale.setCountry(code);
      set(COUNTRY_KEY, code);
      set(SOURCE_KEY, "auto");
    } else {
      set(COUNTRY_KEY, "");
      set(SOURCE_KEY, "global");
    }
    announce(code, "browser-fallback");
  });
})();