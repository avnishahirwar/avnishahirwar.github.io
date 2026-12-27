// Renders key pages on a mobile viewport across locales, geo-country answers and saved countries; fails if any page is blank.
// Needs Playwright (npx playwright install chromium). Run: node scripts/check-no-blank-pages.cjs
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const pages=['/','/in/','/us/','/uk/','/ae/','/calculators/gst-calculator.html','/calculators/sip-calculator.html','/calculator/site-directory.html','/international/us-income-tax-calculator.html','/international/uae-end-of-service-gratuity-calculator.html','/hi/','/calculator/about.html'];
const locs=[['en-US','US'],['hi-IN','IN'],['en-GB','GB'],['zh-CN','CN']];
(async()=>{const b=await chromium.launch();let bad=0;
for(const [loc,geo] of locs){for(const stored of [null,'IN','US']){
const ctx=await b.newContext({viewport:{width:412,height:800},isMobile:true,locale:loc});
await ctx.addInitScript(([s])=>{try{if(s)localStorage.setItem('fc-preferred-country',s)}catch(e){}},[stored]);
const pg=await ctx.newPage();
await pg.route('**/*',r=>{const u=new URL(r.request().url());
 if(u.host==='geo.friendlycalculator.in')return r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({countryCode:geo,country:geo})});
 if(u.host!=='fc.test')return r.abort();let p=u.pathname;if(p.endsWith('/'))p+='index.html';let f=path.join(root,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.fulfill({status:404,body:''});
 const ct={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json'}[path.extname(f)]||'application/octet-stream';r.fulfill({body:fs.readFileSync(f),contentType:ct});});
for(const u of pages){await pg.goto('http://fc.test'+u,{waitUntil:'load'});await pg.waitForTimeout(1200);
 const r=await pg.evaluate(()=>({d:getComputedStyle(document.documentElement).display,h:document.documentElement.scrollHeight,t:document.body.innerText.length}));
 if(r.d==='none'||r.h<400||r.t<200){bad++;console.log('BLANK',loc,geo,stored,u,JSON.stringify(r));}}
await ctx.close();}}
console.log('done bad=',bad);await b.close();process.exit(bad?1:0);})();
