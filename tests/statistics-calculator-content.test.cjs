'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const pace=require('../assets/5k-pace-calculator.js');

test('5K pace converts finish times and carries rounded seconds correctly',()=>{
  const standard=pace.calculate5KPace(25,0);
  assert.equal(standard.totalSeconds,1500);
  assert.equal(standard.paceSecondsPerKm,300);
  assert.equal(standard.paceText,'5:00 min/km');
  const faster=pace.calculate5KPace(23,45);
  assert.equal(faster.totalSeconds,1425);
  assert.equal(faster.paceSecondsPerKm,285);
  assert.equal(faster.paceText,'4:45 min/km');
  const carry=pace.calculate5KPace(24,59);
  assert.equal(carry.paceText,'5:00 min/km');
});

test('5K pace rejects invalid time fields',()=>{
  assert.throws(()=>pace.calculate5KPace(-1,0),/Minutes must be a whole number/);
  assert.throws(()=>pace.calculate5KPace(25.5,0),/Minutes must be a whole number/);
  assert.throws(()=>pace.calculate5KPace(25,-1),/Seconds must be a whole number/);
  assert.throws(()=>pace.calculate5KPace(25,60),/Seconds must be a whole number/);
  assert.throws(()=>pace.calculate5KPace(0,0),/greater than zero/);
});

test('5 Number Summary page explains its actual median-of-halves output',()=>{
  const html=fs.readFileSync(path.join(root,'calculators/5-number-summary-calculator.html'),'utf8');
  const main=(html.match(/<main[\s\S]*?<\/main>/i)||[''])[0];
  assert.match(html,/five-number summary—minimum, Q1, median, Q3 and maximum/i);
  assert.match(html,/median-of-halves convention/i);
  assert.match(html,/five-number summary is 2, 3, 4, 8, 9/i);
  assert.match(html,/sample variance = 7\.7/);
  assert.match(html,/IQR = 5/);
  assert.match(html,/Q1=\$\{q1\}/);
  assert.match(html,/Q3=\$\{q3\}/);
  assert.match(html,/IQR=\$\{iqr\}/);
  assert.doesNotMatch(main,/lender, employer, tax authority|contract, official statement/i);
  assert.ok(main.replace(/<[^>]+>/g,' ').split(/\s+/).filter(Boolean).length>700);
});

test('5K Pace page has formula, worked examples, input limits and an accessible result',()=>{
  const html=fs.readFileSync(path.join(root,'calculators/5k-pace-calculator.html'),'utf8');
  const main=(html.match(/<main[\s\S]*?<\/main>/i)||[''])[0];
  assert.match(html,/Average pace seconds per kilometre = total finish seconds ÷ 5/i);
  assert.match(html,/25 minutes 00 seconds[\s\S]*?5:00 min\/km/);
  assert.match(html,/23 minutes 45 seconds[\s\S]*?4:45 min\/km/);
  assert.match(html,/max="59"/);
  assert.match(html,/role="status" aria-live="polite"/);
  assert.match(html,/5k-pace-calculator\.js/);
  assert.doesNotMatch(main,/lender, employer, tax authority|contract, official statement/i);
  assert.ok(main.replace(/<[^>]+>/g,' ').split(/\s+/).filter(Boolean).length>500);
});
