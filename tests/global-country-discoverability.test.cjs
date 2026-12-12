const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const geo = fs.readFileSync(path.join(root, 'assets/fc-geo.js'), 'utf8');
const country = fs.readFileSync(path.join(root, 'assets/fc-country-experience.js'), 'utf8');
const search = fs.readFileSync(path.join(root, 'assets/site-search.js'), 'utf8');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const physics = fs.readFileSync(path.join(root, 'calculator/physics-calculators.html'), 'utf8');
const directoryPage = fs.readFileSync(path.join(root, 'calculator/site-directory.html'), 'utf8');
const index = JSON.parse(fs.readFileSync(path.join(root, 'assets/site-search-index.json'), 'utf8'));

test('World Top 20 appears first in homepage source', () => {
  const worldPosition = home.indexOf('id="world-top-20-calculators"');
  const indiaPosition = home.indexOf('id="top-20-calculators"');
  assert.ok(worldPosition >= 0 && indiaPosition >= 0 && worldPosition < indiaPosition);
});

test('India and World Top 20 remain visible for visitors in every country', () => {
  assert.ok(geo.includes('#top-20-calculators{display:block!important}'));
  assert.ok(geo.includes('#world-top-20-calculators{display:block!important}'));
  assert.ok(!geo.includes('#top-20-calculators{display:none!important}'));
  assert.ok(!geo.includes('#world-top-20-calculators{display:none!important}'));
});

test('country tagging never hides public links or country sections', () => {
  assert.ok(country.includes('data-fc-country-auto'));
  assert.doesNotMatch(country, /fc-country-content-scope|display:none!important/);
  assert.doesNotMatch(geo, /display:none!important/);
  assert.match(country, /allowsUrl: function \\(\\)\\s*\\{[\\s\\S]*?return true;/);
  assert.match(search, /function countryAllows\\(\\)\\s*\\{[\\s\\S]*?return true;/);
});
test('worldwide search indexes 195 country names and normalizes accents', () => {
  assert.ok(search.includes("normalize('NFD')"));
  assert.ok(search.includes("(r.k||'')"));
  const directory = index.find(item => item.u === 'https://friendlycalculator.in/international/countries/');
  assert.ok(directory && directory.k);
  for (const name of ['Afghanistan','India','Pakistan','China','United States','United Kingdom','Côte d\'Ivoire','Cote d\'Ivoire','Zimbabwe']) {
    assert.ok(directory.k.toLowerCase().includes(name.toLowerCase()), 'Missing searchable country: ' + name);
  }
});

test('country directory has one canonical search route and both China hubs are discoverable', () => {
  const urls = index.map(item => item.u);
  assert.equal(new Set(urls).size, urls.length);
  assert.ok(urls.includes('https://friendlycalculator.in/international/china/'));
  assert.ok(urls.includes('https://friendlycalculator.in/zh/international/china/'));
  assert.ok(!urls.includes('https://friendlycalculator.in/international/countries/index.html'));
});

test('country geo script is deferred to avoid blocking first render', () => {
  assert.ok(home.includes('<script src="/assets/fc-geo.js?v=3" defer>'));
});

test('Physics and main calculator directories retain the consent manager loader', () => {
  const loader = '<script src="/assets/fc-cmp.js?v=20261208-cmp-v1" defer></script>';
  assert.ok(physics.includes(loader));
  assert.ok(directoryPage.includes(loader));
});

test('manual country personalization never injects CSS that hides another public country section', () => {
  assert.ok(country.includes('Country is a personalization signal only'));
  assert.doesNotMatch(country, /fc-country-content-scope|display:none!important|data-region="in".*display:none/);
  assert.match(country, /allowsUrl: function \(\)\s*\{[\s\S]*?return true;/);
});
