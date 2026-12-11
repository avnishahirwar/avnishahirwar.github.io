const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const geo = fs.readFileSync(path.join(root, 'assets/fc-geo.js'), 'utf8');
const locale = fs.readFileSync(path.join(root, 'assets/global-locale.js'), 'utf8');
const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
const workflow = fs.readFileSync(path.join(root, '.github/workflows/deploy-pages.yml'), 'utf8');
const health = fs.readFileSync(path.join(root, '.github/workflows/site-health.yml'), 'utf8');

function harness({ pathname = '/', language = 'en-IN', timezone = 'Asia/Kolkata',
  token = '', savedChoice = '', savedCountry = '', ipCountry = 'IN' } = {}) {
  const local = new Map([
    ['fc-country-user-selected', savedChoice],
    ['fc-preferred-country', savedCountry]
  ]);
  const session = new Map();
  const nodes = {
    india: { hidden: false },
    world: { hidden: false },
    learning: { hidden: false },
    heading: { textContent: 'Free Online Calculators for India and Worldwide' },
    intro: { textContent: 'India-focused tools.' },
    banner: null
  };
  const applied = [];
  let fetchCalls = 0;
  let resolveFetch;
  const document = {
    documentElement: { dataset: {} },
    head: { appendChild() {} },
    body: { firstChild: null, insertBefore(node) {
      if (node.id === 'fc-country-edition-banner') nodes.banner = node;
    } },
    querySelector(selector) {
      if (selector === '.home-learning') return nodes.learning;
      if (selector === '.home-intro h1') return nodes.heading;
      if (selector === '.home-intro .page-wrap > p') return nodes.intro;
      if (selector === 'header.fc-global-header') return null;
      return null;
    },
    querySelectorAll() { return []; },
    getElementById(id) {
      if (id === 'top-20-calculators') return nodes.india;
      if (id === 'world-top-20-calculators') return nodes.world;
      if (id === 'fc-country-edition-banner') return nodes.banner;
      return null;
    },
    createElement(tag) {
      return {
        tagName: tag.toUpperCase(), id: '', className: '', hidden: false,
        children: [], attributes: {}, textContent: '', href: '',
        setAttribute(k, v) { this.attributes[k] = v; },
        appendChild(child) { this.children.push(child); },
        querySelector(selector) {
          if (selector === '.fc-country-edition-title') return this.children.find(x => x.className === 'fc-country-edition-title') || null;
          if (selector === '.fc-country-edition-description') return this.children.find(x => x.className === 'fc-country-edition-description') || null;
          if (selector === '.fc-country-edition-link') return this.children.find(x => x.className === 'fc-country-edition-link') || null;
          return null;
        }
      };
    }
  };
  const window = {
    __fcCountryExperienceStarted: false,
    FC_IPINFO_TOKEN: token,
    FCLocale: {
      country: savedCountry || 'IN',
      getCountry() { return this.country; },
      setCountry(code) { this.country = code; applied.push(code); return true; }
    },
    localStorage: {
      getItem(k) { return local.get(k) || null; },
      setItem(k, v) { local.set(k, String(v)); }
    },
    sessionStorage: {
      getItem(k) { return session.get(k) || null; },
      setItem(k, v) { session.set(k, String(v)); }
    },
    addEventListener() {}
  };
  const navigator = { language, languages: [language] };
  const IntlStub = {
    DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: timezone, locale: language }) }),
    DisplayNames: Intl.DisplayNames
  };
  const fetch = token ? () => {
    fetchCalls++;
    return new Promise(resolve => {
      resolveFetch = () => resolve({ ok: true, json: async () => ({ country_code: ipCountry }) });
    });
  } : undefined;

  vm.runInNewContext(geo, {
    window, document, navigator, location: { pathname }, Intl: IntlStub,
    fetch, encodeURIComponent, Date, JSON, Promise
  });
  return {
    window, document, nodes, local, session, applied,
    get fetchCalls() { return fetchCalls; },
    finishFetch: () => resolveFetch && resolveFetch()
  };
}

