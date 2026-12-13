(function (root) {
  "use strict";

  const CURRENCIES = new Set(["INR", "USD", "GBP", "EUR", "AED", "AUD", "CAD", "SGD", "PKR", "BDT"]);

  function numberValue(value, name, min, max) {
    if (value === "" || value === null || value === undefined) {
      throw new RangeError(name + " is required.");
    }
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed < min || (max !== undefined && parsed > max)) {
      throw new RangeError(name + " must be a finite number between " + min + " and " + (max === undefined ? "the allowed maximum" : max) + ".");
    }
    return parsed;
  }

  function countValue(value, name) {
    const parsed = numberValue(value, name, 0);
    if (!Number.isSafeInteger(parsed)) {
      throw new RangeError(name + " must be a whole-number customer count.");
    }
    return parsed;
  }

  function round(value, digits) {
    if (value === null || !Number.isFinite(value)) return null;
    const scale = 10 ** digits;
    return Math.round((value + Number.EPSILON) * scale) / scale;
  }

  function calculateCustomerMetrics(input) {
    if (!input || typeof input !== "object") {
      throw new TypeError("Customer metrics inputs are required.");
    }

    const currency = String(input.currency || "INR").toUpperCase();
    if (!CURRENCIES.has(currency)) {
      throw new RangeError("Choose a supported reporting currency.");
    }

    const marketingSpend = numberValue(input.marketingSpend, "Marketing spend", 0);
    const salesSpend = numberValue(input.salesSpend, "Sales spend", 0);
    const otherAcquisitionSpend = numberValue(input.otherAcquisitionSpend, "Other acquisition spend", 0);
    const acquiredCustomers = countValue(input.acquiredCustomers, "New customers acquired");
    const periodRevenue = numberValue(input.periodRevenue, "Revenue during reporting period", 0);
    const periodMonths = numberValue(input.periodMonths, "Reporting period (months)", 0.01, 120);
    const customersAtStart = countValue(input.customersAtStart, "Customers at start of period");
    const customersAtEnd = countValue(input.customersAtEnd, "Customers at end of period");
    const newCustomersStillActive = countValue(input.newCustomersStillActive, "New customers still active at period end");
    const grossMarginPercent = numberValue(input.grossMarginPercent, "Gross margin", 0, 100);
    const customerLifespanMonths = numberValue(input.customerLifespanMonths, "Average customer lifespan (months)", 0.01, 600);

    if (newCustomersStillActive > customersAtEnd) {
      throw new RangeError("New customers still active cannot exceed total customers at period end.");
    }

    if (newCustomersStillActive > acquiredCustomers) {
      throw new RangeError("New customers still active cannot exceed new customers acquired during the period.");
    }

    const retainedStartingCustomers = customersAtEnd - newCustomersStillActive;
    if (retainedStartingCustomers > customersAtStart) {
      throw new RangeError("Retained starting customers cannot exceed customers at the start of the period. Check the period counts.");
    }

    const totalAcquisitionSpend = marketingSpend + salesSpend + otherAcquisitionSpend;
    const averageCustomers = (customersAtStart + customersAtEnd) / 2;
    const customerAcquisitionCost = acquiredCustomers > 0
      ? totalAcquisitionSpend / acquiredCustomers
      : null;
    const monthlyRevenuePerCustomer = averageCustomers > 0
      ? periodRevenue / periodMonths / averageCustomers
      : null;
    const monthlyGrossProfitPerCustomer = monthlyRevenuePerCustomer === null
      ? null
      : monthlyRevenuePerCustomer * grossMarginPercent / 100;
    const customerLifetimeValue = monthlyGrossProfitPerCustomer === null
      ? null
      : monthlyGrossProfitPerCustomer * customerLifespanMonths;
    const ltvCacRatio = customerLifetimeValue !== null && customerAcquisitionCost > 0
      ? customerLifetimeValue / customerAcquisitionCost
      : null;
    const cacPaybackMonths = monthlyGrossProfitPerCustomer > 0 && customerAcquisitionCost !== null
      ? customerAcquisitionCost / monthlyGrossProfitPerCustomer
      : null;
    const retentionRatePercent = customersAtStart > 0
      ? retainedStartingCustomers / customersAtStart * 100
      : null;
    const churnRatePercent = retentionRatePercent === null
      ? null
      : 100 - retentionRatePercent;

    return Object.freeze({
      currency,
      totalAcquisitionSpend: round(totalAcquisitionSpend, 2),
      customerAcquisitionCost: round(customerAcquisitionCost, 2),
      averageCustomers: round(averageCustomers, 2),
      monthlyRevenuePerCustomer: round(monthlyRevenuePerCustomer, 2),
      monthlyGrossProfitPerCustomer: round(monthlyGrossProfitPerCustomer, 2),
      customerLifetimeValue: round(customerLifetimeValue, 2),
      ltvCacRatio: round(ltvCacRatio, 2),
      cacPaybackMonths: round(cacPaybackMonths, 2),
      retainedStartingCustomers,
      retentionRatePercent: round(retentionRatePercent, 2),
      churnRatePercent: round(churnRatePercent, 2)
    });
  }


  function mountCustomerMetricsForm(documentRef) {
    const doc = documentRef || root.document;
    if (!doc || typeof doc.getElementById !== "function") return false;

    const form = doc.getElementById("customer-metrics-form");
    if (!form || !form.elements || typeof form.addEventListener !== "function") return false;
    if (form.dataset && form.dataset.fcCustomerMetricsMounted === "true") return false;
    if (form.dataset) form.dataset.fcCustomerMetricsMounted = "true";

    const errorNode = doc.getElementById("customer-metrics-error");
    const metricNodes = Array.from(doc.querySelectorAll("[data-metric]"));

    function fieldValue(name) {
      const field = typeof form.elements.namedItem === "function"
        ? form.elements.namedItem(name)
        : null;
      return field ? field.value : "";
    }

    function formatCurrency(value, currency) {
      if (value === null || !Number.isFinite(value)) return "—";
      try {
        return new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency,
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        }).format(value);
      } catch (_) {
        return currency + " " + value.toFixed(2);
      }
    }

    function formatNumber(value) {
      if (value === null || !Number.isFinite(value)) return "—";
      return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value);
    }

    function renderMetrics(result) {
      const display = {
        customerAcquisitionCost: formatCurrency(result.customerAcquisitionCost, result.currency),
        customerLifetimeValue: formatCurrency(result.customerLifetimeValue, result.currency),
        ltvCacRatio: result.ltvCacRatio === null ? "—" : result.ltvCacRatio.toFixed(2) + "×",
        cacPaybackMonths: result.cacPaybackMonths === null ? "—" : result.cacPaybackMonths.toFixed(2) + " months",
        retentionRatePercent: result.retentionRatePercent === null ? "—" : result.retentionRatePercent.toFixed(2) + "%",
        churnRatePercent: result.churnRatePercent === null ? "—" : result.churnRatePercent.toFixed(2) + "%",
        monthlyRevenuePerCustomer: formatCurrency(result.monthlyRevenuePerCustomer, result.currency),
        averageCustomers: formatNumber(result.averageCustomers)
      };

      metricNodes.forEach(node => {
        const key = node.getAttribute("data-metric");
        if (Object.prototype.hasOwnProperty.call(display, key)) {
          node.textContent = display[key];
        }
      });
    }

    function calculateFromForm() {
      try {
        const result = calculateCustomerMetrics({
          currency: fieldValue("currency"),
          marketingSpend: fieldValue("marketingSpend"),
          salesSpend: fieldValue("salesSpend"),
          otherAcquisitionSpend: fieldValue("otherAcquisitionSpend"),
          acquiredCustomers: fieldValue("acquiredCustomers"),
          periodRevenue: fieldValue("periodRevenue"),
          periodMonths: fieldValue("periodMonths"),
          customersAtStart: fieldValue("customersAtStart"),
          customersAtEnd: fieldValue("customersAtEnd"),
          newCustomersStillActive: fieldValue("newCustomersStillActive"),
          grossMarginPercent: fieldValue("grossMarginPercent"),
          customerLifespanMonths: fieldValue("customerLifespanMonths")
        });
        renderMetrics(result);
        if (errorNode) errorNode.textContent = "";
        return result;
      } catch (error) {
        if (errorNode) errorNode.textContent = error && error.message
          ? error.message
          : "Check the entered customer and revenue figures.";
        return null;
      }
    }

    form.addEventListener("submit", event => {
      if (event && typeof event.preventDefault === "function") event.preventDefault();
      calculateFromForm();
    });

    // Render a consistent initial result from the form's default values.
    calculateFromForm();
    return true;
  }

  if (root.document) {
    const start = () => mountCustomerMetricsForm(root.document);
    if (root.document.readyState === "loading") {
      root.document.addEventListener("DOMContentLoaded", start, { once: true });
    } else {
      start();
    }
  }

  const api = Object.freeze({ calculateCustomerMetrics, mountCustomerMetricsForm, currencies: Object.freeze([...CURRENCIES]) });
  root.FCCustomerMetrics = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
