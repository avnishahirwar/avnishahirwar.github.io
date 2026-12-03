const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const shell = fs.readFileSync(require('node:path').join(__dirname, '..', 'assets', 'site-shell.js'), 'utf8');

test('saved language preference persists on English fallback pages', () => {
  const supported = shell.match(/const supportedUiLocales=(\{[^;]+\});/);
  const resolver = shell.match(/const resolveUiLocale = \(\{[\s\S]*?\n\};/);
  assert.ok(supported, 'supported locale registry exists');
  assert.ok(resolver, 'shared locale resolver exists');
  const context = vm.createContext({});
  vm.runInContext(supported[0], context);
  vm.runInContext(resolver[0], context);
  const resolve = vm.runInContext('resolveUiLocale', context);
  const locales = vm.runInContext('supportedUiLocales', context);
  const choose = values => resolve({ currentDocumentLocale: 'en', supportedLocales: locales, ...values });

  assert.equal(choose({ pathLocale: '', savedUiLocale: 'hi' }), 'hi');
  assert.equal(choose({ pathLocale: '', savedUiLocale: 'hi', requestedUiLocale: 'de' }), 'hi');
  assert.equal(choose({ pathLocale: 'hi', savedUiLocale: 'fr' }), 'hi');
  assert.equal(choose({ pathLocale: 'uk', savedUiLocale: 'hi' }), 'uk');
  assert.equal(choose({ pathLocale: '', savedUiLocale: '', requestedUiLocale: '', currentDocumentLocale: 'en' }), 'en');
  assert.equal(choose({ pathLocale: '', savedUiLocale: '', requestedUiLocale: 'es' }), 'es');
});

test('all locale prefixes are stripped before switching to another language', () => {
  const codes = shell.match(/const localeCodes=(\[[\s\S]*?\]);/);
  const prefix = shell.match(/const localizedPathPrefix=new RegExp\([\s\S]*?\);/);
  assert.ok(codes && prefix, 'shared locale-prefix matcher exists');
  const context = vm.createContext({});
  vm.runInContext(codes[0], context);
  vm.runInContext(prefix[0], context);
  const matcher = vm.runInContext('localizedPathPrefix', context);
  const supported = vm.runInContext('localeCodes', context);
  assert.ok(supported.includes('uk'));
  assert.equal('/uk/calculators/age-calculator.html'.replace(matcher, ''), '/calculators/age-calculator.html');
  assert.equal('/hi/calculators/age-calculator.html'.replace(matcher, ''), '/calculators/age-calculator.html');
  assert.equal('/calculators/age-calculator.html'.replace(matcher, ''), '/calculators/age-calculator.html');
});
