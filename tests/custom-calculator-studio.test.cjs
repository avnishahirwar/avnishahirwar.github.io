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
 assert.match(source,/Choose this calculator/);
 assert.match(source,/Use as editable starter/);
 assert.match(html,/preserve its original calculation logic/);
 assert.match(source,/sourceUrl/);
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
 assert.match(source,/window\.FriendlyCalculatorStudio\.buildCalculator[\s\S]{0,220}\),true\);/);
});
test('extended scientific functions remain allowlisted and reject arbitrary globals',()=>{
 assert.equal(engine.parseFormula('hypot(3,4)+TAU',{}),5+Math.PI*2);
 assert.equal(engine.parseFormula('atan2(1,1)',{}),Math.PI/4);
 assert.throws(()=>engine.parseFormula('constructor(1)',{}));
});

test('popular published calculators have editable built-in formula starters',()=>{
 const templates=engine.calculatorTemplates;
 const expected={
  '/calculators/percentage-calculator.html':'value * rate / 100',
  '/calculators/simple-interest-calculator.html':'principal * rate * years / 100',
  '/calculators/compound-interest-calculator.html':'principal * (1 + rate / 100) ^ years - principal',
  '/calculators/gst-calculator.html':'amount * gstRate / 100',
  '/calculators/discount-calculator.html':'price * (1 - discount / 100)',
  '/calculators/rectangle-area-calculator.html':'length * width',
  '/calculators/circle-area-calculator.html':'PI * radius ^ 2',
  '/calculators/bmi-calculator.html':'weight / (height / 100) ^ 2',
  '/calculators/roi-calculator.html':'(endingValue - startingValue) / startingValue * 100',
  '/calculators/fuel-cost-calculator.html':'distance / efficiency * fuelPrice',
  '/calculators/commission-calculator.html':'sales * commissionRate / 100',
  '/calculators/home-loan-emi-calculator.html':'principal * (rate / 1200) * (1 + rate / 1200) ^ months / ((1 + rate / 1200) ^ months - 1)'
 };
 for(const [url,formula] of Object.entries(expected)){assert.equal(templates[url].formula,formula,url);assert.ok(templates[url].fields.length>0,url);}
 assert.equal(engine.parseFormula(templates['/calculators/percentage-calculator.html'].formula,{value:200,rate:18}),36);
 assert.equal(engine.parseFormula(templates['/calculators/simple-interest-calculator.html'].formula,{principal:10000,rate:10,years:2}),2000);
 assert.equal(engine.parseFormula(templates['/calculators/rectangle-area-calculator.html'].formula,{length:8,width:5}),40);
 assert.equal(engine.parseFormula(templates['/calculators/bmi-calculator.html'].formula,{weight:70,height:175}),70/(1.75**2));
});

test('existing library calculators preserve their source and do not require manual fields',()=>{
 const cfg=engine.cleanConfig({mode:'source',sourceUrl:'/calculators/gst-calculator.html',name:'GST Calculator',fields:[],formula:''});
 assert.equal(cfg.mode,'source');
 assert.equal(cfg.sourceUrl,'/calculators/gst-calculator.html');
 assert.deepEqual(cfg.fields,[]);
});
test('source calculator mode only accepts local published calculator paths',()=>{
 for(const sourceUrl of ['https://evil.example/calc.html','//evil.example/calc.html','/custom-calculator/view.html','/calculators/../../private.html','/calculators/gst-calculator.html?x=1']){
  assert.throws(()=>engine.cleanConfig({mode:'source',sourceUrl,name:'Unsafe',fields:[],formula:''}));
 }
});
test('size, height, rotation and transparent background are saved with safe bounds',()=>{
 const cfg=engine.cleanConfig({mode:'source',sourceUrl:'/calculators/percentage-calculator.html',fields:[],formula:'',width:72,height:650,rotation:-35,transparentBackground:true});
 assert.equal(cfg.width,72);
 assert.equal(cfg.height,650);
 assert.equal(cfg.rotation,-35);
 assert.equal(cfg.transparentBackground,true);
 const bounded=engine.cleanConfig({mode:'source',sourceUrl:'/calculators/percentage-calculator.html',fields:[],formula:'',width:900,height:9000,rotation:-900});
 assert.equal(bounded.width,100);
 assert.equal(bounded.height,1000);
 assert.equal(bounded.rotation,-180);
});
test('legacy formula calculator configs remain compatible with default presentation',()=>{
 const cfg=engine.cleanConfig({name:'Legacy',formula:'a+b',fields:[{key:'a',label:'A'},{key:'b',label:'B'}]});
 assert.equal(cfg.mode,'custom');
 assert.equal(cfg.width,100);
 assert.equal(cfg.height,420);
 assert.equal(cfg.rotation,0);
 assert.equal(cfg.transparentBackground,false);
});

