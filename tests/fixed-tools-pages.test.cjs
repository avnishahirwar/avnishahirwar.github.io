const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || ['node_modules', 'assets', 'tests', 'scripts'].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}
test('every page with a fixed tool loads the framework and ships the tool markup in static HTML', () => {
  const bad = [];
  for (const f of walk(root, [])) {
    const h = fs.readFileSync(f, 'utf8');
    if (!/<div id="fc-tool"/.test(h)) continue;
    if (!/fc-fixed-tools\.js/.test(h)) bad.push(path.relative(root, f) + ' (framework script missing)');
    else if (!/<div id="fc-tool"[^>]*data-prerendered="1"/.test(h)) bad.push(path.relative(root, f) + ' (not prerendered; run node scripts/prerender-fixed-tools.cjs)');
  }
  assert.deepEqual(bad, []);
});
