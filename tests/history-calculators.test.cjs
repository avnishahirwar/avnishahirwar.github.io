const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),cp=require('child_process');
const H=require('../assets/history-core.js');
const slugs=['julian-to-gregorian-date-converter','day-of-week-for-historical-date-calculator','reign-length-calculator','indian-eras-year-converter'];
test('Julian Day Number reference values',()=>{
  assert.equal(H.gJDN(2000,1,1),2451545);assert.equal(H.jJDN(1582,10,4),2299160);assert.equal(H.gJDN(1582,10,15),2299161);
  assert.deepEqual(H.fromJDN(H.jJDN(1917,10,25),false),{y:1917,m:11,d:7});
  assert.deepEqual(H.fromJDN(H.jJDN(1752,9,2),false),{y:1752,m:9,d:13});
  assert.equal(H.DN[H.weekday(H.gJDN(1947,8,15))],'Friday');assert.equal(H.DN[H.weekday(H.jJDN(1492,10,12))],'Friday');
});
test('reign length and century helpers',()=>{
  const r=H.ymd({y:1837,m:6,d:20},{y:1901,m:1,d:22});assert.deepEqual([r.years,r.months,r.days],[63,7,2]);
  assert.equal(H.century(1900).n,19);assert.equal(H.century(2001).n,21);assert.equal(H.century(0-326).n,4);
  assert.equal(H.ord(21),'21st');assert.equal(H.ord(112),'112th');
});
test('generator output is current and pages are indexable, listed in the sitemap and the hub',()=>{
  assert.equal(cp.spawnSync('python3',['scripts/add-history-calculators.py','--check'],{cwd:__dirname+'/..'}).status,0);
  const sm=fs.readFileSync(__dirname+'/../sitemap.xml','utf8'),hub=fs.readFileSync(__dirname+'/../calculator/history-calculators.html','utf8');
  for(const s of slugs){const h=fs.readFileSync(__dirname+'/../calculators/'+s+'.html','utf8');
    assert.match(h,/content="index,follow/);assert.ok(h.includes('rel="canonical" href="https://friendlycalculator.in/calculators/'+s+'.html"'));
    assert.ok(sm.includes('/calculators/'+s+'.html</loc>'),s+' in sitemap');assert.ok(hub.includes('/calculators/'+s+'.html'),s+' in hub');}
});