test('supports international locale and all runtime-supported currency codes',()=>{
 const cfg=engine.cleanConfig({name:'International',mode:'custom',locale:'ja',currency:'JPY',formula:'a+b',fields:[{key:'a',label:'値 1'},{key:'b',label:'値 2'}]});
 assert.equal(cfg.locale,'ja');assert.equal(cfg.currency,'JPY');
 const numberOnly=engine.cleanConfig({formula:'a+b',fields:[{key:'a',label:'A'},{key:'b',label:'B'}]});assert.equal(numberOnly.currency,'NONE');
 assert.doesNotThrow(()=>new Intl.NumberFormat(cfg.locale,{style:'currency',currency:cfg.currency}).format(1200));
});
test('supports optional logo and calculator borders with safe defaults and bounded settings',()=>{const defaults=engine.cleanConfig({formula:'x+1',fields:[{key:'x',label:'X'}]});assert.equal(defaults.logoBorderStyle,'none');assert.equal(defaults.logoBorderWidth,0);assert.equal(defaults.calculatorBorderStyle,'none');const cfg=engine.cleanConfig({logoBorderStyle:'dashed',logoBorderColor:'#123456',logoBorderWidth:7,logoBorderRadius:22,calculatorBorderStyle:'dotted',calculatorBorderColor:'#abcdef',calculatorBorderWidth:5,calculatorBorderRadius:31,formula:'x+1',fields:[{key:'x',label:'X'}]});assert.equal(cfg.logoBorderStyle,'dashed');assert.equal(cfg.logoBorderWidth,7);assert.equal(cfg.logoBorderRadius,22);assert.equal(cfg.calculatorBorderStyle,'dotted');assert.equal(cfg.calculatorBorderWidth,5);assert.equal(cfg.calculatorBorderRadius,31);assert.equal(engine.cleanConfig({logoBorderWidth:999,calculatorBorderRadius:999,formula:'x+1',fields:[{key:'x',label:'X'}]}).logoBorderWidth,12);});
test('supports logo shapes, size, alignment and secure SVG data',()=>{
 const svg='<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(1)</script><rect width="10" height="10" style="fill:red"/></svg>';
 const safe=engine.sanitizeSvg(svg);
 assert.doesNotMatch(safe,/script|onload/i);
 assert.match(safe,/<rect/);
 const data='data:image/svg+xml;base64,'+Buffer.from(safe,'utf8').toString('base64');
 const cfg=engine.cleanConfig({mode:'source',sourceUrl:'/calculators/gst-calculator.html',fields:[],formula:'',logoUrl:data,logoShape:'circle',logoSize:144,logoPosition:'right',logoTransparent:false,locale:'ar',currency:'AED'});
 assert.equal(cfg.logoShape,'circle');assert.equal(cfg.logoSize,144);assert.equal(cfg.logoPosition,'right');assert.equal(cfg.logoTransparent,false);assert.equal(cfg.locale,'ar');assert.equal(cfg.currency,'AED');
 assert.doesNotMatch(Buffer.from(cfg.logoUrl.split(',')[1],'base64').toString('utf8'),/script|onload/i);
});
test('rejects unsafe SVG script and external resource references',()=>{
 assert.doesNotMatch(engine.sanitizeSvg('<svg><script>alert(1)</script></svg>'),/script/i);
 const safe=engine.sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><image href="https://evil.example/a.png"/><rect width="2" height="2"/></svg>');
 assert.doesNotMatch(safe,/https:\/\/evil\.example/);
 assert.doesNotMatch(safe,/<image/i);
});
test('builder offers logo camera/gallery, editing controls and 50 language options',()=>{
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../custom-calculator/index.html'),'utf8');
 for(const id of ['logo-file-camera','logo-file-gallery','logo-shape','logo-size','logo-position','logo-transparent','logo-border-style','logo-border-color','logo-border-width','logo-border-radius','calculator-border-style','calculator-border-color','calculator-border-width','calculator-border-radius','reset-logo','calculator-language','calculator-currency']) assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(html,/image\/svg\+xml/);assert.match(html,/capture="environment"/);
 assert.equal((html.match(/<option value="(?:en|zh|hi|es|ar|fr|bn|pt|id|ur|ru|de|ja|pcm|arz|mr|vi|te|sw|ha|tr|pa|fil|ta|yue|wuu|fa|ko|am|th|jv|it|gu|kn|yo|bho|nl|pl|ml|or|ne|si|uk|uz|ps|so|he|my|ro|sd)">/g)||[]).length,50);
});
test('share URLs and embeds include logo configuration in encoded config',()=>{
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../assets/custom-calculator-studio.js'),'utf8');
 assert.match(source,/function shareUrl\(cfg\)/);
 assert.match(source,/const code='<iframe src="'\+url/);
 assert.match(source,/logoUrl/);
 assert.match(source,/url\.href\.length>150000/);
});
