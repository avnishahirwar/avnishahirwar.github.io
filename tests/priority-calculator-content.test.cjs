'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');

function runAgeDifference(first,second){
 const source=read('assets/phase5-custom-calculators.js');
 const makeElement=(value='')=>({value,listeners:{},addEventListener(type,handler){this.listeners[type]=handler;}});
 const elements={
  dob1:makeElement(first),
  dob2:makeElement(second),
  calc:makeElement(),
  result:makeElement()
 };
 const document={
  querySelector:()=>({dataset:{tool:'age-difference'}}),
  getElementById:id=>elements[id]
 };
 vm.runInNewContext(source,{document});
 return {
  elements,
  output:()=>elements.result.innerHTML,
  change:(id,value)=>{elements[id].value=value;elements[id].listeners.input();}
 };
}

test('Absolute Return page publishes formula, example and time-period limitation',()=>{
 const html=read('calculators/absolute-return-calculator.html');
 assert.match(html,/\(\(Ending value − Starting value\) ÷ Starting value\) × 100/);
 assert.match(html,/₹1,00,000 to ₹1,25,000/);
 assert.match(html,/does not annualise a return/);
 assert.match(html,/form\.addEventListener\('input',calculate\)/);
});
test('Age Difference browser calculation updates when either date changes',()=>{
 const html=read('calculators/age-difference-calculator.html');
 assert.match(html,/2 years, 5 months and 14 days/);
 assert.match(html,/896 calendar days/);
 const app=runAgeDifference('2000-01-01','2002-06-15');
 assert.match(app.output(),/2 years, 5 months, 14 days/);
 assert.match(app.output(),/896/);
 app.change('dob1','2001-01-01');
 assert.match(app.output(),/1 years, 5 months, 14 days/);
 app.change('dob2','2003-06-15');
 assert.match(app.output(),/2 years, 5 months, 14 days/);
});
test('Age Difference month-end intervals remain non-negative and symmetric',()=>{
 const forward=runAgeDifference('2023-01-31','2023-03-01');
 const reverse=runAgeDifference('2023-03-01','2023-01-31');
 assert.match(forward.output(),/0 years, 1 months, 1 days/);
 assert.match(reverse.output(),/0 years, 1 months, 1 days/);
 assert.match(forward.output(),/29/);
 assert.match(reverse.output(),/29/);
});
test('Property Loan-to-Value page explains LTV and automatically updates results',()=>{
 const html=read('calculators/loan-to-value-property-calculator.html');
 assert.match(html,/Loan-to-Value \(LTV\)/);
 assert.match(html,/Property loan amount ÷ Appraised property value/);
 assert.match(html,/₹24,00,000/);
 assert.match(html,/f\.addEventListener\('input',calculate\)/);
});
