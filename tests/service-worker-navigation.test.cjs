const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const sw = fs.readFileSync(new URL('../sw.js', 'file://' + __filename), 'utf8');

test('navigation requests do not force a full browser-cache bypass', () => {
  assert.match(sw, /cache:\s*'default'/);
  assert.doesNotMatch(sw, /new Request\(request, \{ cache:\s*'reload'/);
  assert.doesNotMatch(sw, /__fc_home_refresh/);
});

test('slow navigation requests time out and fall back to cached or offline content', () => {
  assert.match(sw, /new AbortController\(\)/);
  assert.match(sw, /setTimeout\(\(\) => controller\.abort\(\), 15000\)/);
  assert.match(sw, /clearTimeout\(timeout\)/);
  assert.match(sw, /caches\.match\(request\).*caches\.match\(OFFLINE_URL\)/s);
});

test('server overload and rate-limit navigation responses use cached or offline content', () => {
  assert.match(sw, /response\.status === 429 \|\| response\.status >= 500/);
  assert.match(sw, /caches\.match\(request\)[\s\S]*caches\.match\(OFFLINE_URL\)[\s\S]*\|\|\s*response/);
});
