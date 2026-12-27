const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../assets/fc-geo.js'), 'utf8');

function boot(language, url = 'https://localhost/', options = {}) {
  const listeners = {};
  const elements = {};
  function element(tag) {
    return { tag, hidden: false, children: [], textContent: '', events: {},
      setAttribute() {}, addEventListener(type, cb) { this.events[type] = cb; },
      appendChild(child) { this.children.push(child); }, replaceChildren() { this.children = []; }, focus() {} };
  }
  const parent = { insertBefore(child) { elements[child.id] = child; } };
  elements['top-20-calculators'] = Object.assign(element('section'), { parentNode: parent });
  elements['world-top-20-calculators'] = Object.assign(element('section'), { parentNode: parent });
  const location = new URL(url);
  const history = { pushState(_state, _title, value) { update(value); }, replaceState(_state, _title, value) { update(value); } };
  function update(value) { const next = new URL(value, location.href); location.href = next.href; }
  const document = { readyState: 'complete', getElementById(id) { if (elements[id]) return elements[id]; return elements['fc-local-tools']?.children.find(child => child.id === id); }, createElement: element };
  const window = { location, history, fetch: options.fetch, addEventListener(type, callback) { listeners[type] = callback; } };
  vm.runInNewContext(source, { Intl, URL, URLSearchParams, navigator: { language }, document, window });
  return { elements, location, listeners };
}

test('network location selects a shareable country URL without hiding world content', async () => {
  const page = boot('en-US', 'https://friendlycalculator.in/', { fetch: async () => ({ ok: true, text: async () => 'loc=IN\n' }) });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(page.location.search, '?country=in');
  assert.equal(page.elements['fc-local-tools'].children[0].textContent, 'Calculators for India');
  assert.equal(page.elements['world-top-20-calculators'].hidden, false);
});
test('explicit URL takes precedence over location and keeps both sections visible', () => {
  const page = boot('en-US', 'https://friendlycalculator.in/?country=cn');
  assert.equal(page.elements['fc-local-tools'].children[0].textContent, 'Calculators for China');
  assert.equal(page.elements['top-20-calculators'].hidden, false);
  assert.equal(page.elements['world-top-20-calculators'].hidden, false);
});
test('browser region is used when network location is unavailable', async () => {
  const page = boot('en-US', 'https://friendlycalculator.in/', { fetch: async () => { throw new Error('unavailable'); } });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(page.location.search, '?country=us');
});
test('country selector supports all countries and changes the URL without removing world content', () => {
  const page = boot('en-US');
  const select = page.elements['fc-local-tools'].children[3];
  assert.equal(select.children.length, 250);
  for (const code of ['IN', 'CN', 'IS', 'AF', 'ZW', 'FJ']) assert.ok(select.children.some(option => option.value === code));
  select.value = 'CN'; select.events.change();
  assert.equal(page.location.search, '?country=cn');
  assert.equal(page.elements['fc-local-tools'].children[0].textContent, 'Calculators for China');
  assert.equal(page.elements['world-top-20-calculators'].hidden, false);
});
test('country hubs remain available and no preference is stored locally', () => {
  const page = boot('de-DE', 'https://localhost/?country=de');
  assert.equal(page.elements['fc-local-tools'].children.at(-1).children[0].href, '/international/germany/');
  assert.doesNotMatch(source, /localStorage/);
});
