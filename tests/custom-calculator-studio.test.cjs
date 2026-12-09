'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const engine=require('../assets/custom-calculator-studio.js');
test('evaluates arithmetic with precedence and brackets',()=>{
 assert.equal(engine.parseFormula('amount + rate * 2',{amount:10,rate:5}),20);
 assert.equal(engine.parseFormula('(amount + rate) * 2',{amount:10,rate:5}),30);
});
test('supports powers, constants and approved functions',()=>{
 assert.equal(engine.parseFormula('sqrt(area) + pow(rate, 2)',{area:9,rate:3}),12);
 assert.equal(engine.parseFormula('PI * radius ^ 2',{radius:2}),Math.PI*4);
 assert.equal(engine.parseFormula('max(a,b) + abs(c)',{a:2,b:5,c:-3}),8);
});
test('rejects arbitrary code, property access and unknown functions',()=>{
 for(const formula of ['constructor(1)','toString(1)','hasOwnProperty(1)','window.alert(1)','globalThis.x=1','amount.constructor','fetch(1)','amount;rate','Math.random()','amount[0]']) {
  assert.throws(()=>engine.parseFormula(formula,{amount:2,rate:3}),undefined,formula);
 }
});
test('rejects unknown fields, division by zero and non-finite results',()=>{
 assert.throws(()=>engine.parseFormula('amount + missing',{amount:2}),/Unknown field/);
 assert.throws(()=>engine.parseFormula('amount / rate',{amount:2,rate:0}),/divide by zero/);
 assert.throws(()=>engine.parseFormula('sqrt(-1)',{}),/numeric range/);
});
test('validates custom calculator schema and unique field keys',()=>{
 const cfg=engine.cleanConfig({name:'Example',formula:'amount*rate/100',fields:[{key:'amount',label:'Amount'},{key:'rate',label:'Rate'}],color:'#123abc'});
 assert.equal(cfg.fields.length,2);assert.equal(cfg.color,'#123abc');
 assert.throws(()=>engine.cleanConfig({formula:'x',fields:[{key:'x',label:'X'},{key:'x',label:'Duplicate'}]}),/unique/);
 assert.throws(()=>engine.cleanConfig({formula:'x',fields:[]}),/1 to 12/);
});
test('share configuration round-trips Unicode names and formulas',()=>{
 const cfg=engine.cleanConfig({name:'मेरा कैलकुलेटर',brand:'मेरी कंपनी',formula:'amount * rate / 100',fields:[{key:'amount',label:'राशि'},{key:'rate',label:'दर'}]});
 assert.deepEqual(engine.decodeConfig(engine.encodeConfig(cfg)),cfg);
});

test('supports brand design options and rejects unsafe logo URLs',()=>{
 const cfg=engine.cleanConfig({name:'Styled',brand:'Example Co',logoUrl:'https://example.com/logo.png',color:'#123abc',background:'#ffffff',textColor:'#101010',fontFamily:'Georgia',layout:'compact',buttonLabel:'Get total',formula:'x+1',fields:[{key:'x',label:'Value'}]});
 assert.equal(cfg.fontFamily,'Georgia');assert.equal(cfg.buttonLabel,'Get total');assert.equal(cfg.layout,'compact');
 assert.throws(()=>engine.cleanConfig({logoUrl:'javascript:alert(1)',formula:'x',fields:[{key:'x',label:'X'}]}),/HTTPS/);
});



