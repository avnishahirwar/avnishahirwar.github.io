'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const engine=require(path.join(root,'assets/generated-equation-calculator.js'));

function loadHelper(file,marker,elementIds){
 const html=read(file);
 const script=html.split('<script>').slice(1).map(x=>x.split('</script>')[0]).find(x=>x.includes(marker));
 assert.ok(script,'Expected calculator inline script should be present');
 const elements={};
 for(const id of elementIds)elements[id]={addEventListener(){},textContent:'',hidden:false,replaceChildren(){},innerHTML:''};
 const context={window:{},document:{getElementById:id=>elements[id],querySelectorAll:()=>[]},Number,Math,Intl,Array,Error,location:{pathname:'/test'}};
 vm.runInNewContext(script,context);
 return {helper:context.window,elements,html};
}
function getEquationConfig(html){
 const match=html.match(/window\.FC_EQUATION_CONFIG="((?:\\.|[^"\\])*)";/);
 assert.ok(match,'page should define an equation configuration');
 return JSON.parse(JSON.parse('"'+match[1]+'"'));
}

test('seed rate uses hectare conversion and adjusts for germination only',()=>{
 const app=loadHelper('calculators/seed-rate-calculator.html','FC_SEED_RATE_CALCULATOR',['calcForm','result']);
 const r=app.helper.FC_SEED_RATE_CALCULATOR.calculate({area:2,pop:40,spk:28000,germ:90});
 assert.ok(Math.abs(r.totalSeeds-888888.8888888889)<1e-6);
 assert.ok(Math.abs(r.seedKg-31.746031746)<1e-8);
 assert.ok(Math.abs(r.kgPerHa-15.873015873)<1e-8);
 assert.throws(()=>app.helper.FC_SEED_RATE_CALCULATOR.calculate({area:0,pop:40,spk:28000,germ:90}),/area/i);
 assert.throws(()=>app.helper.FC_SEED_RATE_CALCULATOR.calculate({area:2,pop:40,spk:28000,germ:0}),/germination/i);
 assert.throws(()=>app.helper.FC_SEED_RATE_CALCULATOR.calculate({area:2,pop:40,spk:28000,germ:101}),/germination/i);
 for(const s of ['10,000 (m² per ha)','15.87 kg/ha','purity','University of Minnesota Extension'])assert.ok(app.html.toLowerCase().includes(s.toLowerCase()),s);
});

test('Hardy-Weinberg calculator validates genotype counts and matches p/q expectations',()=>{
 const app=loadHelper('calculators/hardy-weinberg-equilibrium-calculator.html','FC_HARDY_WEINBERG_CALCULATOR',['calcForm','result']);
 const r=app.helper.FC_HARDY_WEINBERG_CALCULATOR.calculate({aa:36,ab:48,bb:16});
 assert.equal(r.N,100);
 assert.equal(r.p,0.6);
 assert.ok(Math.abs(r.q-0.4)<1e-12);
 assert.equal(r.expected.AA,0.36);
 assert.equal(r.expected.Aa,0.48);
 assert.ok(Math.abs(r.expected.aa-0.16)<1e-12);
 assert.equal(r.expectedCounts.Aa,48);
 assert.throws(()=>app.helper.FC_HARDY_WEINBERG_CALCULATOR.calculate({aa:1.5,ab:2,bb:3}),/whole-number/i);
 assert.throws(()=>app.helper.FC_HARDY_WEINBERG_CALCULATOR.calculate({aa:-1,ab:2,bb:3}),/negative/i);
 assert.throws(()=>app.helper.FC_HARDY_WEINBERG_CALCULATOR.calculate({aa:0,ab:0,bb:0}),/positive/i);
 assert.throws(()=>app.helper.FC_HARDY_WEINBERG_CALCULATOR.calculate({aa:'',ab:48,bb:16}),/all three/i);
 for(const s of ['random mating','chi-square test','OpenStax Biology 2e'])assert.ok(app.html.toLowerCase().includes(s.toLowerCase()),s);
});

