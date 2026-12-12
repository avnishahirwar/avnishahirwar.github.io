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

  const api = Object.freeze({ calculateCustomerMetrics, currencies: Object.freeze([...CURRENCIES]) });
  root.FCCustomerMetrics = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
