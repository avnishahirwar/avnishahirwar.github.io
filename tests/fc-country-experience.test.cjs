const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const geo = fs.readFileSync(path.join(root, 'assets/fc-geo.js'), 'utf8');
const locale = fs.readFileSync(path.join(root, 'assets/global-locale.js'), 'utf8');
const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');

function harness({ pathname='/', saved={}, countryCode='US', reject=false, deferred=false, language='en-US' }={}) {
  const values=new Map(Object.entries(saved)), classes=new Set(), events=[];
  let fetchCalls=0, releaseFetch=null;
  const india={hidden:false}, world={hidden:false};
  const main={children:[india,world],insertBefore(node,before){const i=this.children.indexOf(before);if(i<0)this.children.unshift(node);else this.children.splice(i,0,node);}};
  const document={
    documentElement:{dataset:{},classList:{toggle(n,v){v?classes.add(n):classes.delete(n);},add(n){classes.add(n);}}},
    head:{appendChild(node){if(node.id==='fc-geo-style')document.style=node;}},style:null,
    querySelector(s){return s==='.home-main'?main:null;},
    getElementById(id){if(id==='top-20-calculators')return india;if(id==='world-top-20-calculators')return world;if(id==='fc-country-experience')return main.children.find(x=>x.id===id)||null;if(id==='fc-geo-style')return document.style;return null;},
    createElement(){return{id:'',className:'',hidden:false,innerHTML:'',setAttribute(k,v){this[k]=v;}};}
  };
  const valid=['IN','US','GB','CA','AU','AE','SA','DE','FR','BR','MX','ID','PH','NG','ZA','PK','BD','ES','JP','CN','RU','TR','KR','VN','AR','CL','CO','SG','NZ','CH','MY','IE','IT','NL','PT','PL','SE','NO','DK','KE','NP','IL','EG','QA','KW','OM','GH'];
  const window={FCLocale:{countries:valid,setCountry(code,options){events.push({code,options});values.set('fc-preferred-country',code);if(!options||options.source!=='auto')values.set('fc-country-user-selected','1');},getCountry(){return values.get('fc-preferred-country')||'IN';}}};
  const localStorage={getItem(k){return values.has(k)?values.get(k):null;},setItem(k,v){values.set(k,String(v));}};
  const fetch=url=>{fetchCalls++;assert.equal(url,'https://geo.friendlycalculator.in/country');if(deferred)return new Promise(resolve=>{releaseFetch=resolve;});if(reject)return Promise.reject(new Error('offline'));return Promise.resolve({ok:true,json:async()=>({countryCode})});};
  vm.runInNewContext(geo,{window,document,localStorage,fetch,location:{pathname},navigator:{language},Date,setTimeout});
  return new Promise(resolve=>setImmediate(()=>resolve({values,classes,events,fetchCalls,document,india,world,main,window,releaseGeo(code){if(releaseFetch)releaseFetch({ok:true,json:async()=>({countryCode:code})});}})));
}

test('country-specific homepage content is filtered by the active country',async()=>{
  const china=await harness({countryCode:'CN'});
  assert.match(china.document.style.textContent,/\[data-country\]:not\(\[data-country="CN"\]\)/);
  const india=await harness({countryCode:'IN'});
  assert.match(india.document.style.textContent,/\[data-country\]:not\(\[data-country="IN"\]\)/);
  assert.match(fs.readFileSync(path.join(root,'index.html'),'utf8'),/class="home-learning fc-india-only" data-country="IN"/);
  assert.match(fs.readFileSync(path.join(root,'index.html'),'utf8'),/<article data-country="US"><h3><a href="\/calculators\/401k-calculator.html">/);
});
test('IP-detected China activates CNY country context and keeps the global block visible',async()=>{
  const r=await harness({countryCode:'CN'});
  assert.equal(r.events[0].code,'CN');assert.equal(r.events[0].options.source,'auto');
  assert.equal(r.values.get('fc-preferred-country'),'CN');assert.equal(r.india.hidden,true);assert.equal(r.world.hidden,false);
  assert.match(r.document.getElementById('fc-country-experience').innerHTML,/Calculators for China/);
  assert.match(r.document.getElementById('fc-country-experience').innerHTML,/Browse countries and available tools/);
});

test('India visitors see India Top 20 instead of worldwide Top 20',async()=>{
  const r=await harness({countryCode:'IN'});
  assert.equal(r.events[0].code,'IN');assert.equal(r.india.hidden,false);assert.equal(r.world.hidden,true);
});

test('manual country preference is preserved and skips IP detection',async()=>{
  const r=await harness({saved:{'fc-country-user-selected':'1','fc-preferred-country':'GB'}});
  assert.equal(r.fetchCalls,0);assert.equal(r.events.length,0);assert.equal(r.india.hidden,true);
  assert.match(r.document.getElementById('fc-country-experience').innerHTML,/United Kingdom/);
});

test('older saved country preference is migrated as a manual choice',async()=>{
  const r=await harness({saved:{'fc-preferred-country':'GB'}});
  assert.equal(r.fetchCalls,0);assert.equal(r.events.length,0);
  assert.match(r.document.getElementById('fc-country-experience').innerHTML,/United Kingdom/);
});

test('manual country choice made while geo lookup is pending cannot be overwritten',async()=>{
  const r=await harness({deferred:true,countryCode:'IN'});
  r.window.FCLocale.setCountry('GB');
  r.releaseGeo('IN');
  await new Promise(resolve=>setImmediate(resolve));
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(r.values.get('fc-country-user-selected'),'1');
  assert.equal(r.values.get('fc-preferred-country'),'GB');
  assert.equal(r.events[0].code,'GB');
});
test('country hub path is authoritative and does not call the geo endpoint',async()=>{
  const r=await harness({pathname:'/uk/',countryCode:'IN'});
  assert.equal(r.fetchCalls,0);assert.equal(r.events[0].code,'GB');
});

test('failed lookup uses neutral global presentation rather than guessing a country',async()=>{
  const r=await harness({reject:true,language:'en-US'});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(r.events.length,0);assert.equal(r.india.hidden,true);assert.equal(r.world.hidden,false);
  assert.match(r.document.getElementById('fc-country-experience').innerHTML,/Choose your country/);
});

test('unsupported country code does not get applied',async()=>{
  const r=await harness({countryCode:'AQ'});
  assert.equal(r.events.length,0);assert.equal(r.india.hidden,true);assert.equal(r.world.hidden,false);
});

test('manual settings are explicitly marked by the shared locale API',()=>{
  assert.match(locale,/MANUAL_COUNTRY_KEY='fc-country-user-selected'/);
  assert.match(locale,/options\.source!=='auto'/);
  assert.match(locale,/countries:Object\.freeze\(Object\.keys\(COUNTRY_CURRENCY\)\)/);
});

test('shared shell loads the country module after the locale module',()=>{
  const l=shell.indexOf('localeScript.src="/assets/global-locale.js"');
  const g=shell.indexOf('geoScript.src="/assets/fc-geo.js');
  assert.ok(l>=0&&g>l);
});
