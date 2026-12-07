'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../assets/generated-equation-calculator.js');
function evaluate(formula, rhs=[], values=[]) {
  const fn=engine.compile({lhs:'result', rhs, formula},rhs);
  assert.equal(typeof fn,'function');
  return fn(...values);
}
test('scientific constants are numbers, not undeclared variables',()=>{
  assert.ok(Math.abs(evaluate('x*1e-9',['x'],[3])-3e-9)<1e-22);
  assert.equal(evaluate('2.5E+3 + x',['x'],[2]),2502);
});
test('logarithm of a finite scientific constant is evaluated correctly',()=>{
  assert.ok(Math.abs(evaluate('log(8.916100448256e36)')-12*Math.log(1200))<1e-12);
});
test('tiny physical quantities are not rounded to zero by the solver',()=>{
  const eqs=engine.prepare({variables:['x','y'],equations:[{lhs:'y',rhs:['x'],formula:'x/1000000000000000'}]});
  assert.equal(engine.solve(eqs,{x:2}).derived.y,2e-15);
});
test('dependency chains longer than five passes resolve fully',()=>{
  const equations=Array.from({length:8},(_,i)=>({lhs:'v'+(i+1),rhs:['v'+i],formula:'v'+i+' + 1'})).reverse();
  const eqs=engine.prepare({variables:Array.from({length:9},(_,i)=>'v'+i),equations});
  assert.equal(engine.solve(eqs,{v0:10}).derived.v8,18);
});
test('a supplied value is never overwritten by a rearrangement',()=>{
  const eqs=engine.prepare({variables:['a','b'],equations:[{lhs:'a',rhs:['b'],formula:'b*2'}]});
  assert.deepEqual(engine.solve(eqs,{a:3,b:5}).derived,{});
});
test('division by zero produces no misleading finite result',()=>{
  const eqs=engine.prepare({variables:['a','b'],equations:[{lhs:'b',rhs:['a'],formula:'1/a'}]});
  assert.deepEqual(engine.solve(eqs,{a:0}).derived,{});
});
test('arccotangent uses the continuous zero-through-pi principal range',()=>{
  assert.equal(engine.MATH.acot(0),Math.PI/2);
  assert.equal(engine.MATH.acot(-1),3*Math.PI/4);
  assert.equal(engine.MATH.acot(1),Math.PI/4);
});
test('valid leap day round-trips without timezone dependence',()=>{
  assert.equal(engine.daysToDate(engine.dateToDays('2024-02-29')),'2024-02-29');
});
test('impossible calendar dates are rejected rather than silently rolled forward',()=>{
  for(const value of ['2023-02-29','2024-02-30','2024-13-01','2024-00-01','2024-01-00']) assert.ok(Number.isNaN(engine.dateToDays(value)),value);
});
test('years below 100 are not implicitly converted to the twentieth century',()=>{
  assert.equal(engine.daysToDate(engine.dateToDays('0099-01-01')),'0099-01-01');
});
test('unsupported lookups and executable JavaScript are never compiled',()=>{
  for(const formula of ['get_tax(x)','x.constructor(x)','x;globalThis.changed=1','x["constructor"]','x /* comment */']) assert.equal(engine.compile({lhs:'y',rhs:['x'],formula},['x']),null,formula);
});
test('multiplication, powers, constants and conditional expressions remain supported',()=>{
  assert.equal(evaluate('x > 0 ? x^2 : abs(x)',['x'],[3]),9);
  assert.equal(evaluate('x × 2 ÷ 4',['x'],[8]),4);
  assert.equal(evaluate('PI'),Math.PI);
});

test('overflowing numeric literals remain unsupported rather than giving infinite results',()=>{
  assert.equal(engine.compile({lhs:'y',rhs:[],formula:'log(1e11533)'},[]),null);
});
