#!/usr/bin/env node
'use strict';

/**
 * Friendly Calculator specialty tools.
 * Pure calculation functions; browser pages call the same functions tested here.
 */
function finite(name, value, min, max) {
  if (value === null || value === undefined || value === '') {
    throw new Error(name + ' is required.');
  }
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) {
    throw new Error(name + ' must be between ' + min + ' and ' + max + '.');
  }
  return n;
}

function optional(name, value, min, max) {
  if (value === null || value === undefined || value === '') return null;
  return finite(name, value, min, max);
}

function calculateSourdoughHydration(input) {
  const flour = finite('Base flour', input.flour, 50, 20000);
  const water = finite('Base water', input.water, 0, 20000);
  const starter = finite('Starter weight', input.starter, 0, 10000);
  const starterHydration = finite('Starter hydration', input.starterHydration, 0, 300);
  const salt = finite('Salt', input.salt, 0, 2000);
  const target = optional('Target hydration', input.targetHydration, 0, 200);

  const starterFlour = starter * 100 / (100 + starterHydration);
  const starterWater = starter * starterHydration / (100 + starterHydration);
  const totalFlour = flour + starterFlour;
  const totalWater = water + starterWater;
  return {
    starterFlour,
    starterWater,
    totalFlour,
    totalWater,
    hydrationPercent: totalWater / totalFlour * 100,
    saltPercent: salt / totalFlour * 100,
    targetHydration: target,
    waterAdjustmentGrams: target === null || target === 0 ? null : totalFlour * target / 100 - totalWater
  };
}

function calculateTaxDeduction(input) {
  const income = finite('Annual income before deductions', input.income, 0, 1e15);
  const marginalRate = finite('Assumed marginal tax rate', input.marginalRate, 0, 100);
  if (!Array.isArray(input.deductions) || input.deductions.length < 1 || input.deductions.length > 12) {
    throw new Error('Enter between 1 and 12 deduction items.');
  }
  const items = input.deductions.map((item, index) => {
    const claimed = finite('Deduction ' + (index + 1), item.claimed, 0, 1e15);
    const cap = optional('Cap for deduction ' + (index + 1), item.cap, 0, 1e15);
    const allowed = cap === null ? claimed : Math.min(claimed, cap);
    return { claimed, cap, allowed, excluded: claimed - allowed };
  });
  const totalClaimed = items.reduce((sum, item) => sum + item.claimed, 0);
  const totalAllowed = items.reduce((sum, item) => sum + item.allowed, 0);
  const usableDeduction = Math.min(income, totalAllowed);
  const taxableIncomeAfter = Math.max(0, income - usableDeduction);
  const estimatedTaxBefore = income * marginalRate / 100;
  const estimatedTaxAfter = taxableIncomeAfter * marginalRate / 100;
  return {
    items, totalClaimed, totalAllowed, usableDeduction,
    deductionAboveIncome: Math.max(0, totalAllowed - usableDeduction),
    taxableIncomeBefore: income, taxableIncomeAfter,
    estimatedTaxBefore, estimatedTaxAfter,
    estimatedTaxSavings: estimatedTaxBefore - estimatedTaxAfter
  };
}

function calculateEvChargingTime(input) {
  const batteryKWh = finite('Usable battery capacity', input.batteryKWh, 1, 5000);
  const startSoc = finite('Starting state of charge', input.startSoc, 0, 100);
  const targetSoc = finite('Target state of charge', input.targetSoc, 0, 100);
  const chargerKw = finite('Charger output power', input.chargerKw, 0.1, 5000);
  const vehicleMaxKw = finite('Vehicle charging acceptance', input.vehicleMaxKw, 0.1, 5000);
  const efficiency = finite('Charging efficiency', input.efficiencyPercent, 50, 100) / 100;
  if (targetSoc <= startSoc) {
    throw new Error('Target state of charge must be higher than the starting state of charge.');
  }
  const batteryEnergyKWh = batteryKWh * (targetSoc - startSoc) / 100;
  const batteryPowerKw = Math.min(chargerKw * efficiency, vehicleMaxKw);
  const hours = batteryEnergyKWh / batteryPowerKw;
  return {
    batteryEnergyKWh,
    gridEnergyKWh: batteryEnergyKWh / efficiency,
    batteryPowerKw,
    hours,
    minutes: hours * 60,
    startSoc,
    targetSoc,
    efficiencyPercent: efficiency * 100
  };
}

