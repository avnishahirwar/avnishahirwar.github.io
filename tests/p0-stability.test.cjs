const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const shell = read("assets/site-shell.js");
const country = read("assets/fc-country-experience.js");
const geo = read("assets/fc-geo.js");
const shellCss = read("assets/site-shell.css");

 test("startup is content-first and has no full-page hiding guard", () => {
  assert.match(shellCss, /html,body\{display:block!important;visibility:visible!important;opacity:1!important\}/);
  assert.doesNotMatch(shell, /document\.(documentElement|body)\.style\.(display|visibility|opacity)\s*=\s*["']none/i);
  assert.doesNotMatch(country, /document\.(documentElement|body)\.style\.(display|visibility|opacity)\s*=\s*["']none/i);
  assert.doesNotMatch(geo, /document\.(documentElement|body)\.style\.(display|visibility|opacity)\s*=\s*["']none/i);
});

test("country detection never changes the public URL or blocks global tools", () => {
  assert.match(country, /Country is a preference signal, never a content gate/);
  assert.doesNotMatch(country, /location\.(reload|replace|assign)\s*\(/);
  assert.doesNotMatch(country, /display\s*:\s*none\s*!important/);
  assert.doesNotMatch(geo, /display\s*:\s*none\s*!important/);
});

test("optional network work is bounded and has a browser fallback", () => {
  assert.match(shell, /window\.FCNetwork/);
  assert.match(shell, /AbortController/);
  assert.match(shell, /setTimeout\(\(\) => controller\.abort\(\), timeoutMs\)/);
  assert.match(shell, /safeFetch\("\/assets\/calculator-search-index\.json"/);
  assert.match(country, /setTimeout\(\(\) => controller\.abort\(\), 1500\)/);
  assert.match(country, /announce\(code, "browser-fallback"\)/);
  assert.match(country, /\.finally\(\(\) =>/);
});

test("startup does not force a reload or redirect", () => {
  assert.doesNotMatch(shell, /location\.reload\s*\(/);
  assert.doesNotMatch(country, /location\.(reload|replace|assign)\s*\(/);
  assert.doesNotMatch(geo, /location\.(reload|replace|assign)\s*\(/);
});
