'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const calculators=require('../assets/specialty-calculators.js');
const root=path.resolve(__dirname,'..');

test('sourdough hydration includes flour and water carried by starter',()=>{
 const r=calculators.calculateSourdoughHydration({flour:500,water:325,starter:100,starterHydration:100,salt:10,targetHydration:70});
 assert.equal(r.starterFlour,50);
 assert.equal(r.starterWater,50);
 assert.equal(r.totalFlour,550);
 assert.equal(r.totalWater,375);
 assert.ok(Math.abs(r.hydrationPercent-68.18181818)<1e-7);
 assert.ok(Math.abs(r.saltPercent-1.81818181)<1e-7);
 assert.equal(r.waterAdjustmentGrams,10);
});

test('tax deductions apply line caps, income ceiling and the assumed marginal rate',()=>{
 const r=calculators.calculateTaxDeduction({income:800000,marginalRate:20,deductions:[{claimed:100000,cap:80000},{claimed:25000,cap:null},{claimed:0,cap:null}]});
 assert.equal(r.totalAllowed,105000);
 assert.equal(r.usableDeduction,105000);
 assert.equal(r.taxableIncomeAfter,695000);
 assert.equal(r.estimatedTaxBefore,160000);
 assert.equal(r.estimatedTaxAfter,139000);
 assert.equal(r.estimatedTaxSavings,21000);
 const capped=calculators.calculateTaxDeduction({income:50000,marginalRate:30,deductions:[{claimed:80000,cap:null}]});
 assert.equal(capped.taxableIncomeAfter,0);
 assert.equal(capped.deductionAboveIncome,30000);
});

test('EV charging estimates use the lower effective power and account for efficiency',()=>{
 const r=calculators.calculateEvChargingTime({batteryKWh:60,startSoc:20,targetSoc:80,chargerKw:7.2,vehicleMaxKw:11,efficiencyPercent:90});
 assert.equal(r.batteryEnergyKWh,36);
 assert.ok(Math.abs(r.batteryPowerKw-6.48)<1e-10);
 assert.ok(Math.abs(r.hours-36/6.48)<1e-10);
 assert.equal(r.gridEnergyKWh,40);
});

test('aquarium stocking compares adult fish length to a user-supplied reference',()=>{
 const r=calculators.calculateAquariumStocking({waterVolumeL:300,maxCmPer100L:25,existingCount:5,existingAdultLengthCm:4,plannedCount:4,plannedAdultLengthCm:5,filterFlowLph:1200,targetTurnoversPerHour:4});
 assert.equal(r.referenceCapacityCm,75);
 assert.equal(r.totalAdultLengthCm,40);
 assert.ok(Math.abs(r.stockingPercent-53.333333333)<1e-8);
 assert.equal(r.actualTurnoverPerHour,4);
 assert.equal(r.meetsTurnoverTarget,true);
});

test('soil indicators and fertilizer blend arithmetic remain separate and transparent',()=>{
 const r=calculators.calculateSoilHealthFertilizer({
  ph:6.3,phMin:6,phMax:7,organicMatterPct:2.5,organicMatterTargetPct:3,
  soilNPpm:25,targetNPpm:30,soilPPpm:12,targetPPpm:15,soilKPpm:90,targetKPpm:100,
  areaM2:250,nRateKgHa:80,p2o5RateKgHa:40,k2oRateKgHa:40,
  fertilizerNPercent:10,fertilizerP2O5Percent:10,fertilizerK2OPercent:10
 });
 assert.equal(r.phStatus,'within crop range');
 assert.equal(r.organicMatterStatus,'below target');
 assert.equal(r.nutrients.N.status,'below target');
 assert.equal(r.fertilizer.areaHa,0.025);
 assert.equal(r.fertilizer.productKg,20);
 assert.equal(r.fertilizer.supply.P2O5.suppliedKg,2);
 assert.equal(r.fertilizer.supply.P2O5.differenceKg,1);
});