function calculateAquariumStocking(input) {
  const waterVolumeL = finite('Net water volume', input.waterVolumeL, 1, 1000000);
  const maxCmPer100L = finite('Species-specific reference limit', input.maxCmPer100L, 0.1, 10000);
  const existingCount = finite('Existing fish count', input.existingCount, 0, 100000);
  const existingAdultLengthCm = finite('Existing adult fish length', input.existingAdultLengthCm, 0, 300);
  const plannedCount = finite('Additional fish count', input.plannedCount, 0, 100000);
  const plannedAdultLengthCm = finite('Planned adult fish length', input.plannedAdultLengthCm, 0, 300);
  if (existingCount > 0 && existingAdultLengthCm <= 0) {
    throw new Error('Enter the average adult length for existing fish.');
  }
  if (plannedCount > 0 && plannedAdultLengthCm <= 0) {
    throw new Error('Enter the expected adult length for the planned fish.');
  }
  const existingTotal = existingCount * existingAdultLengthCm;
  const plannedTotal = plannedCount * plannedAdultLengthCm;
  const totalAdultLengthCm = existingTotal + plannedTotal;
  const referenceCapacityCm = waterVolumeL / 100 * maxCmPer100L;
  const stockingPercent = totalAdultLengthCm / referenceCapacityCm * 100;
  const filterFlowLph = optional('Filter flow', input.filterFlowLph, 0, 1e8);
  const targetTurnoversPerHour = optional('Target filter turnover', input.targetTurnoversPerHour, 0, 100);
  const actualTurnoverPerHour = filterFlowLph !== null && filterFlowLph > 0
    ? filterFlowLph / waterVolumeL : null;
  return {
    existingAdultLengthCm: existingTotal,
    plannedAdultLengthCm: plannedTotal,
    totalAdultLengthCm,
    referenceCapacityCm,
    stockingPercent,
    withinUserLimit: stockingPercent <= 100,
    actualTurnoverPerHour,
    targetTurnoversPerHour,
    meetsTurnoverTarget: actualTurnoverPerHour !== null &&
      targetTurnoversPerHour !== null && targetTurnoversPerHour > 0
      ? actualTurnoverPerHour >= targetTurnoversPerHour : null
  };
}

function calculateSoilHealthFertilizer(input) {
  const ph = finite('Measured soil pH', input.ph, 0, 14);
  const phMin = finite('Crop pH minimum', input.phMin, 0, 14);
  const phMax = finite('Crop pH maximum', input.phMax, 0, 14);
  if (phMin > phMax) throw new Error('Crop pH minimum cannot exceed its maximum.');
  const organicMatterPct = finite('Measured organic matter', input.organicMatterPct, 0, 100);
  const organicMatterTargetPct = finite('Organic matter target', input.organicMatterTargetPct, 0, 100);
  const nutrients = {};
  for (const key of ['N', 'P', 'K']) {
    const measuredPpm = finite(key + ' soil-test value', input['soil' + key + 'Ppm'], 0, 1e12);
    const targetPpm = finite(key + ' soil-test target', input['target' + key + 'Ppm'], 0, 1e12);
    nutrients[key] = {
      measuredPpm, targetPpm,
      status: measuredPpm < targetPpm ? 'below target'
        : measuredPpm > targetPpm ? 'above target' : 'at target'
    };
  }
  const areaM2 = finite('Treated area', input.areaM2, 0, 1e12);
  const areaHa = areaM2 / 10000;
  const rates = {
    N: finite('N application rate', input.nRateKgHa, 0, 1e9),
    P2O5: finite('P2O5 application rate', input.p2o5RateKgHa, 0, 1e9),
    K2O: finite('K2O application rate', input.k2oRateKgHa, 0, 1e9)
  };
  const percentages = {
    N: finite('Fertilizer N percentage', input.fertilizerNPercent, 0, 100),
    P2O5: finite('Fertilizer P2O5 percentage', input.fertilizerP2O5Percent, 0, 100),
    K2O: finite('Fertilizer K2O percentage', input.fertilizerK2OPercent, 0, 100)
  };
  const requiredProduct = {};
  for (const key of Object.keys(rates)) {
    if (rates[key] > 0 && percentages[key] <= 0) {
      throw new Error('The fertilizer label must contain ' + key +
        ' when its target application rate is above zero.');
    }
    requiredProduct[key] = rates[key] > 0
      ? areaHa * rates[key] / (percentages[key] / 100) : 0;
  }
  const productKg = Math.max(requiredProduct.N, requiredProduct.P2O5, requiredProduct.K2O);
  const fertilizer = productKg > 0 ? {
    productKg, areaHa, requiredProduct,
    supply: Object.fromEntries(Object.keys(rates).map(key => {
      const targetKg = rates[key] * areaHa;
      const suppliedKg = productKg * percentages[key] / 100;
      return [key, { targetKg, suppliedKg, differenceKg: suppliedKg - targetKg }];
    }))
  } : null;
  return {
    ph, phMin, phMax,
    phStatus: ph < phMin ? 'below crop range' : ph > phMax ? 'above crop range' : 'within crop range',
    organicMatterPct, organicMatterTargetPct,
    organicMatterStatus: organicMatterPct < organicMatterTargetPct ? 'below target' : 'at or above target',
    nutrients, fertilizer
  };
}

const api = Object.freeze({
  calculateSourdoughHydration,
  calculateTaxDeduction,
  calculateEvChargingTime,
  calculateAquariumStocking,
  calculateSoilHealthFertilizer
});
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.FCSpecialtyCalculators = api;