test('builder page publishes canonical metadata and editor assets',()=>{
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../custom-calculator/index.html'),'utf8');
 assert.match(html,/<link rel="canonical" href="https:\/\/friendlycalculator\.in\/custom-calculator\/">/);
 assert.match(html,/<meta name="description"/);
 assert.match(html,/<h1>Build a calculator that works your way\.<\/h1>/);
 assert.match(html,/custom-calculator-studio\.css/);
 assert.match(html,/custom-calculator-studio\.js/);
 assert.match(html,/Powered by Friendly Calculator/);
});
test('share viewer is noindex and retains Friendly Calculator attribution',()=>{
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../custom-calculator/view.html'),'utf8');
 assert.match(html,/<meta name="robots" content="noindex,nofollow">/);
 assert.match(html,/Powered by <a href="https:\/\/friendlycalculator\.in\//);
 assert.match(html,/custom-calculator-studio\.js/);
});
test('calculator studio never uses dynamic JavaScript evaluation',()=>{
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../assets/custom-calculator-studio.js'),'utf8');
 assert.doesNotMatch(source,/(^|[^\w.])eval\s*\(/);
 assert.doesNotMatch(source,/new\s+Function\s*\(/);
});
test('business portal and sitemap discover the builder',()=>{
 const portal=require('node:fs').readFileSync(require('node:path').join(__dirname,'../calculator/portal.html'),'utf8');
 const page=require('node:fs').readFileSync(require('node:path').join(__dirname,'../custom-calculator/index.html'),'utf8');
 const generator=require('node:fs').readFileSync(require('node:path').join(__dirname,'../scripts/generate-locale-sitemaps.cjs'),'utf8');
 assert.match(portal,/href="\/custom-calculator\//);
 assert.match(page,/<link rel="canonical" href="https:\/\/friendlycalculator\.in\/custom-calculator\/">/);
 assert.match(generator,/const files = walk\(ROOT\)/);
 assert.match(generator,/if \(isNoindex\(html\)\) continue/);
 assert.doesNotMatch(page,/<meta name="robots" content="noindex/);
});

test('rejects field keys reserved for mathematical constants',()=>{
 for(const key of ['PI','pi','E','e']) assert.throws(()=>engine.cleanConfig({formula:key,fields:[{key,label:'Reserved constant'}]}),/reserved constants/);
});

test('supports prototype-like formula keys without inherited object collisions',()=>{
 const cfg=engine.cleanConfig({name:'Safe keys',formula:'__proto__ + constructor',fields:[{key:'__proto__',label:'Prototype value'},{key:'constructor',label:'Constructor value'}]});
 assert.equal(engine.parseFormula(cfg.formula,Object.fromEntries([['__proto__',4],['constructor',6]])),10);
});

test('cloud saves use authenticated Supabase storage and account controls',()=>{
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../custom-calculator/index.html'),'utf8');
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../assets/custom-calculator-studio.js'),'utf8');
 const migration=require('node:fs').readFileSync(require('node:path').join(__dirname,'../supabase/migrations/20261209161753_custom_calculator_cloud_saves.sql'),'utf8');
 for(const id of ['cloud-email','cloud-password','cloud-signin','cloud-signup','cloud-save','cloud-update','cloud-load','cloud-delete']) assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(source,/custom_calculator_saves/);
 assert.match(source,/grant_type=refresh_token/);
 assert.ok(source.includes("Authorization:'Bearer '+token"));
 assert.match(migration,/enable row level security/i);
 assert.ok(migration.includes('auth.uid()'));
 assert.ok(migration.includes('revoke all on table public.custom_calculator_saves from anon'));
});

test('builder exposes the full published calculator library as searchable starter references',()=>{
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../custom-calculator/index.html'),'utf8');
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../assets/custom-calculator-studio.js'),'utf8');
 const index=require('../assets/calculator-search-index.json');
 assert.ok(index.length>1000,'the published calculator catalogue should be available');
 for(const id of ['catalog-search','catalog-load','catalog-results','catalog-status']) assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(source,/calculator-search-index\.json/);
 assert.match(source,/Use as starter/);
 assert.match(source,/original calculation formula is not copied/);
});
test('builder offers full-spectrum colour inputs, named colour swatches and coordinated themes',()=>{
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../custom-calculator/index.html'),'utf8');
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../assets/custom-calculator-studio.js'),'utf8');
 assert.match(html,/id="studio-color-swatches"/);
 assert.match(html,/id="studio-theme-presets"/);
 assert.match(source,/QUICK_COLORS/);
 assert.match(source,/THEME_PRESETS/);
 assert.ok((source.match(/\['[^']+','#(?:[0-9a-f]{6})'\]/gi)||[]).length>=30);
});
test('formula starters apply to the current first two field keys and common numeric operations',()=>{
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../custom-calculator/index.html'),'utf8');
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../assets/custom-calculator-studio.js'),'utf8');
 assert.match(html,/id="formula-preset"/);
 assert.match(html,/id="apply-formula-preset"/);
 for(const preset of ['sum','difference','product','division','percentage','average','ratio','power']) assert.match(source,new RegExp(preset+':'));
});
test('HTML download bundles the safe calculator runtime and retains attribution',()=>{
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../custom-calculator/index.html'),'utf8');
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../assets/custom-calculator-studio.js'),'utf8');
 assert.match(html,/id="download-html"/);
 assert.match(source,/window\.FriendlyCalculatorStudio\.buildCalculator/);
 assert.match(source,/downloadFile\(page,'text\/html/);
 assert.match(source,/window\\.FriendlyCalculatorStudio\\.buildCalculator[\\s\\S]{0,220}\\),true\\);/);
});
test('extended scientific functions remain allowlisted and reject arbitrary globals',()=>{
 assert.equal(engine.parseFormula('hypot(3,4)+TAU',{}),5+Math.PI*2);
 assert.equal(engine.parseFormula('atan2(1,1)',{}),Math.PI/4);
 assert.throws(()=>engine.parseFormula('constructor(1)',{}));
});
