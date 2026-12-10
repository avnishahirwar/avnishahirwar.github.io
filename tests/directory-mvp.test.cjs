const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const page = fs.readFileSync(path.join(root, "directory/index.html"), "utf8");
const adminPage = fs.readFileSync(path.join(root, "directory/admin/index.html"), "utf8");
const api = fs.readFileSync(path.join(root, "supabase/functions/directory-api/index.ts"), "utf8");
const sql = fs.readFileSync(path.join(root, "supabase/migrations/20261210090000_directory_mvp.sql"), "utf8");
const atomicSql = fs.readFileSync(path.join(root, "supabase/migrations/20261210120000_directory_atomic_moderation.sql"), "utf8");
const intakeSql = fs.readFileSync(path.join(root, "supabase/migrations/20261210150000_directory_atomic_intake.sql"), "utf8");
const config = fs.readFileSync(path.join(root, "supabase/config.toml"), "utf8");
const denoConfig = fs.readFileSync(path.join(root, "supabase/functions/directory-api/deno.json"), "utf8");
const generator = fs.readFileSync(path.join(root, "scripts/build-site-directory.cjs"), "utf8");
const physicsGenerator = fs.readFileSync(path.join(root, "scripts/generate-physics-calculator-directory.cjs"), "utf8");
const siteDirectory = fs.readFileSync(path.join(root, "calculator/site-directory.html"), "utf8");
const physicsDirectory = fs.readFileSync(path.join(root, "calculator/physics-calculators.html"), "utf8");
const privacy = fs.readFileSync(path.join(root, "calculator/privacy.html"), "utf8");

test("directory landing page has canonical, accessible search and separate curated technology link", () => {
  assert.match(page, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/directory\/">/);
  assert.match(page, /id="searchForm"/);
  assert.match(page, /aria-live="polite"/);
  assert.match(page, /name="consent" type="checkbox" value="yes" required/);
  assert.match(page, /fc-cmp\.js/);
  assert.match(page, /assets\/site-shell\.css/);
  assert.match(page, /assets\/site-shell\.js/);
  assert.match(adminPage, /fc-cmp\.js/);
  assert.match(page, /href="\/technologies\/">curated Global Technology Directory/);
  assert.match(generator, /href="\/directory\/">/);
  assert.match(generator, /fc-cmp\.js/);
  assert.match(physicsGenerator, /fc-cmp\.js/);
  assert.match(siteDirectory, /fc-cmp\.js/);
  assert.match(physicsDirectory, /fc-cmp\.js/);
  assert.match(page, /node\.textContent\s*=\s*value/);
  assert.match(page, /ugc nofollow noopener noreferrer/);
  assert.match(privacy, /Business and services directory submissions/);
  assert.match(privacy, /Public phone numbers and email addresses are optional/);
  assert.doesNotMatch(page, /innerHTML\s*=\s*item\./);
});

test("moderation dashboard is noindex and delegates every privileged action to the server", () => {
  assert.match(adminPage, /noindex,nofollow/);
  assert.match(adminPage, /admin_queue/);
  assert.match(adminPage, /admin_review/);
  assert.doesNotMatch(adminPage, /service_role|SUPABASE_SECRET_KEYS|SUPABASE_SERVICE_ROLE_KEY/i);
});

test("API only returns approved, unexpired public listings and requires verified email for submissions", () => {
  assert.match(api, /\.eq\("status", "approved"\)/);
  assert.match(api, /expires_at\.is\.null,expires_at\.gt\./);
  assert.match(api, /email_confirmed_at/);
  assert.match(api, /action === "report"[\s\S]*?authenticate\(req, admin\)[\s\S]*?directory_create_report/);
  assert.match(page, /session\?\.user[\s\S]*?email_confirmed_at[\s\S]*?before reporting a listing/);
  assert.match(api, /body\.consent !== true/);
  assert.match(intakeSql, /submission_consent\x27,true/);
  assert.match(intakeSql, /pending_review/);
  assert.match(api, /app_metadata\?\.role === "admin"/);
  assert.match(api, /admin_review_report/);
  assert.match(api, /rpc\("directory_review_owner_request"/);
  assert.ok(atomicSql.includes("r.request_type = 'remove'"));
  assert.match(api, /reserve_directory_rate_limit/);
  assert.match(api, /rpc\("directory_create_report"/);
  assert.match(api, /rpc\("directory_create_submission"/);
  assert.match(api, /rpc\("directory_create_owner_request"/);
  assert.doesNotMatch(api, /x-real-ip/i);
  assert.match(intakeSql, /directory_create_submission/);
  assert.match(intakeSql, /directory_create_report/);
  assert.match(intakeSql, /directory_create_owner_request/);
  assert.match(config, /\[functions\.directory-api\][\s\S]*verify_jwt = false/);
  assert.match(denoConfig, /"nodeModulesDir"\s*:\s*"auto"/);
});

test("database isolates all directory tables from browser roles", () => {
  for (const table of ["directory_listings","directory_listing_requests","directory_listing_reports","directory_listing_events","directory_rate_limits"]) {
    assert.match(sql, new RegExp("alter table public\\." + table + " enable row level security"));
  }
  assert.match(sql, /revoke all on public\.directory_listings[\s\S]*from anon, authenticated/);
  assert.match(sql, /grant all on public\.directory_listings[\s\S]*to service_role/);
  assert.match(sql, /grant execute on function public\.reserve_directory_rate_limit[\s\S]*to service_role/);
  assert.match(sql, /grant usage, select on sequence public\.directory_listing_events_id_seq to service_role/);
});


test("moderation transitions are atomic and restricted to the service role", () => {
  for (const name of ["directory_moderate_listing", "directory_review_owner_request", "directory_review_report"]) {
    const functionStart = atomicSql.indexOf("create or replace function public." + name);
    assert.notEqual(functionStart, -1, name + " SQL function exists");
    const nextFunction = atomicSql.indexOf("create or replace function public.", functionStart + 1);
    const block = atomicSql.slice(functionStart, nextFunction < 0 ? atomicSql.length : nextFunction);
    assert.match(block, /language plpgsql security definer/i);
    assert.match(block, /set search_path = pg_catalog, public/i);
    assert.match(block, /insert into public\.directory_listing_events/i);
  }
  assert.match(api, /rpc\("directory_moderate_listing"/);
  assert.match(api, /rpc\("directory_review_owner_request"/);
  assert.match(api, /rpc\("directory_review_report"/);
  assert.match(atomicSql, /revoke all on function public\.directory_moderate_listing[\s\S]*from public, anon, authenticated/);
  assert.match(atomicSql, /grant execute on function public\.directory_review_owner_request[\s\S]*to service_role/);
  assert.match(atomicSql, /for update/i);
});
