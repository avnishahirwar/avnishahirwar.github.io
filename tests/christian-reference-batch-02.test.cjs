const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright-core');
const root=path.join(__dirname,'..');
const pages=['gross-net-income-tithe-calculator.html','firstfruits-offering-calculator.html','grace-giving-percentage-calculator.html','orthodox-pascha-date-calculator.html','mardi-gras-date-calculator.html','maundy-thursday-date-calculator.html','good-friday-date-calculator.html','holy-saturday-date-calculator.html','ascension-day-date-calculator.html','trinity-sunday-date-calculator.html','corpus-christi-date-calculator.html','christ-the-king-sunday-calculator.html','gaudete-laetare-sunday-calculator.html','epiphany-date-calculator.html','baptism-of-the-lord-date-calculator.html','transfiguration-sunday-calculator.html','all-saints-all-souls-date-calculator.html','liturgical-cycle-calculator.html','weekday-lectionary-cycle-calculator.html','advent-season-length-calculator.html'];
for(const file of pages){const html=fs.readFileSync(path.join(root,'calculators',file),'utf8');assert.match(html,/<h1\b/i,`${file} needs H1`);assert.match(html,/<meta name="description"/i,`${file} needs description`);assert.match(html,/rel="canonical"/i,`${file} needs canonical`);assert.match(html,/History and context/i,`${file} needs history/context`);assert.match(html,/FAQPage/i,`${file} needs FAQ schema`);assert.doesNotMatch(html,/<meta name="robots" content="noindex/i,`${file} must be indexable`);}
const base=process.env.FC_BASE_URL||'http://127.0.0.1:4175';
const cases=[
 ['gross-net-income-tithe-calculator.html',{gross:'60000',net:'48000',rate:'10',periods:'12'},/6,000/],
 ['firstfruits-offering-calculator.html',{base:'10000',rate:'5'},/500/],
 ['grace-giving-percentage-calculator.html',{income:'50000',rate:'12',periods:'12'},/6,000/],
 ['mardi-gras-date-calculator.html',{year:'2026'},/February 17, 2026/],
 ['maundy-thursday-date-calculator.html',{year:'2026'},/April 2, 2026/],
 ['good-friday-date-calculator.html',{year:'2026'},/April 3, 2026/],
 ['holy-saturday-date-calculator.html',{year:'2026'},/April 4, 2026/],
 ['ascension-day-date-calculator.html',{year:'2026'},/May 14, 2026/],
 ['trinity-sunday-date-calculator.html',{year:'2026'},/May 31, 2026/],
 ['epiphany-date-calculator.html',{year:'2026'},/January 6, 2026/],
 ['baptism-of-the-lord-date-calculator.html',{year:'2026'},/January 11, 2026/],
 ['transfiguration-sunday-calculator.html',{year:'2026'},/August 6, 2026/],
 ['liturgical-cycle-calculator.html',{year:'2026'},/Cycle[\s\S]*A/],
 ['weekday-lectionary-cycle-calculator.html',{year:'2026'},/Cycle[\s\S]*II/],
 ['advent-season-length-calculator.html',{year:'2026'},/26/]
];
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.FC_EXECUTABLE_PATH||'/usr/bin/chromium'});try{for(const [file,values,expected] of cases){const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(`${base}/calculators/${file}`,{waitUntil:'domcontentloaded'});await page.waitForTimeout(250);for(const [name,value] of Object.entries(values))await page.locator(`[data-church-kind] [name="${name}"]`).fill(value);await page.locator('[data-church-kind] + button').click();const output=(await page.locator('[data-church-output]').innerText()).trim();assert.equal(errors.length,0,`${file} page errors: ${errors.join('; ')}`);assert.ok(output.length>0,`${file} empty result`);assert.match(output,expected,`${file} unexpected result`);await page.close();}console.log(`Christian reference batch 02 regression: ${pages.length} pages and ${cases.length} browser cases passed`);}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
