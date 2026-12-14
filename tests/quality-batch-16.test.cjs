const test=require('node:test'),assert=require('node:assert'),cp=require('child_process'),path=require('path');
test('batch 16 reference sections are in sync',()=>{assert.strictEqual(cp.spawnSync('python3',['scripts/add-quality-batch-16.py','--check'],{cwd:path.join(__dirname,'..')}).status,0);});
