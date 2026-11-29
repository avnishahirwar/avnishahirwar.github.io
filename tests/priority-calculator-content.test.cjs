'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');

test('Absolute Return page publishes formula, example and time-period limitation',()=>{
 const html=read('calculators/absolute-return-calculator.html');
 assert.match(html,/\(\(Ending value − Starting value\) ÷ Starting value\) × 100/);
 assert.match(html,/₹1,00,000 to ₹1,25,000/);
 assert.match(html,/does not annualise a return/);
 assert.match(html,/form\.addEventListener\('input',calculate\)/);
});
test('Age Difference page explains calendar arithmetic and recalculates on date changes',()=>{
 const html=read('calculators/age-difference-calculator.html');
 const shared=read('assets/phase5-custom-calculators.js');
 assert.match(html,/2 years, 5 months and 14 days/);
 assert.match(html,/896 calendar days/);
 assert.match(shared,/if\(tool==='age-difference'\)[\s\S]*dob1[\s\S]*dob2[\s\S]*addEventListener\('input',calc\)/);
});
test('Property Loan-to-Value page explains LTV and automatically updates results',()=>{
 const html=read('calculators/loan-to-value-property-calculator.html');
 assert.match(html,/Loan-to-Value \(LTV\)/);
 assert.match(html,/Property loan amount ÷ Appraised property value/);
 assert.match(html,/₹24,00,000/);
 assert.match(html,/f\.addEventListener\('input',calculate\)/);
});
test('Worked examples match the published formulas',()=>{
 assert.equal(((125000-100000)/100000)*100,25);
 assert.equal(Math.round(((new Date('2002-06-15')-new Date('2000-01-01'))/86400000)),896);
 assert.equal((2400000/3000000)*100,80);
});