test('Price Elasticity of Demand uses midpoint arc formula and corrects the old sum-only calculation',()=>{
 const app=loadHelper('calculators/price-elasticity-of-demand-calculator.html','FC_PRICE_ELASTICITY_CALCULATOR',['p1','p2','q1','q2','go','out','magnitude','classification','status']);
 const calculate=app.helper.FC_PRICE_ELASTICITY_CALCULATOR.calculate;
 const r=calculate({p1:10,p2:12,q1:100,q2:80});
 assert.ok(Math.abs(r.ped-(-1.2222222222222223))<1e-12);
 assert.ok(Math.abs(r.magnitude-1.2222222222222223)<1e-12);
 assert.equal(r.classification,'Elastic');
 const reversed=calculate({p1:12,p2:10,q1:80,q2:100});
 assert.ok(Math.abs(reversed.ped-r.ped)<1e-12);
 assert.throws(()=>calculate({p1:10,p2:10,q1:100,q2:80}),/different/i);
 assert.throws(()=>calculate({p1:0,p2:12,q1:100,q2:80}),/greater than zero/i);
 assert.throws(()=>calculate({p1:10,p2:12,q1:100,q2:''}),/all four/i);
 assert.ok(app.html.toLowerCase().includes('midpoint method'));
 assert.ok(app.html.includes('OpenStax Principles of Microeconomics 3e'));
 assert.ok(!app.html.includes('result=x+y'));
});

test('quadratic solver handles distinct, repeated and complex roots while retaining its noindex guard',()=>{
 const app=loadHelper('calculators/quadratic-equation-calculator.html','FC_QUADRATIC_EQUATION_CALCULATOR',['f','o']);
 const solve=app.helper.FC_QUADRATIC_EQUATION_CALCULATOR.solve;
 const real=solve({a:1,b:-5,c:6});
 assert.equal(real.discriminant,1);
 assert.equal(real.root1,3);
 assert.equal(real.root2,2);
 assert.equal(real.kind,'Two distinct real roots');
 const repeated=solve({a:1,b:2,c:1});
 assert.equal(repeated.discriminant,0);
 assert.equal(repeated.root1,-1);
 const complex=solve({a:1,b:2,c:5});
 assert.equal(complex.discriminant,-16);
 assert.equal(complex.root1,'-1 + 2i');
 assert.equal(complex.root2,'-1 - 2i');
 assert.throws(()=>solve({a:0,b:2,c:1}),/a must not be zero/i);
 assert.ok(app.html.includes('name="robots" content="index,follow,max-image-preview:large"'));
 assert.ok(app.html.includes("Formula and methodology"));
 assert.ok(app.html.includes("Worked example: two real roots"));
 assert.ok(app.html.includes("OpenStax College Algebra 2e"));
 assert.ok(app.html.includes('OpenStax College Algebra 2e'));
});

test('FAR explanatory example agrees with the existing generated equation engine without changing it',()=>{
 const html=read('calculators/floor-area-ratio-calculator.html');
 const result=engine.solve(engine.prepare(getEquationConfig(html)),{TotalLandArea:500,TotalBuiltUpArea:600});
 assert.ok(Math.abs(result.derived.FSI-1.2)<1e-12);
 for(const s of ['1.20','120%','40%','site coverage','Delhi Development Authority','National Model Design Code','<h1>Floor Area Ratio (FAR / FSI) Calculator</h1>','How this calculator works','local authority includes or excludes'])assert.ok(html.toLowerCase().includes(s.toLowerCase()),s);
 assert.ok(html.includes('window.FC_EQUATION_CONFIG='));
 assert.ok(html.includes('assets/generated-equation-calculator.js'));
 assert.ok(html.includes('name="robots" content="index,follow,max-image-preview:large"'));
});
