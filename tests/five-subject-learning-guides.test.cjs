'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const engine=require(path.join(root,'assets/generated-equation-calculator.js'));

function getEquationConfig(html){
 const match=html.match(/window\.FC_EQUATION_CONFIG="((?:\\.|[^"\\])*)";/);
 assert.ok(match,'page should define its equation configuration');
 const configString=JSON.parse('"'+match[1]+'"');
 return JSON.parse(configString);
}
function runPythagorean(a,b){
 const make=(value='')=>({value:String(value),type:'number',listeners:{},addEventListener(type,fn){this.listeners[type]=fn;}});
 const elements={v0:make(a),v1:make(b),out:{textContent:''},status:{textContent:''},go:make('')};
 const document={getElementById:id=>elements[id],querySelectorAll:()=>[elements.v0,elements.v1]};
 const html=read('calculators/pythagorean-theorem-calculator.html');
 const script=html.split('<script>').slice(1).map(s=>s.split('</script>')[0]).find(s=>s.includes('Math.hypot'));
 assert.ok(script,'Pythagorean calculator script should exist');
 vm.runInNewContext(script,{document,Math,Number,Intl,Array});
 return {elements,change:(id,value)=>{elements[id].value=String(value);elements[id].listeners.input();}};
}

test('Pythagorean calculator explains right-triangle scope and validates positive legs',()=>{
 const html=read('calculators/pythagorean-theorem-calculator.html');
 for(const text of ['a² + b² = c²','5 cm','13 m','90° angle','OpenStax','Both leg lengths must be greater than zero.']) assert.ok(html.includes(text),text);
 const app=runPythagorean(3,4);
 assert.equal(app.elements.out.textContent,'5');
 app.change('v0','-3');
 assert.equal(app.elements.out.textContent,'—');
 assert.equal(app.elements.status.textContent,'Both leg lengths must be greater than zero.');
 app.change('v0','');
 assert.equal(app.elements.out.textContent,'—');
 assert.equal(app.elements.status.textContent,'Enter both leg lengths.');
});

test('Newton second-law page explains net force and live engine calculates worked examples',()=>{
 const html=read('calculators/acceleration-using-force-and-mass-calculator.html');
 for(const text of ['F<sub>net</sub> = m × a','4 m/s²','8 N','net external force','OpenStax','index,follow,max-image-preview:large']) assert.ok(html.includes(text),text);
 assert.ok(read('sitemap.xml').includes('https://friendlycalculator.in/calculators/acceleration-using-force-and-mass-calculator.html'));
 const config=getEquationConfig(html);
 const solved=engine.solve(engine.prepare(config),{force:12,mass:3});
 assert.equal(solved.derived.acceleration,4);
 const force=engine.solve(engine.prepare(config),{mass:4,acceleration:2});
 assert.equal(force.derived.force,8);
});

test('concentration calculator reports mass concentration and optional molarity',()=>{
 const html=read('calculators/concentration-calculator.html');
 assert.ok(html.includes('<h2>Formula</h2>'));
 for(const text of ['C<sub>m</sub> = m ÷ V','5.00 g/L','0.08556 mol/L','final solution volume','optional','OpenStax Chemistry 2e']) assert.ok(html.toLowerCase().includes(text.toLowerCase()),text);
 assert.ok(html.includes('name="molarMass"') && html.includes('value="58.44"'));
 assert.ok(!html.includes('name="molarMass" type="number" step="any" value="58.44" required'));
 const context={};
 vm.runInNewContext(read('assets/chemistry-calculators-batch04.js'),context);
 const rows=context.FriendlyChemistryBatch04.concentration({mass:5,volume:1,molarMass:58.44});
 assert.equal(rows[0][1],'5.000000 g/L');
 assert.ok(rows[1][1].includes('0.08555784'));
 assert.ok(rows[1][1].includes('mol/L'));
 const massOnly=context.FriendlyChemistryBatch04.concentration({mass:5,volume:1,molarMass:0});
 assert.equal(massOnly.length,1);
});

test('cross-price elasticity guide matches midpoint method and live engine result',()=>{
 const html=read('calculators/cross-price-elasticity-calculator.html');
 assert.ok(!html.includes('correlation between the price of product A'));
 for(const text of ['percentage response in quantity demanded of Good B','midpoint (arc) method','Good B','Good A','+1.00','substitute goods','complementary goods','OpenStax Principles of Microeconomics 3e','not a correlation coefficient']) assert.ok(html.toLowerCase().includes(text.toLowerCase()),text);
 const config=getEquationConfig(html);
 const solved=engine.solve(engine.prepare(config),{priceA1:10,priceA2:12,quantityB1:100,quantityB2:120});
 assert.equal(solved.derived.elasticity,1);
});

test('building coverage distinguishes site coverage from open space and rejects footprints larger than the site',()=>{
 const html=read('calculators/building-coverage-calculator.html');
 for(const text of ['Site coverage (%) = building footprint ÷ site area × 100','36%','320 m²','not automatically landscaped','not floor-area ratio','RICS guidance note','Building footprint cannot exceed total site area']) assert.ok(html.toLowerCase().includes(text.toLowerCase()),text);
 assert.ok(html.includes('if(v.footprint>v.site)'));
 assert.ok(html.includes('Area outside building footprint'));
 assert.ok(html.includes('<footer class="fc-global-footer">'));
 assert.ok(html.includes('<div class="fc-global-footer-inner">'));
 assert.ok(html.includes('https://friendlycalculator.in/calculators/building-coverage-calculator.html'));
});
