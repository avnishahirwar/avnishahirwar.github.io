const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const registry=fs.readFileSync(path.join(root,'assets/fc-country-registry.js'),'utf8');
const geo=fs.readFileSync(path.join(root,'assets/fc-geo.js'),'utf8');
const locale=fs.readFileSync(path.join(root,'assets/global-locale.js'),'utf8');
const shell=fs.readFileSync(path.join(root,'assets/site-shell.js'),'utf8');
const home=fs.readFileSync(path.join(root,'index.html'),'utf8');
const china=fs.readFileSync(path.join(root,'cn/index.html'),'utf8');
const directory=fs.readFileSync(path.join(root,'international/countries/index.html'),'utf8');
const privacy=fs.readFileSync(path.join(root,'calculator/privacy.html'),'utf8');
test('CLDR registry covers 200+ country/territory codes and key currencies',()=>{
 const box={window:{}};vm.runInNewContext(registry,box);const d=box.window.FCCountryRegistry;
 assert.ok(d.countryCodes.length>=200);assert.equal(d.currencyByCountry.IN,'INR');assert.equal(d.currencyByCountry.US,'USD');assert.equal(d.currencyByCountry.CN,'CNY');
 assert.ok(d.currencyCodes.includes('INR'));assert.ok(d.currencyCodes.includes('USD'));assert.ok(d.currencyCodes.includes('CNY'));
});
test('GeoJS country response configures China and does not persist the visitor IP',async()=>{
 const classes=new Set(['fc-country-pending']),local=new Map(),banner={hidden:true},copy={textContent:''},link={textContent:'',href:''};
 const document={readyState:'complete',documentElement:{dataset:{},classList:{toggle:(n,v)=>v?classes.add(n):classes.delete(n),remove:n=>classes.delete(n),add:n=>classes.add(n)}},head:{appendChild(){}},getElementById:id=>id==='fc-country-experience'?banner:id==='fc-country-experience-copy'?copy:id==='fc-country-experience-link'?link:null,createElement:()=>({id:'',textContent:''})};
 const window={FCCountryRegistry:{countryCodes:['IN','US','CN'],currencyByCountry:{IN:'INR',US:'USD',CN:'CNY'}},FCLocale:{country:'WORLD',getCountry(){return this.country;},setCountry(c){this.country=c;}},dispatchEvent(){},addEventListener(){}};
 const context={window,document,localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,String(v))},fetch:async u=>{assert.equal(u,'https://get.geojs.io/v1/ip/country.json');return{ok:true,json:async()=>({country:'CN',ip:'198.51.100.10'})};},navigator:{language:'en-US'},Intl,Date,Set,Map,CustomEvent:function(t,o){this.type=t;this.detail=o.detail;}};
 vm.runInNewContext(geo,context);await new Promise(r=>setImmediate(r));
 assert.equal(document.documentElement.dataset.fcCountry,'CN');assert.equal(window.FCLocale.country,'CN');assert.equal(link.href,'/cn/');assert.ok(classes.has('fc-intl'));
 assert.equal(local.get('fc-auto-country'),'CN');assert.equal(local.has('fc-auto-ip'),false);
});
test('manual selection bypasses the GeoJS request',async()=>{
 const local=new Map([['fc-country-user-selected','1'],['fc-preferred-country','IN']]),classes=new Set();
 const document={readyState:'complete',documentElement:{dataset:{},classList:{toggle:(n,v)=>v?classes.add(n):classes.delete(n),remove:n=>classes.delete(n),add:n=>classes.add(n)}},head:{appendChild(){}},getElementById(){return null;},createElement(){return{id:'',textContent:''};}};
 let calls=0;const window={FCCountryRegistry:{countryCodes:['IN','US'],currencyByCountry:{IN:'INR',US:'USD'}},FCLocale:{country:'IN',getCountry(){return this.country;},setCountry(c){this.country=c;}},dispatchEvent(){},addEventListener(){}};
 const context={window,document,localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,String(v))},fetch:async()=>{calls++;throw Error('unexpected');},navigator:{language:'en-US'},Intl,Date,Set,Map,CustomEvent:function(t,o){this.type=t;this.detail=o.detail;}};
 vm.runInNewContext(geo,context);await new Promise(r=>setImmediate(r));assert.equal(calls,0);assert.equal(document.documentElement.dataset.fcCountry,'IN');assert.ok(classes.has('fc-in'));
});
test('lookup failure shows Global instead of assuming the United States',async()=>{
 const local=new Map(),document={readyState:'complete',documentElement:{dataset:{},classList:{toggle(){},remove(){},add(){}}},head:{appendChild(){}},getElementById(){return null;},createElement(){return{id:'',textContent:''};}};
 const window={FCCountryRegistry:{countryCodes:['IN','US'],currencyByCountry:{IN:'INR',US:'USD'}},FCLocale:{country:'IN',getCountry(){return this.country;},setCountry(c){this.country=c;}},dispatchEvent(){},addEventListener(){}};
 const context={window,document,localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,String(v))},fetch:async()=>({ok:false}),navigator:{language:'en'},Intl,Date,Set,Map,CustomEvent:function(t,o){this.type=t;this.detail=o.detail;}};
 vm.runInNewContext(geo,context);await new Promise(r=>setImmediate(r));assert.equal(document.documentElement.dataset.fcCountry,'WORLD');assert.equal(window.FCLocale.country,'WORLD');
});
test('manual country override marker and country-change event are wired',()=>{
 assert.match(locale,/fc-country-user-selected/);assert.match(locale,/fc:countrychange/);assert.match(locale,/COUNTRY_CURRENCY\.WORLD='USD'/);
});
test('shared shell builds country/currency options and bootstraps geolocation',()=>{
 assert.match(shell,/Intl\.DisplayNames/);assert.match(shell,/fc-country-registry\.js/);assert.match(shell,/fc-geo\.js/);
});
test('homepage hides India-only blocks for non-India and filters local calculator search',()=>{
 assert.match(home,/data-country-content="IN"/);assert.match(home,/id="fc-country-experience"/);assert.match(home,/fcCountryAllowsCalculator/);assert.match(home,/fc-country-pending/);
});
test('China hub is Chinese-language and discloses missing verified China tax tools',()=>{
 assert.match(china,/<html lang="zh-CN">/);assert.match(china,/friendlycalculator\.in\/cn\//);assert.match(china,/尚未发布经过核实的中国个人所得税/);
 assert.match(directory,/data-name="china"[^>]*>[\s\S]*?<a href="\/cn\/">Open country hub/);
});
test('privacy policy discloses third-party country lookup and IP processing',()=>{
 assert.match(privacy,/Country-level location and regional display/);assert.match(privacy,/provider receives your IP address/);
});

test('manual country selection made while GeoJS is in flight is never overwritten',async()=>{
 const local=new Map(),listeners={},classes=new Set();
 const storage={getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,String(v))};
 const document={readyState:'complete',documentElement:{dataset:{},classList:{toggle:(n,v)=>v?classes.add(n):classes.delete(n),remove:n=>classes.delete(n),add:n=>classes.add(n)}},head:{appendChild(){}},getElementById(){return null;},createElement(){return{id:'',textContent:''};}};
 let resolveLookup;const pending=new Promise(resolve=>{resolveLookup=resolve;});
 const window={addEventListener(n,fn){listeners[n]=fn;},dispatchEvent(e){if(listeners[e.type])listeners[e.type](e);}};
 window.FCLocale={country:'IN',getCountry(){return this.country;},setCountry(code){this.country=code;storage.setItem('fc-preferred-country',code);window.dispatchEvent(new CustomEvent('fc:countrychange',{detail:{country:code}}));}};
 const context={window,document,localStorage:storage,fetch:()=>pending,navigator:{language:'en-US'},Intl,Date,Set,Map,
  CustomEvent:function(type,options){this.type=type;this.detail=options.detail;}};
 vm.runInNewContext(geo,context);
 storage.setItem('fc-country-user-selected','1');
 window.FCLocale.setCountry('IN');
 resolveLookup({ok:true,json:async()=>({country:'CN',ip:'198.51.100.11'})});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(document.documentElement.dataset.fcCountry,'IN');
 assert.equal(window.FCLocale.country,'IN');
});
test('country restrictions cover homepage, header, site search and full calculator catalogue',()=>{
 const header=fs.readFileSync(path.join(root,'assets/site-shell.js'),'utf8');
 const siteSearch=fs.readFileSync(path.join(root,'assets/site-search.js'),'utf8');
 const catalogue=fs.readFileSync(path.join(root,'calculator/site-directory.html'),'utf8');
 assert.match(home,/fcCountryAllowsCalculator/);
 assert.match(header,/fcHeaderCountryAllows/);
 assert.match(siteSearch,/countryAllows/);
 assert.match(catalogue,/fcDirectoryCountryAllows/);
});
test('privacy notice documents GeoJS IP use without a false no-receipt claim',()=>{
 assert.match(privacy,/GeoJS uses your IP address to resolve the country/);
 assert.match(privacy,/does not intentionally store the raw IP address/);
});
