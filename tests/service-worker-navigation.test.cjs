const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const sw = fs.readFileSync(new URL('../sw.js', 'file://' + __filename), 'utf8');
const navigation = sw.split("if (request.mode === 'navigate')")[1].split('// The calculator catalogue')[0];

test('navigation requests do not force a full browser-cache bypass', () => {
  assert.match(navigation, /cache:\s*'default'/);
  assert.doesNotMatch(navigation, /cache:\s*'reload'/);
  assert.doesNotMatch(navigation, /__fc_home_refresh/);
});

test('slow navigation requests time out and fall back to cached or offline content', () => {
  assert.match(navigation, /new AbortController\(\)/);
  assert.match(navigation, /setTimeout\(\(\) => controller\.abort\(\), 15000\)/);
  assert.match(navigation, /clearTimeout\(timeout\)/);
  assert.match(navigation, /caches\.match\(request\).*caches\.match\(OFFLINE_URL\)/s);
});

test('server overload and rate-limit navigation responses use cached or offline content', () => {
  assert.match(navigation, /response\.status === 429 \|\| response\.status >= 500/);
  assert.match(navigation, /caches\.match\(request\)[\s\S]*caches\.match\(OFFLINE_URL\)[\s\S]*\|\|\s*response/);
});
