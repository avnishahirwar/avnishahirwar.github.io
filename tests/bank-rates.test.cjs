const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path'),cp=require('child_process');
const root=path.join(__dirname,'..');const d=JSON.parse(fs.readFileSync(path.join(root,'data/home-loan-rates.json'),'utf8'));
test('every figure has an https official source and a valid verified date',()=>{
 assert.match(d.lastVerified,/^\d{4}-\d{2}-\d{2}$/);
 assert.ok(d.repo.source.startsWith('https://www.rbi.org.in/'));
 for(const b of d.banks){assert.ok(b.source.startsWith('https://'),b.name);assert.ok(b.note,b.name);}
});
test('pages are in sync with the data file and say the data is not live',()=>{
 assert.strictEqual(cp.spawnSync('node',['scripts/build-bank-rates.cjs','--check'],{cwd:root}).status,0);
 const h=fs.readFileSync(path.join(root,'calculators/home-loan-emi-calculator.html'),'utf8');
 const sec=h.match(/<!--fc-bank-rates:start-->[\s\S]*?<!--fc-bank-rates:end-->/)[0];
 assert.match(sec,/Not live data/);assert.doesNotMatch(sec,/live rate/i);
});
