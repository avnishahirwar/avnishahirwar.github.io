const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

test('every generated equation page ships its calculator fields in static HTML', () => {
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'prerender-equation-forms.cjs'), '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, 'Run: node scripts/prerender-equation-forms.cjs\n' + r.stdout + r.stderr);
});
