const test=require('node:test'),assert=require('node:assert'),cp=require('child_process'),path=require('path');
test('batch 19 sections are in sync',()=>{assert.strictEqual(cp.spawnSync('python3',['scripts/add-quality-batch-19.py','--check'],{cwd:path.join(__dirname,'..')}).status,0);});
