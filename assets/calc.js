/* Friendly Calculator – shared pure calculation functions (no APIs, 100% client-side) */
(function (global) {
  "use strict";
  const FC = {};

  /* ---------- Loans & Investment ---------- */
  FC.emi = function (P, annualRate, months) {
    const r = annualRate / 12 / 100;
    if (months <= 0) return 0;
    if (r === 0) return P / months;
    const x = Math.pow(1 + r, months);
    return P * r * x / (x - 1);
  };

  FC.sipFV = function (monthly, annualRate, years, stepUpPct) {
    const i = annualRate / 12 / 100;
    const months = Math.round(years * 12);
    const s = (stepUpPct || 0) / 100;
    let fv = 0, m = monthly, invested = 0;
    for (let y = 0; y < Math.ceil(years); y++) {
      const monthsThisYear = Math.min(12, months - y * 12);
      if (monthsThisYear <= 0) break;
      for (let k = 1; k <= monthsThisYear; k++) {
        fv = (fv + m) * (1 + i);
        invested += m;
      }
      m = m * (1 + s);
    }
    return { fv: fv, invested: invested };
  };

  FC.gst = function (amount, rate, isInclusive) {
    let net, tax;
    if (isInclusive) { net = amount / (1 + rate / 100); tax = amount - net; }
    else { net = amount; tax = amount * rate / 100; }
    return { net: net, tax: tax, gross: net + tax, cgst: tax / 2, sgst: tax / 2 };
  };

  /* New-regime slab tax, FY 2025-26 (AY 2026-27): 0-4L nil, 4-8L 5%, 8-12L 10%,
     12-16L 15%, 16-20L 20%, 20-24L 25%, >24L 30%. Rebate: taxable <= 12L -> nil,
     with marginal relief above 12L. Cess 4% extra. */
  FC.SLABS_NEW = [[400000,0],[800000,5],[1200000,10],[1600000,15],[2000000,20],[2400000,25],[Infinity,30]];
  FC.incomeTaxNew = function (taxable, slabArr) {
    const slabs = slabArr || FC.SLABS_NEW;
    let tax = 0, lo = 0;
    for (const [hi, pct] of slabs) {
      if (taxable > lo) tax += (Math.min(taxable, hi) - lo) * pct / 100;
      lo = hi;
      if (taxable <= hi) break;
    }
    let rebate = false;
    if (taxable <= 1200000) { tax = 0; rebate = true; }
    else {
      /* Marginal relief: tax can never exceed income above Rs 12 lakh */
      const cap = taxable - 1200000;
      if (cap < tax) { tax = cap; rebate = true; }
    }
    const cess = tax * 0.04;
    return { tax: tax, cess: cess, total: tax + cess, rebateApplied: rebate };
  };

  FC.fdMaturity = function (P, annualRate, years, compPerYear) {
    const n = compPerYear || 4;
    return P * Math.pow(1 + annualRate / 100 / n, n * years);
  };

  FC.rdMaturity = function (monthly, annualRate, months) {
    const i = annualRate / 400;               // quarterly rate
    const q = Math.round(months / 3);
    if (i === 0) return monthly * months;
    return monthly * ((Math.pow(1 + i, q) - 1) / (1 - Math.pow(1 + i, -1 / 3)));
  };

  FC.ppfMaturity = function (yearly, annualRate, years) {
    const r = annualRate / 100;
    return yearly * ((Math.pow(1 + r, years) - 1) / r) * (1 + r);
  };

  FC.gratuity = function (basicPlusDA, years) {
    return (15 / 26) * basicPlusDA * Math.floor(years);
  };

  FC.cagr = function (start, end, years) {
    if (start <= 0 || years <= 0) return 0;
    return (Math.pow(end / start, 1 / years) - 1) * 100;
  };

  FC.simpleInterest = function (P, rate, years) { return P * rate / 100 * years; };
  FC.compoundInterest = function (P, rate, years, compPerYear) {
    const n = compPerYear || 1;
    return P * Math.pow(1 + rate / 100 / n, n * years);
  };

  /* Eligibility: 50% FOIR minus existing EMIs -> max loan for given tenure */
  FC.maxEligibleLoan = function (monthlyIncome, monthlyObligations, annualRate, years) {
    const capacity = Math.max(0, monthlyIncome * 0.5 - monthlyObligations);
    const r = annualRate / 12 / 100, n = Math.round(years * 12);
    if (capacity <= 0) return { capacity: 0, loan: 0 };
    const loan = r === 0 ? capacity * n : capacity * (1 - Math.pow(1 + r, -n)) / r;
    return { capacity: capacity, loan: loan };
  };

  FC.electricityBill = function (units, slabs, fixedCharge) {
    let rem = units, cost = 0, lo = 0, rows = [];
    for (const [hi, rate] of slabs) {
      if (rem <= 0) break;
      const u = Math.min(rem, hi - lo);
      cost += u * rate;
      rows.push([lo + 1 + "–" + (isFinite(hi) ? hi : "+") + " × ₹" + rate, u * rate]);
      rem -= u; lo = hi;
    }
    return { energy: cost, fixed: fixedCharge || 0, total: cost + (fixedCharge || 0), rows: rows };
  };

  /* ---------- Health & Everyday ---------- */
  FC.bmi = function (kg, cm) {
    const m = cm / 100;
    return kg / (m * m);
  };
  FC.bmiCategory = function (b) {
    if (b < 18.5) return ["underweight", "कम वज़न"];
    if (b < 25) return ["normal", "सामान्य"];
    if (b < 30) return ["overweight", "अधिक वज़न"];
    return ["obese", "मोटापा"];
  };

  FC.ageDetail = function (dob, on) {
    on = on || new Date();
    let y = on.getFullYear() - dob.getFullYear();
    let m = on.getMonth() - dob.getMonth();
    let d = on.getDate() - dob.getDate();
    if (d < 0) { m--; d += new Date(on.getFullYear(), on.getMonth(), 0).getDate(); }
    if (m < 0) { y--; m += 12; }
    const days = Math.floor((on - dob) / 86400000);
    return { years: y, months: m, days: d, totalDays: days, nextBirthdayDays: (() => {
      let nb = new Date(on.getFullYear(), dob.getMonth(), dob.getDate());
      if (nb <= on) nb = new Date(on.getFullYear() + 1, dob.getMonth(), dob.getDate());
      return Math.ceil((nb - on) / 86400000);
    })() };
  };

  FC.pctOf = function (x, of) { return x / 100 * of; };
  FC.isWhatPct = function (part, whole) { return whole === 0 ? 0 : part / whole * 100; };

  FC.discount = function (mrp, pctOff, extraPct) {
    const d1 = mrp * pctOff / 100;
    const p1 = mrp - d1;
    const d2 = p1 * (extraPct || 0) / 100;
    return { final: p1 - d2, saved: d1 + d2 };
  };

  FC.tip = function (bill, pct, people) {
    const tip = bill * pct / 100;
    const total = bill + tip;
    return { tip: tip, total: total, perPerson: total / (people || 1) };
  };

  FC.fuelCost = function (distance, mileage, price, people) {
    const cost = distance / mileage * price;
    return { fuel: distance / mileage, cost: cost, perPerson: cost / (people || 1) };
  };

  FC.dateDiff = function (d1, d2) {
    let a = new Date(d1), b = new Date(d2);
    if (a > b) { const t = a; a = b; b = t; }
    const ms = b - a;
    const days = Math.floor(ms / 86400000);
    let y = 0, rem = days;
    const tryY = Math.floor(days / 365.25);
    const anchor = new Date(a.getTime());
    anchor.setFullYear(anchor.getFullYear() + tryY);
    if (anchor <= b) { y = tryY; rem = Math.floor((b - anchor) / 86400000); }
    return { days: days, weeks: Math.floor(days / 7), years: y, remDays: rem, hours: Math.floor(ms / 3600000) };
  };

  /* ---------- Technology utilities ---------- */
  FC.b64encode = function (s) { return btoa(unescape(encodeURIComponent(s))); };
  FC.b64decode = function (s) { return decodeURIComponent(escape(atob(s.trim()))); };
  FC.urlEncode = function (s) { return encodeURIComponent(s); };
  FC.urlDecode = function (s) { try { return decodeURIComponent(s.replace(/\+/g, " ")); } catch (e) { return "⚠ Invalid input"; } };

  FC.textStats = function (s) {
    const words = s.trim() ? s.trim().split(/\s+/).length : 0;
    const sent = (s.match(/[.!?।]+/g) || []).length;
    return { chars: s.length, charsNoSpace: s.replace(/\s/g, "").length, words: words, sentences: sent,
             lines: s ? s.split(/\n/).length : 0, readMin: Math.ceil(words / 200) };
  };

  FC.caseConvert = function (s) {
    const title = s.toLowerCase().replace(/(^|\s|[-_(["'])\S/g, c => c.toUpperCase());
    return {
      upper: s.toUpperCase(), lower: s.toLowerCase(),
      title: title.replace(/[-_(["']]/g, ""),
      sentence: s.toLowerCase().replace(/(^\s*\w|[.!?।]\s+\w)/g, c => c.toUpperCase()),
      camel: s.toLowerCase().split(/[\s_-]+/).filter(Boolean).map((w, i) => i ? w[0].toUpperCase() + w.slice(1) : w).join(""),
      snake: s.trim().toLowerCase().split(/[\s\-]+/).filter(Boolean).join("_"),
      kebab: s.trim().toLowerCase().split(/[\s_]+/).filter(Boolean).join("-")
    };
  };

  FC.hexToRgb = function (hex) {
    hex = hex.replace("#", "").trim();
    if (hex.length === 3) hex = hex.split("").map(c => c + c).join("");
    if (!/^[0-9a-fA-F]{6}$/.test(hex)) return null;
    return { r: parseInt(hex.slice(0, 2), 16), g: parseInt(hex.slice(2, 4), 16), b: parseInt(hex.slice(4, 6), 16) };
  };
  FC.rgbToHsl = function (r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (d) {
      s = l > .5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0));
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
  };

  FC.LENGTH = { m:1, km:1000, cm:0.01, mm:0.001, mi:1609.344, yd:0.9144, ft:0.3048, in:0.0254 };
  FC.WEIGHT = { kg:1, g:0.001, mg:0.000001, t:1000, lb:0.45359237, oz:0.028349523 };
  FC.DATA = { B:1, KB:1024, MB:1024**2, GB:1024**3, TB:1024**4 };
  FC.convert = function (v, from, to, table) {
    if (!(from in table) || !(to in table)) return NaN;
    return v * table[from] / table[to];
  };
  FC.tempConvert = function (v, from, to) {
    let c = from === "C" ? v : from === "F" ? (v - 32) * 5 / 9 : v - 273.15;
    return to === "C" ? c : to === "F" ? c * 9 / 5 + 32 : c + 273.15;
  };

  FC.password = function (len, sets) {
    const pools = { lower:"abcdefghijkmnopqrstuvwxyz", upper:"ABCDEFGHJKLMNPQRSTUVWXYZ",
                    num:"23456789", sym:"!@#$%^&*-_=+?" };
    let chars = "", out = "";
    for (const k of sets) if (pools[k]) chars += pools[k];
    if (!chars) chars = pools.lower;
    const buf = new Uint32Array(len);
    (global.crypto || {}).getRandomValues ? crypto.getRandomValues(buf)
      : buf.forEach((_, i) => buf[i] = Math.floor(Math.random() * 4294967296));
    for (let i = 0; i < len; i++) out += chars[buf[i] % chars.length];
    return out;
  };

  FC.sha256hex = async function (text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  };

  global.FC = FC;
  if (typeof module !== "undefined" && module.exports) module.exports = FC;
})(typeof window !== "undefined" ? window : globalThis);
