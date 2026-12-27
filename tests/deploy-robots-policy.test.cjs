'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('Pages deploy preserves source robots directives', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/deploy-pages.yml'), 'utf8');
  assert.doesNotMatch(workflow, /sed\s+-i[^\n]*noindex[^\n]*index/i, 'deploy must not rewrite noindex to index');
  assert.match(workflow, /Preserve each page's source robots policy/);
});

test('non-search utility pass uses noindex follow and never deletes paths', () => {
  const script = fs.readFileSync(path.join(root, 'scripts/hold-nonsearch-pages.cjs'), 'utf8');
  assert.match(script, /noindex,follow/);
  assert.match(script, /never deletes or moves/);
  assert.doesNotMatch(script, /unlink|rmSync|renameSync/);
});
