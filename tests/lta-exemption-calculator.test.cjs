'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {calculateLtaExemption}=require('../assets/lta-exemption-calculator.js');
const html=fs.readFileSync(path.join(__dirname,'..','calculators/lta-exemption-calculator.html'),'utf8');

const base={
 regime:'old',ltaReceived:60000,actualFare:48000,admissibleFareCeiling:45000,
 journeysUsedInBlock:0,carryOverAvailable:false,withinIndia:true,journeyPerformed:true,employerProvided:true
};

test('LTA exemption is the minimum of allowance, actual fare and route fare ceiling',()=>{
 const result=calculateLtaExemption(base);
 assert.equal(result.eligible,true);
 assert.equal(result.exemption,45000);
 assert.equal(result.taxableBalance,15000);
 assert.equal(result.journeyBasis,'current-block');
});

test('new tax regime does not allow LTA exemption',()=>{
 const result=calculateLtaExemption({...base,regime:'new'});
 assert.equal(result.eligible,false);
 assert.equal(result.exemption,0);
 assert.match(result.reason,/new tax regime/);
});

test('actual fare and admissible ceiling independently cap the allowance',()=>{
 assert.equal(calculateLtaExemption({...base,actualFare:30000}).exemption,30000);
 assert.equal(calculateLtaExemption({...base,ltaReceived:20000}).exemption,20000);
});

test('journey outside India, unperformed journey or no employer assistance is ineligible',()=>{
 assert.equal(calculateLtaExemption({...base,withinIndia:false}).exemption,0);
 assert.equal(calculateLtaExemption({...base,journeyPerformed:false}).exemption,0);
 assert.equal(calculateLtaExemption({...base,employerProvided:false}).exemption,0);
});

test('two prior journeys require a declared eligible carry-over',()=>{
 assert.equal(calculateLtaExemption({...base,journeysUsedInBlock:2}).eligible,false);
 const result=calculateLtaExemption({...base,journeysUsedInBlock:2,carryOverAvailable:true});
 assert.equal(result.eligible,true);
 assert.equal(result.journeyBasis,'carry-over');
});

test('invalid amounts, regime and journey counts are rejected',()=>{
 assert.throws(()=>calculateLtaExemption({...base,ltaReceived:-1}),/non-negative/);
 assert.throws(()=>calculateLtaExemption({...base,actualFare:Infinity}),/non-negative/);
 assert.throws(()=>calculateLtaExemption({...base,regime:'other'}),/tax regime/);
 assert.throws(()=>calculateLtaExemption({...base,journeysUsedInBlock:3}),/Journey count/);
});

test('published page is indexable, canonical, source-linked and versioned',()=>{
 assert.match(html,/<meta name="robots" content="index,follow/);
 assert.match(html,/rel="canonical" href="https:\/\/friendlycalculator\.in\/calculators\/lta-exemption-calculator\.html"/);
 assert.match(html,/Tax Year 2026–27/);
 assert.match(html,/Rule 278/);
 assert.match(html,/Schedule III/);
 assert.match(html,/Section 202/);
 assert.match(html,/incometax\.gov\.in/);
 assert.match(html,/assets\/lta-exemption-calculator\.js/);
 assert.match(html,/"@type":"FAQPage"/);
 assert.match(html,/"@type":"BreadcrumbList"/);
 assert.doesNotMatch(html,/name="robots" content="[^"]*noindex/i);
});

test('calculator form uses isolated responsive classes to avoid shared-shell grid collisions',()=>{
 assert.match(html,/class="lta-fields"/);
 assert.match(html,/class="lta-field"/);
 assert.doesNotMatch(html,/class="fields"/);
 assert.doesNotMatch(html,/class="field"/);
});

test('visible FAQs explain new regime, fare cap and journeys',()=>{
 for(const text of ['Is LTA exemption available under the new tax regime?','What amount can be exempt?','How many journeys can qualify?']){
  assert.ok(html.includes(text),'Missing FAQ: '+text);
 }
});
