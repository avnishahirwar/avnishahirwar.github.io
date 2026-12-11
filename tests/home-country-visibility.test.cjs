const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require('node:path').join(__dirname, '../assets/fc-geo.js'), 'utf8');
function boot(language, saved = '', options = {}) {
  const listeners = {};
  const elements = {};
  function element(tag) {
    return {
      tag, hidden: false, children: [], textContent: '',
      setAttribute() {}, addEventListener() {}, appendChild(child) { this.children.push(child); },
      replaceChildren() { this.children = []; }
    };
  }
  const parent = { insertBefore(child) { elements[child.id] = child; } };
  elements['top-20-calculators'] = Object.assign(element('section'), { parentNode: parent });
  elements['world-top-20-calculators'] = Object.assign(element('section'), { parentNode: parent });
  const storage = { value: saved, getItem() { return this.value; } };
  const context = {
    Intl, navigator: { language }, localStorage: storage,
    document: { readyState: 'complete', getElementById: id => elements[id], createElement: element },
    window: { location: { hostname: options.hostname || 'localhost' }, fetch: options.fetch,
      addEventListener(type, callback) { listeners[type] = callback; } }
  };
  vm.runInNewContext(source, context);
  return { elements, storage, listeners };
}

test('network location suggests a country without saving it', async () => {
  const page = boot('en-US', '', { hostname: 'friendlycalculator.in', fetch: async () => ({ ok: true, text: async () => 'loc=IN\n' }) });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(page.elements['fc-local-tools'].children[0].textContent, 'Calculators for India');
  assert.equal(page.storage.value, '');
});

test('saved country takes precedence over network location', async () => {
  const page = boot('en-US', 'CN', { hostname: 'friendlycalculator.in', fetch: async () => ({ ok: true, text: async () => 'loc=IN\n' }) });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(page.elements['fc-local-tools'].children[0].textContent, 'Calculators for China');
});

test('unavailable network location falls back to browser region', async () => {
  const page = boot('en-US', '', { hostname: 'friendlycalculator.in', fetch: async () => { throw new Error('unavailable'); } });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(page.elements['fc-local-tools'].children[0].textContent, 'Calculators for United States');
});

test('India preference shows India tools without the mixed worldwide section', () => {
  const { elements } = boot('en-US', 'IN');
  assert.equal(elements['top-20-calculators'].hidden, false);
  assert.equal(elements['world-top-20-calculators'].hidden, true);
  assert.equal(elements['fc-local-tools'].children[0].textContent, 'Calculators for India');
});

test('China falls back to general tools and hides the India and mixed sections', () => {
  const { elements } = boot('zh-CN');
  assert.equal(elements['top-20-calculators'].hidden, true);
  assert.equal(elements['world-top-20-calculators'].hidden, true);
  assert.equal(elements['fc-local-tools'].children[0].textContent, 'Calculators for China');
  assert.match(elements['fc-local-tools'].children[4].textContent, /not available yet/);
});

test('country selector includes countries and territories beyond the original short list', () => {
  const { elements } = boot('en-US');
  const select = elements['fc-local-tools'].children[3];
  assert.equal(select.children.length, 250);
  for (const code of ['IN', 'CN', 'IS', 'AF', 'ZW', 'FJ']) {
    assert.ok(select.children.some(option => option.value === code), code);
  }
});

test('countries with an available hub link to their own hub', () => {
  const { elements } = boot('de-DE', 'DE');
  const links = elements['fc-local-tools'].children.at(-2).children;
  assert.equal(links[0].href, '/international/germany/');
  assert.ok(links.some(link => link.href === '/international/'));
  assert.ok(links.some(link => link.href === '/calculator/site-directory.html'));
});

test('changing the saved country updates the homepage', () => {
  const page = boot('en-US');
  page.storage.value = 'IN';
  page.listeners['fc:localechange']();
  assert.equal(page.elements['top-20-calculators'].hidden, false);
  assert.equal(page.elements['fc-local-tools'].children[0].textContent, 'Calculators for India');
  page.storage.value = 'CN';
  page.listeners['fc:localechange']();
  assert.equal(page.elements['top-20-calculators'].hidden, true);
  assert.equal(page.elements['fc-local-tools'].children[0].textContent, 'Calculators for China');
});
