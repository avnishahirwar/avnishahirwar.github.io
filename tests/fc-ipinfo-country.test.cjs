const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const geo = fs.readFileSync(path.join(root, 'assets/fc-geo.js'), 'utf8');
const locale = fs.readFileSync(path.join(root, 'assets/global-locale.js'), 'utf8');
const workflow = fs.readFileSync(path.join(root, '.github/workflows/deploy-pages.yml'), 'utf8');
const homepage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

function runGeo({ token = '', savedChoice = '', savedCountry = '', countryCode = 'US' } = {}) {
  const values = new Map([
    ['fc-country-user-selected', savedChoice],
    ['fc-preferred-country', savedCountry]
  ]);
  const classes = new Set();
  const style = { id: '', textContent: '' };
  const document = {
    head: { appendChild(node) { if (node.id === 'fc-geo-style') this.style = node; } },
    documentElement: { classList: {
      toggle(name, enabled) { enabled ? classes.add(name) : classes.delete(name); }
    } },
    getElementById() { return null; },
    createElement() { return { id: '', textContent: '' }; }
  };
  let fetchCalls = 0;
  const applied = [];
  const listeners = {};
  const window = {
    FC_IPINFO_TOKEN: token,
    FCLocale: { setCountry(code) { applied.push(code); } },
    addEventListener(name, fn) { listeners[name] = fn; }
  };
  const localStorage = {
    getItem(key) { return values.get(key) || null; },
    setItem(key, value) { values.set(key, value); }
  };
  const fetch = async url => {
    fetchCalls++;
    assert.match(url, /^https:\/\/api\.ipinfo\.io\/lite\/me\?token=/);
    return { ok: true, json: async () => ({ country_code: countryCode }) };
  };
  vm.runInNewContext(geo, { window, document, localStorage, fetch, Intl, encodeURIComponent });
  return Promise.resolve().then(() => Promise.resolve()).then(() => ({ fetchCalls, applied, classes, style: document.style || style, values, listeners }));
}

test('homepage loads the generated IPinfo config before country detection', () => {
  assert.match(homepage, /ipinfo-config\.js[^>]*><\/script><script src="\/assets\/fc-geo\.js\?v=2"/);
  assert.match(workflow, /secrets\.IPINFO_LITE_TOKEN/);
  assert.match(workflow, /assets\/ipinfo-config\.js/);
});

test('IP country detection applies supported country through the existing locale API', async () => {
  const result = await runGeo({ token: 'domain-restricted-test-token', countryCode: 'GB' });
  assert.equal(result.fetchCalls, 1);
  assert.deepEqual(result.applied, ['GB']);
  assert.ok(result.classes.has('fc-intl'));
});

test('manual country selection prevents future IP-based overrides', async () => {
  const result = await runGeo({ token: 'domain-restricted-test-token', savedChoice: '1', savedCountry: 'IN' });
  assert.equal(result.fetchCalls, 0);
  assert.deepEqual(result.applied, []);
  assert.ok(result.classes.has('fc-in'));
});

test('unsupported IP country does not overwrite the existing country preference', async () => {
  const result = await runGeo({ token: 'domain-restricted-test-token', countryCode: 'AQ' });
  assert.equal(result.fetchCalls, 1);
  assert.deepEqual(result.applied, []);
});

test('manual country selector records an explicit preference marker', () => {
  assert.match(locale, /localStorage\.setItem\('fc-country-user-selected','1'\)/);
});
