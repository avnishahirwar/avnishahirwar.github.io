const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const runner = path.join(root, 'scripts', 'ai-ops-audit.cjs');
const report = path.join(root, 'reports', 'ai-ops-latest.json');
const markdown = path.join(root, 'reports', 'ai-ops-latest.md');

test('AI site operations audit is deterministic and read-only', () => {
  const output = execFileSync(process.execPath, [runner, '--json'], { cwd: root, encoding: 'utf8' });
  const data = JSON.parse(output);
  assert.equal(data.agent, 'friendly-calculator-site-ops');
  assert.equal(data.mode, 'deterministic-read-only');
  assert.ok(Number.isInteger(data.counts.html));
  assert.ok(Array.isArray(data.findings));
  assert.ok(data.boundaries.some(text => text.includes('No LLM call')));
  assert.ok(data.boundaries.some(text => text.includes('No page')));
  assert.ok(fs.existsSync(report));
  assert.ok(fs.existsSync(markdown));
});

test('operations agent definition uses a valid least-privilege frontmatter contract', () => {
  const file = fs.readFileSync(path.join(root, 'agents', 'friendly-calculator-site-ops.md'), 'utf8');
  assert.match(file, /^---\nname: friendly-calculator-site-ops\n/);
  assert.match(file, /model: inherit/);
  assert.match(file, /tools: \["Read", "Grep", "Glob", "Bash"\]/);
  assert.match(file, /## When to invoke/);
  assert.match(file, /## Output format/);
});
