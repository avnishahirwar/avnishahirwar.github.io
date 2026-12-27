'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

const migration = read('supabase/migrations/20261227072500_calculator_creator_listings.sql');
const api = read('supabase/functions/calculator-listings/index.ts');
const studioHtml = read('custom-calculator/index.html');
const studioJs = read('assets/custom-calculator-studio.js');
const directoryHtml = read('community-calculators/index.html');
const directoryJs = read('assets/community-calculators.js');
const marketplaceHtml = read('marketplace/index.html');
const adminHtml = read('calculator/admin-calculator-listings.html');
const sitemap = read('sitemap.xml');
const siteShell = read('assets/site-shell.js');
const homepage = read('index.html');

test('listing table is private by default and has forced RLS', () => {
  assert.match(migration, /create table if not exists public\.calculator_listings/i);
  assert.match(migration, /enable row level security/i);
  assert.match(migration, /force row level security/i);
  assert.match(migration, /revoke all on table public\.calculator_listings from anon, authenticated/i);
  assert.match(migration, /grant all on table public\.calculator_listings to service_role/i);
  assert.match(migration, /status text not null default 'pending'/i);
  assert.match(migration, /unique \(source_save_id\)/i);
});

test('server checks owner, verified email and trusted admin metadata', () => {
  assert.match(api, /auth\.getUser\(token\)/);
  assert.match(api, /email_confirmed_at/);
  assert.match(api, /\.eq\("user_id", user\.id\)/);
  assert.match(api, /app_metadata\?\.role === "admin"/);
  assert.match(api, /\.eq\("status", "approved"\)/);
  assert.match(api, /five calculators in 24 hours/i);
  assert.match(api, /status: "pending"/);
});

test('public endpoints do not return private submissions', () => {
  assert.match(api, /async function publicDirectory[\s\S]*?\.eq\("status", "approved"\)/);
  assert.match(api, /async function publicDetail[\s\S]*?\.eq\("status", "approved"\)/);
  assert.match(api, /if \(!data\) return reply\(req, \{ error: "This calculator listing was not found or is not public\." \}, 404\)/);
  assert.match(api, /if \(!isAdmin\) return reply\(req, \{ error: "Admin access is required\." \}, 403\)/);
  assert.doesNotMatch(api, /\beval\s*\(|new Function\s*\(/);
});

test('listing form submits only saved Studio calculators with creator declarations', () => {
  for (const id of [
    'listing-title', 'listing-category', 'listing-creator-name',
    'listing-description', 'listing-methodology', 'listing-sample-inputs',
    'listing-sample-output', 'listing-rights-confirm', 'listing-privacy-confirm',
    'submit-calculator-listing', 'listing-history'
  ]) assert.ok(studioHtml.includes('id="' + id + '"'), 'Missing form control: ' + id);
  assert.match(studioJs, /sourceSaveId:id/);
  assert.match(studioJs, /action:'submit'/);
  assert.match(studioJs, /item\.config\?\.mode!=='custom'/);
  assert.match(studioJs, /action:'mine'/);
  assert.match(studioJs, /action:'withdraw'/);
  assert.match(studioJs, /Approved · Live/);
});

test('community directory provides search, detail, embedded preview and share URL', () => {
  assert.match(directoryHtml, /rel="canonical" href="https:\/\/friendlycalculator\.in\/community-calculators\//);
  assert.match(directoryHtml, /id="listing-search"/);
  assert.match(directoryHtml, /id="listing-category"/);
  assert.match(directoryJs, /searchParams\.set\('slug'/);
  assert.match(directoryJs, /action:'directory'|request\('directory'/);
  assert.match(directoryJs, /request\('detail'/);
  assert.match(directoryJs, /custom-calculator\/view\.html/);
  assert.match(directoryHtml, /id="copy-listing-url"/);
  assert.match(directoryJs, /\.textContent\s*=/);
  assert.doesNotMatch(directoryJs, /\.innerHTML\s*=/);
  assert.match(directoryJs, /canonical\.href=url/);
});

test('admin review route is noindex and calls protected server actions', () => {
  assert.match(adminHtml, /name="robots" content="noindex,nofollow"/);
  assert.match(adminHtml, /app_metadata\?\.role!=='admin'/);
  assert.match(adminHtml, /api\('admin-list'\)/);
  assert.match(adminHtml, /api\('admin-review'/);
  assert.match(adminHtml, /act\('Approve & publish','approved'/);
  assert.match(adminHtml, /act\('Request changes','changes_requested'/);
  assert.match(adminHtml, /act\('Reject','rejected'/);
  assert.match(adminHtml, /status:'suspended'/);
});

test('creator marketplace and public directory are connected without paid checkout language', () => {
  assert.match(marketplaceHtml, /Create and submit a calculator/);
  assert.match(marketplaceHtml, /Browse approved calculators/);
  assert.match(marketplaceHtml, /quality review/i);
  assert.match(marketplaceHtml, /community-calculators/);
  assert.match(sitemap, /https:\/\/friendlycalculator\.in\/community-calculators\//);
  assert.doesNotMatch(sitemap, /admin-calculator-listings/);
  assert.match(homepage, /href="\/marketplace\/">list your calculator/);
  assert.match(siteShell, /Creator Marketplace","\/marketplace\//);
  assert.match(siteShell, /Community Calculators","\/community-calculators\//);
});

test('browser JavaScript and inline admin code parse', () => {
  assert.doesNotThrow(() => new vm.Script(studioJs, { filename: 'custom-calculator-studio.js' }));
  assert.doesNotThrow(() => new vm.Script(directoryJs, { filename: 'community-calculators.js' }));
  assert.doesNotThrow(() => new vm.Script(siteShell, { filename: 'site-shell.js' }));
  const inlineScripts = [...adminHtml.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
  assert.equal(inlineScripts.length, 1, 'Expected one admin inline script');
  assert.doesNotThrow(() => new vm.Script(inlineScripts[0][1], { filename: 'admin-calculator-listings.html' }));
});
