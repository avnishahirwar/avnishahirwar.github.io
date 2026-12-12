const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const {chromium}=require('playwright-core');const root=path.join(__dirname,'..');
const pages=['bible-word-verse-count-calculator.html','chronological-bible-reading-plan-calculator.html','mcheyne-bible-reading-plan-calculator.html','bible-in-90-days-calculator.html','new-testament-30-days-chapter-calculator.html','psalms-proverbs-daily-reading-calculator.html','sermon-length-word-count-calculator.html','worship-service-setlist-timing-calculator.html','sunday-school-teacher-child-ratio-calculator.html','vbs-supply-budget-calculator.html','church-planting-launch-budget-calculator.html','church-building-campaign-pledge-calculator.html','missionary-support-raising-calculator.html','christian-school-tuition-scholarship-calculator.html','seminary-credit-hour-tuition-cost-calculator.html','youth-group-camp-registration-bus-cost-calculator.html','church-small-group-multiplication-rate-calculator.html','first-time-visitor-retention-rate-calculator.html','church-sound-seating-capacity-calculator.html','church-parking-lot-space-requirement-calculator.html'];
for(const file of pages){const html=fs.readFileSync(path.join(root,'calculators',file),'utf8');assert.match(html,/<h1\b/i,`${file} needs H1`);assert.match(html,/<meta name="description"/i,`${file} needs description`);assert.match(html,/rel="canonical"/i,`${file} needs canonical`);assert.match(html,/History and context/i,`${file} needs history/context`);assert.match(html,/FAQPage/i,`${file} needs FAQ schema`);assert.doesNotMatch(html,/<meta name="robots" content="noindex/i,`${file} must be indexable`);}
const base=process.env.FC_BASE_URL||'http://127.0.0.1:4175';const cases=[
 ['bible-word-verse-count-calculator.html',{words:'31000',verses:'1000',wpm:'150',days:'10'},/206\.67/],
 ['chronological-bible-reading-plan-calculator.html',{units:'300',days:'90',minutes:'4'},/3\.33/],
 ['mcheyne-bible-reading-plan-calculator.html',{tracks:'4',units:'3',minutes:'4',days:'365'},/48/],
 ['bible-in-90-days-calculator.html',{pages:'1200',minutes:'2'},/13\.33/],
 ['new-testament-30-days-chapter-calculator.html',{chapters:'260',minutes:'4'},/8\.67/],
 ['psalms-proverbs-daily-reading-calculator.html',{psalms:'1',psalmMinutes:'4',proverbs:'1',proverbMinutes:'2'},/6/],
 ['sermon-length-word-count-calculator.html',{words:'1800',wpm:'130',target:'20'},/13\.85/],
 ['worship-service-setlist-timing-calculator.html',{songs:'4',songMinutes:'5',readings:'10',sermon:'25',transitions:'5'},/60/],
 ['sunday-school-teacher-child-ratio-calculator.html',{children:'24',ratio:'6',reserve:'0'},/4/],
 ['vbs-supply-budget-calculator.html',{participants:'80',days:'5',daily:'4',fixed:'1000'},/2,600/],
 ['church-planting-launch-budget-calculator.html',{venue:'20000',staff:'40000',equipment:'10000',outreach:'5000',contingency:'0'},/75,000/],
 ['church-building-campaign-pledge-calculator.html',{target:'300000',donors:'100',pledge:'2000'},/200,000/],
 ['missionary-support-raising-calculator.html',{need:'3000',committed:'1000',gift:'100'},/20/],
 ['christian-school-tuition-scholarship-calculator.html',{tuition:'12000',scholarship:'3000',months:'9'},/1,000/],
 ['seminary-credit-hour-tuition-cost-calculator.html',{credits:'30',price:'600',fees:'1000'},/19,000/],
 ['youth-group-camp-registration-bus-cost-calculator.html',{participants:'40',registration:'150',buses:'2',busCost:'1000',fixed:'500'},/8,500/],
 ['church-small-group-multiplication-rate-calculator.html',{start:'10',end:'12',newGroups:'4'},/20/],
 ['first-time-visitor-retention-rate-calculator.html',{visitors:'60',returning:'18'},/30/],
 ['church-sound-seating-capacity-calculator.html',{area:'900',seatArea:'15',microphones:'4',instruments:'4',playback:'2'},/60/],
 ['church-parking-lot-space-requirement-calculator.html',{attendees:'180',occupancy:'2.5',spaceArea:'320'},/72/]
];
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.FC_EXECUTABLE_PATH||'/usr/bin/chromium'});try{for(const [file,values,expected] of cases){const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(`${base}/calculators/${file}`,{waitUntil:'domcontentloaded'});await page.waitForTimeout(250);for(const [name,value] of Object.entries(values))await page.locator(`[data-church-kind] [name="${name}"]`).fill(value);await page.locator('[data-church-kind] + button').click();const output=(await page.locator('[data-church-output]').innerText()).trim();assert.equal(errors.length,0,`${file} page errors: ${errors.join('; ')}`);assert.ok(output.length>0,`${file} empty result`);assert.match(output,expected,`${file} unexpected result`);await page.close();}console.log(`Church planning batch 03 regression: ${pages.length} pages and ${cases.length} browser cases passed`);}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