test('shared site shell loads locale, IPinfo config and country experience site-wide', () => {
  assert.match(shell, /global-locale\.js/);
  assert.match(shell, /ipinfo-config\.js/);
  assert.match(shell, /fc-geo\.js\?v=20261211-country-v1/);
  assert.match(locale, /countryPathMatch=.*in|us|uk|au/);
  assert.match(locale, /pathCountry&&!explicitCountryChoice/);
  assert.match(locale, /localStorage\.setItem\('fc-country-user-selected','1'\)/);
  assert.match(workflow, /secrets\.IPINFO_LITE_TOKEN/);
  assert.match(workflow, /IPinfo Lite client configuration/);
  assert.match(health, /fc-country-experience\.test\.cjs/);
});

test('India visitors see India top calculators and hide the worldwide top-20 list', () => {
  const h = harness({ language: 'en-IN', timezone: 'Asia/Kolkata' });
  assert.equal(h.nodes.india.hidden, false);
  assert.equal(h.nodes.world.hidden, true);
  assert.equal(h.nodes.learning.hidden, false);
  assert.equal(h.window.FCCountryExperience.getCountry(), 'IN');
});

test('China visitors do not see India-specific homepage content', () => {
  const h = harness({ language: 'zh-CN', timezone: 'Asia/Shanghai' });
  assert.equal(h.nodes.india.hidden, true);
  assert.equal(h.nodes.world.hidden, false);
  assert.equal(h.nodes.learning.hidden, true);
  assert.match(h.nodes.heading.textContent, /China/);
  assert.equal(h.window.FCCountryExperience.getCountry(), 'CN');
});

test('unknown browser region uses a global homepage instead of assuming the US', () => {
  const h = harness({ language: 'en', timezone: 'America/Chicago' });
  assert.equal(h.nodes.india.hidden, true);
  assert.equal(h.nodes.world.hidden, false);
  assert.equal(h.nodes.learning.hidden, true);
  assert.equal(h.window.FCCountryExperience.getCountry(), '');
  assert.doesNotMatch(h.nodes.heading.textContent, /United States/);
});

test('country-specific URLs retain the country encoded in the URL', () => {
  const h = harness({ pathname: '/uk/', language: 'en-IN', timezone: 'Asia/Kolkata', token: 'test-token' });
  assert.equal(h.nodes.india.hidden, false);
  assert.equal(h.fetchCalls, 0);
  assert.equal(h.window.FCCountryExperience.getCountry(), 'GB');
});

test('manual country choice prevents IP lookup and remains selected', () => {
  const h = harness({ savedChoice: '1', savedCountry: 'IN', token: 'test-token', language: 'zh-CN' });
  assert.equal(h.fetchCalls, 0);
  assert.equal(h.nodes.india.hidden, false);
  assert.equal(h.nodes.world.hidden, true);
  assert.equal(h.window.FCCountryExperience.getCountry(), 'IN');
});

test('IPinfo country response updates country defaults and hides India content for China', async () => {
  const h = harness({ token: 'domain-restricted-test-token', language: 'en', timezone: 'America/Chicago', ipCountry: 'CN' });
  assert.equal(h.fetchCalls, 1);
  h.finishFetch();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.window.FCCountryExperience.getCountry(), 'CN');
  assert.deepEqual(h.applied, ['CN']);
  assert.equal(h.nodes.india.hidden, true);
  assert.equal(h.nodes.world.hidden, false);
});

test('manual choice made while IP lookup is pending is not overwritten', async () => {
  const h = harness({ token: 'domain-restricted-test-token', language: 'en', timezone: 'America/Chicago', ipCountry: 'CN' });
  assert.equal(h.fetchCalls, 1);
  h.window.localStorage.setItem('fc-country-user-selected', '1');
  h.window.localStorage.setItem('fc-preferred-country', 'IN');
  h.finishFetch();
  await new Promise(resolve => setImmediate(resolve));
  assert.notDeepEqual(h.applied, ['CN']);
  assert.equal(h.window.FCCountryExperience.getCountry(), '');
});
