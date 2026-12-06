const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const cname = fs.readFileSync(path.join(root, 'CNAME'), 'utf8').trim();
const firebase = JSON.parse(fs.readFileSync(path.join(root, 'firebase.json'), 'utf8'));
const productionWorkflow = fs.readFileSync(
  path.join(root, '.github', 'workflows', 'firebase-hosting-merge.yml'),
  'utf8'
);
const previewWorkflow = fs.readFileSync(
  path.join(root, '.github', 'workflows', 'firebase-hosting-preview.yml'),
  'utf8'
);
const auditScript = fs.readFileSync(
  path.join(root, 'scripts', 'audit-firebase-hosting-releases.sh'),
  'utf8'
);
const auditWorkflow = fs.readFileSync(
  path.join(root, '.github', 'workflows', 'firebase-preview-release-audit.yml'),
  'utf8'
);
const tokenScript = fs.readFileSync(
  path.join(root, 'scripts', 'firebase-readonly-token.cjs'),
  'utf8'
);

test('GitHub Pages custom domain remains the canonical Friendly Calculator domain', () => {
  assert.equal(cname, 'friendlycalculator.in');
});

test('Firebase deployment target remains explicitly scoped to the existing Hosting site', () => {
  assert.equal(firebase.hosting?.site, 'friendlycalculatorin');
});

test('production deployment remains main-only and serializes live releases', () => {
  assert.match(productionWorkflow, /branches:\s*\n\s*- main/);
  assert.match(productionWorkflow, /channelId:\s*live/);
  assert.match(productionWorkflow, /concurrency:/);
  assert.match(productionWorkflow, /cancel-in-progress:\s*false/);
  assert.match(productionWorkflow, /timeout-minutes:\s*20/);
  assert.doesNotMatch(productionWorkflow, /pull_request:/);
});

test('Firebase preview inventory is read-only and paginates all releases', () => {
  assert.match(auditScript, /\/channels\?pageSize=100/);
  assert.match(auditScript, /\/releases\?pageSize=100/);
  assert.match(auditScript, /channels\/\$channel_id\/releases\?pageSize=100/);
  assert.match(auditScript, /channelReleases/);
  assert.match(auditScript, /nextPageToken/);
  assert.match(auditScript, /Read-only inventory/);
  assert.match(auditScript, /printf '%s\\n'/);
  assert.doesNotMatch(auditScript, /echo \"- Project: `\\$FIREBASE_PROJECT_ID`\"/);
  assert.doesNotMatch(auditScript, /curl[^\n]*-X\s+DELETE/i);
  assert.doesNotMatch(auditScript, /hosting:channel:delete|versions\/[^\s]+.*DELETE/i);
  assert.match(auditWorkflow, /Firebase Hosting preview release audit/);
  assert.match(auditWorkflow, /firebase-readonly-token\.cjs/);
  assert.doesNotMatch(auditWorkflow, /google-github-actions\/auth/);
  assert.match(tokenScript, /firebase\.readonly/);
  assert.match(tokenScript, /urn:ietf:params:oauth:grant-type:jwt-bearer/);
  assert.match(auditWorkflow, /upload-artifact@v4/);
});

test('production deployment failures produce a structured run summary', () => {
  assert.match(productionWorkflow, /Summarize failed production deployment/);
  assert.match(productionWorkflow, /if:\s*failure\(\)/);
  assert.match(productionWorkflow, /GITHUB_STEP_SUMMARY/);
  assert.match(productionWorkflow, /DEPLOY_RUN_ID/);
});

test('Firebase preview runs are bounded and report failures with PR context', () => {
  assert.match(previewWorkflow, /timeout-minutes:\s*10/);
  assert.match(previewWorkflow, /concurrency:/);
  assert.match(previewWorkflow, /cancel-in-progress:\s*true/);
  assert.match(previewWorkflow, /Summarize failed preview deployment/);
  assert.match(previewWorkflow, /if:\s*failure\(\)/);
  assert.match(previewWorkflow, /GITHUB_STEP_SUMMARY/);
  assert.match(previewWorkflow, /printf '%s\\n'/);
  assert.match(previewWorkflow, /PR_NUMBER/);
  assert.match(previewWorkflow, /PREVIEW_CHANNEL/);
});
