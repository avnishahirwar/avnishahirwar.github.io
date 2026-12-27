(function (root, factory) {
  const api = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.FCUKRegionalPropertyTax = api;
})(typeof window !== "undefined" ? window : null, function (root) {
  "use strict";

  function progressiveTax(price, bands) {
    const amount = Number(price);
    if (!Number.isFinite(amount) || amount < 0) throw new RangeError("Enter a valid non-negative property price.");
    let lower = 0;
    let tax = 0;
    const breakdown = [];
    for (const band of bands) {
      const upper = band.upper;
      const taxable = Math.max(0, Math.min(amount, upper) - lower);
      const due = taxable * band.rate;
      if (taxable > 0) breakdown.push({ lower, upper, rate: band.rate, taxable, tax: due });
      tax += due;
      lower = upper;
      if (amount <= upper) break;
    }
    return { tax: Math.round((tax + Number.EPSILON) * 100) / 100, breakdown };
  }

  const SCOTLAND_STANDARD = [
    { upper: 145000, rate: 0 },
    { upper: 250000, rate: 0.02 },
    { upper: 325000, rate: 0.05 },
    { upper: 750000, rate: 0.10 },
    { upper: Infinity, rate: 0.12 }
  ];
  const SCOTLAND_FIRST_TIME = [
    { upper: 175000, rate: 0 },
    { upper: 250000, rate: 0.02 },
    { upper: 325000, rate: 0.05 },
    { upper: 750000, rate: 0.10 },
    { upper: Infinity, rate: 0.12 }
  ];
  const WALES_MAIN = [
    { upper: 225000, rate: 0 },
    { upper: 400000, rate: 0.06 },
    { upper: 750000, rate: 0.075 },
    { upper: 1500000, rate: 0.10 },
    { upper: Infinity, rate: 0.12 }
  ];
  const WALES_HIGHER = [
    { upper: 180000, rate: 0.05 },
    { upper: 250000, rate: 0.085 },
    { upper: 400000, rate: 0.10 },
    { upper: 750000, rate: 0.125 },
    { upper: 1500000, rate: 0.15 },
    { upper: Infinity, rate: 0.17 }
  ];

  function calculateScottishLBTT(price, options) {
    const config = options || {};
    const amount = Number(price);
    const firstTimeBuyer = Boolean(config.firstTimeBuyer);
    const additionalDwelling = Boolean(config.additionalDwelling);
    if (firstTimeBuyer && additionalDwelling) throw new RangeError("First-time buyer relief cannot be combined with the additional dwelling scenario in this simplified estimate.");
    const base = progressiveTax(amount, firstTimeBuyer ? SCOTLAND_FIRST_TIME : SCOTLAND_STANDARD);
    const ads = additionalDwelling && amount >= 40000 ? Math.round(amount * 0.08 * 100) / 100 : 0;
    return {
      price: amount,
      lbtt: base.tax,
      ads,
      total: Math.round((base.tax + ads) * 100) / 100,
      firstTimeBuyer,
      additionalDwelling,
      adsApplied: ads > 0,
      breakdown: base.breakdown,
      assumptions: {
        residential: true,
        firstTimeBuyerNilRateBand: firstTimeBuyer ? 175000 : 145000,
        adsRate: 0.08,
        adsMinimumPrice: 40000
      }
    };
  }

  function calculateWelshLTT(price, options) {
    const config = options || {};
    const amount = Number(price);
    const higherRatesRequested = Boolean(config.additionalDwelling);
    const higherRates = higherRatesRequested && amount >= 40000;
    const result = progressiveTax(amount, higherRates ? WALES_HIGHER : WALES_MAIN);
    return {
      price: amount,
      ltt: result.tax,
      total: result.tax,
      higherRates,
      higherRatesRequested,
      breakdown: result.breakdown,
      assumptions: {
        residential: true,
        higherRateMinimumPrice: 40000,
        rateScheduleEffectiveDate: higherRates ? "11 December 2024" : "10 October 2022",
        replacingMainResidenceMayQualifyForMainRates: true
      }
    };
  }

  function money(value) {
    return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 2 }).format(value);
  }

  function bindCalculator(config) {
    const form = document.getElementById(config.formId);
    if (!form) return;
    const priceInput = document.getElementById(config.priceId);
    const scenarioInput = document.getElementById(config.scenarioId);
    const result = document.getElementById(config.resultId);
    const error = document.getElementById(config.errorId);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      error.textContent = "";
      result.textContent = "";
      try {
        const price = Number(priceInput.value);
        if (!Number.isFinite(price) || price < 0) throw new RangeError("Enter a valid purchase price.");
        const estimate = config.calculate(price, scenarioInput.value);
        result.replaceChildren();
        const heading = document.createElement("h3");
        heading.textContent = config.resultHeading;
        result.appendChild(heading);
        const total = document.createElement("p");
        total.className = "result-total";
        total.textContent = config.totalLabel + ": " + money(estimate.total);
        result.appendChild(total);
        const list = document.createElement("ul");
        config.rows(estimate).forEach(function (row) {
          const item = document.createElement("li");
          item.textContent = row;
          list.appendChild(item);
        });
        result.appendChild(list);
        const note = document.createElement("p");
        note.className = "muted";
        note.textContent = config.note;
        result.appendChild(note);
      } catch (exception) {
        error.textContent = exception && exception.message ? exception.message : "Please check the amount and try again.";
      }
    });
  }

  if (root && root.document) {
    const start = function () {
      bindCalculator({
        formId: "scotland-lbtt-form",
        priceId: "scotland-price",
        scenarioId: "scotland-scenario",
        resultId: "scotland-result",
        errorId: "scotland-error",
        resultHeading: "Estimated Scottish LBTT",
        totalLabel: "Estimated total tax",
        calculate: function (price, scenario) {
          return calculateScottishLBTT(price, { firstTimeBuyer: scenario === "first-time", additionalDwelling: scenario === "additional" });
        },
        rows: function (estimate) {
          return [
            "Residential LBTT: " + money(estimate.lbtt),
            "Additional Dwelling Supplement (ADS): " + money(estimate.ads),
            "First-time buyer nil-rate ceiling: " + money(estimate.assumptions.firstTimeBuyerNilRateBand),
            "ADS rate used where applicable: 8% of the full purchase price (minimum relevant purchase price £40,000)."
          ];
        },
        note: "The estimate excludes linked transactions, non-residential or mixed-use property, lease-rent calculations, reliefs other than the simplified first-time buyer nil-rate band, and ADS repayment or transitional cases."
      });
      bindCalculator({
        formId: "wales-ltt-form",
        priceId: "wales-price",
        scenarioId: "wales-scenario",
        resultId: "wales-result",
        errorId: "wales-error",
        resultHeading: "Estimated Welsh Land Transaction Tax",
        totalLabel: "Estimated LTT",
        calculate: function (price, scenario) {
          return calculateWelshLTT(price, { additionalDwelling: scenario === "additional" });
        },
        rows: function (estimate) {
          return [
            "Rate schedule: " + (estimate.higherRates ? "Higher residential rates" : "Main residential rates"),
            "Purchase price: " + money(estimate.price),
            "Current schedule used: " + estimate.assumptions.rateScheduleEffectiveDate + " effective-date schedule."
          ];
        },
        note: "The estimate excludes non-residential or mixed-use property, linked transactions, lease-rent calculations, multiple dwellings relief, transitional contract rules and individual reliefs. Replacing a main residence may qualify for main rates, subject to the official conditions."
      });
    };
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", start, { once: true });
    else start();
  }

  return { progressiveTax, calculateScottishLBTT, calculateWelshLTT, money };
});