test('all seven requested routes are unique, canonical and substantive',()=>{
 const routes=[
  'calculators/tax-deduction-calculator.html',
  'calculators/sourdough-calculator.html',
  'calculators/chicken-coop-size-calculator.html',
  'calculators/ev-charging-time-calculator.html',
  'calculators/aquarium-stocking-calculator.html',
  'calculators/soil-health-fertilizer-calculator.html',
  'calculators/property-tax-calculator.html'
 ];
 assert.equal(new Set(routes).size,7);
 for(const route of routes){
  const html=fs.readFileSync(path.join(root,route),'utf8');
  assert.match(html,/<title>[^<]+<\/title>/,route+' needs a title');
  assert.ok(html.includes('https://friendlycalculator.in/'+route),route+' needs a canonical URL');
  const start=html.indexOf('<main'),end=html.lastIndexOf('</main>');
  assert.ok(start>=0&&end>start,route+' needs a main region');
  const visible=html.slice(start,end)
   .replace(/<(script|style|svg|noscript)[\s\S]*?<\/\1>/gi,' ')
   .replace(/<[^>]+>/g,' ')
   .replace(/&[a-z0-9#]+;/gi,' ');
  const words=visible.trim().split(/\s+/).filter(Boolean).length;
  assert.ok(words>=500,route+' should have >=500 words of useful main content; found '+words);
 }
 assert.match(fs.readFileSync(path.join(root,'calculators/sourdough-calculator.html'),'utf8'),/Sourdough Hydration Calculator/);
});

test('four new routes have one search-index addition and one curated category assignment each',()=>{
 const newRoutes=[
  '/calculators/tax-deduction-calculator.html',
  '/calculators/ev-charging-time-calculator.html',
  '/calculators/aquarium-stocking-calculator.html',
  '/calculators/soil-health-fertilizer-calculator.html'
 ];
 const additions=JSON.parse(fs.readFileSync(path.join(root,'assets/calculator-search-index-additions.json'),'utf8'));
 const categories=JSON.parse(fs.readFileSync(path.join(root,'config/site-directory-category-assignments.json'),'utf8')).categories;
 for(const route of newRoutes){
  assert.equal(additions.filter(item=>item.url===route).length,1,route+' must have one addition');
  assert.equal(categories.reduce((sum,cat)=>sum+cat.urls.filter(url=>url===route).length,0),1,route+' must have one category');
 }
});

test('invalid numeric ranges and impossible plans are rejected',()=>{
 assert.throws(()=>calculators.calculateSourdoughHydration({flour:0,water:300,starter:0,starterHydration:100,salt:8}),/Base flour/);
 assert.throws(()=>calculators.calculateTaxDeduction({income:100,marginalRate:101,deductions:[{claimed:10}]}),/marginal tax rate/);
 assert.throws(()=>calculators.calculateTaxDeduction({income:null,marginalRate:20,deductions:[{claimed:10}]}),/required/);
 assert.throws(()=>calculators.calculateEvChargingTime({batteryKWh:60,startSoc:80,targetSoc:70,chargerKw:7,vehicleMaxKw:7,efficiencyPercent:90}),/higher/);
 assert.throws(()=>calculators.calculateAquariumStocking({waterVolumeL:100,maxCmPer100L:20,existingCount:1,existingAdultLengthCm:0,plannedCount:0,plannedAdultLengthCm:0}),/existing fish/);
 assert.throws(()=>calculators.calculateSoilHealthFertilizer({
  ph:6,phMin:7,phMax:6,organicMatterPct:2,organicMatterTargetPct:3,
  soilNPpm:1,targetNPpm:2,soilPPpm:1,targetPPpm:2,soilKPpm:1,targetKPpm:2,
  areaM2:100,nRateKgHa:10,p2o5RateKgHa:0,k2oRateKgHa:0,
  fertilizerNPercent:0,fertilizerP2O5Percent:10,fertilizerK2OPercent:10
 }),/minimum cannot exceed/);
});
