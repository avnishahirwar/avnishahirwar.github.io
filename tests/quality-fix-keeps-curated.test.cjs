const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process');
test('quality-fix never noindexes curated pages and keeps them in the sitemap',()=>{
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'qf-'));fs.mkdirSync(path.join(d,'calculators'));
 fs.writeFileSync(path.join(d,'calculators/good.html'),'<html><head><meta name="robots" content="index,follow"></head></html>');
 fs.writeFileSync(path.join(d,'calculators/thin.html'),'<html><head></head></html>');
 fs.writeFileSync(path.join(d,'sitemap.xml'),'<urlset><url><loc>https://x.test/calculators/good.html</loc></url><url><loc>https://x.test/calculators/thin.html</loc></url></urlset>');
 const r=cp.spawnSync('node',[path.join(__dirname,'../scripts/quality-fix.js')],{cwd:d});assert.strictEqual(r.status,0,String(r.stderr));
 assert.ok(!/noindex/.test(fs.readFileSync(path.join(d,'calculators/good.html'),'utf8')));
 assert.ok(/noindex/.test(fs.readFileSync(path.join(d,'calculators/thin.html'),'utf8')));
 const sm=fs.readFileSync(path.join(d,'sitemap.xml'),'utf8');assert.ok(sm.includes('good.html'));assert.ok(!sm.includes('thin.html'));
});
