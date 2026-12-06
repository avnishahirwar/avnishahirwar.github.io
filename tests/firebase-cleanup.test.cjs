'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const cleanup = fs.readFileSync('scripts/firebase-cleanup.sh', 'utf8');
const workflow = fs.readFileSync('.github/workflows/firebase-cleanup.yml', 'utf8');
const tokenHelper = fs.readFileSync('scripts/firebase-hosting-token.cjs', 'utf8');

test('preview cleanup is dry-run by default and requires two explicit apply confirmations', () => {
  assert.match(cleanup, /APPLY="\$\{APPLY:-false\}"/);
  assert.match(cleanup, /CONFIRM_PREVIEW_DELETION="\$\{CONFIRM_PREVIEW_DELETION:-false\}"/);
  assert.match(cleanup, /Both APPLY=true and CONFIRM_PREVIEW_DELETION=true are required/);
});

test('live and non-PR channels cannot be deleted', () => {
  assert.match(cleanup, /\[\[ "\$id" == live \]\] && continue/);
  assert.match(cleanup, /\^\s*pr-\(\[0-9\]\+\)\$/);
  assert.match(cleanup, /not a PR-number channel/);
});

test('open, unknown, young, and unexpired PR channels are protected', () => {
  assert.match(cleanup, /linked PR is open; preserve channel/);
  assert.match(cleanup, /PR state not verified/);
  assert.match(cleanup, /age < 604800/);
  assert.match(cleanup, /expiry_s > NOW/);
});

test('deletion uses the Firebase CLI force flag only after the eligibility checks', () => {
  const deleteIndex = cleanup.indexOf('firebase hosting:channel:delete');
  const ageIndex = cleanup.indexOf('age < 604800');
  const expiryIndex = cleanup.indexOf('expiry_s > NOW');
  assert.ok(deleteIndex > ageIndex);
  assert.ok(deleteIndex > expiryIndex);
  assert.match(cleanup, /hosting:channel:delete "\$id" --site "\$FIREBASE_SITE_ID" --project "\$FIREBASE_PROJECT_ID" --force/);
});

test('scheduled workflow is dry-run; manual deletion has two false-by-default gates', () => {
  assert.match(workflow, /schedule:/);
  assert.match(workflow, /cron: '30 19 \* \* \*'/);
  assert.match(workflow, /apply_deletions:[\s\S]*default: false/);
  assert.match(workflow, /confirm_deletion:[\s\S]*default: false/);
  assert.match(workflow, /github\.event_name == 'workflow_dispatch'/);
  assert.match(workflow, /FIREBASE_SERVICE_ACCOUNT_FRIENDLYCALCULATORIN/);
  assert.match(workflow, /pull-requests: read/);
});

test('Firebase access token is scoped to Hosting and never printed to logs', () => {
  assert.match(tokenHelper, /https:\/\/www\.googleapis\.com\/auth\/firebase\.hosting/);
  assert.match(tokenHelper, /process\.stdout\.write\(result\.access_token\)/);
  assert.doesNotMatch(tokenHelper, /console\.log/);
});
