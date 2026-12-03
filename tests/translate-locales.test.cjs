const test = require('node:test');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

const script = pathToFileURL(path.join(__dirname, '..', 'scripts', 'translate-locales.mjs')).href;
let api;
test('load translator module', async () => {
  api = await import(script);
  assert.equal(typeof api.tokenizeHtml, 'function');
});

test('defaults to the Gemini free-tier-compatible endpoint and supports environment overrides', () => {
  const defaults = api.getTranslationConfig({});
  assert.equal(defaults.base, 'https://generativelanguage.googleapis.com/v1beta/openai');
  assert.equal(defaults.model, 'gemini-3.8-flash');
  assert.equal(defaults.key, '');
  const custom = api.getTranslationConfig({
    GEMINI_API_KEY: 'test-key',
    TRANSLATION_API_BASE: 'https://provider.example/v1/',
    TRANSLATION_MODEL: 'custom-model'
  });
  assert.deepEqual(custom, {
    base: 'https://provider.example/v1',
    key: 'test-key',
    model: 'custom-model'
  });
  const legacy = api.getTranslationConfig({ TRANSLATION_API_KEY: 'legacy-key' });
  assert.equal(legacy.key, 'legacy-key');
});

test('translator can target every configured non-English locale regardless of current public status', async () => {
  const catalogue = require('../config/language-catalogue.json');
  assert.equal(catalogue.locales.length, 50);
  assert.equal(catalogue.locales[0].code, catalogue.defaultLocale);
  const targets = await api.loadTranslationLocales();
  assert.equal(targets.length, 49);
  assert.ok(targets.some(x => x.code === 'hi'));
  assert.ok(targets.some(x => x.code === 'es'));
  assert.ok(targets.some(x => x.code === 'ar' && x.direction === 'rtl'));
  assert.equal(targets.some(x => x.code === 'en'), false);
});

test('HTML tokenization excludes executable and code contents but leaves their markup untouched', () => {
  const html = '<p>Translate me <strong>please</strong></p><script>const label="do not translate";</script><code>x + 2</code>';
  const pieces = api.tokenizeHtml(html);
  const texts = pieces.filter(x => x.type === 'text').map(x => x.value);
  assert.deepEqual(texts, ['Translate me ', 'please']);
  assert.equal(pieces.map(x => x.value).join(''), html);
});

test('English sitemap source loader returns indexable source files without localized fallback folders', async () => {
  const pages = await api.loadIndexableSources();
  assert.ok(pages.length > 500, 'large English sitemap page set is loaded');
  assert.ok(pages.includes('index.html'), 'English homepage is included');
  assert.ok(pages.some(page => page.startsWith('calculators/')), 'calculator pages are included');
  assert.ok(pages.every(page => !/^(?:hi|es|fr|de|pt|ar|id|bn|ta|zh|ur|ru)\//.test(page)), 'localized folders are excluded');
});

test('protected placeholders and numeric/formula tokens must survive exactly once', () => {
  const source = 'EMI {amount}: 12.5% on 120 months; ${result}';
  const protectedValue = api.protectedText(source);
  assert.ok(protectedValue.input.includes('ZXQKEEP'));
  assert.equal(api.restoreProtectedText(protectedValue.input, protectedValue.kept), source);
  assert.throws(() => api.restoreProtectedText('tokens removed', protectedValue.kept), /exactly once/);
});

test('draft translates visible text, SEO attributes and JSON-LD while preserving code and noindex', async () => {
  const source = '<!doctype html><html lang="en"><head><title>Hello world</title><meta name="robots" content="index,follow"><link rel="canonical" href="https://friendlycalculator.in/calculators/example.html"><meta name="description" content="English metadata"><meta property="og:title" content="Social title"></head><body><img alt="A calculator"><input type="text" placeholder="Enter amount" aria-label="Amount"><input type="number" value="123"><input type="submit" value="Calculate"><p>Calculate <b>your total</b>.</p><script>const x="Keep";</script><script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"Page name","description":"Page description","inLanguage":"en","publisher":{"@type":"Organization","name":"Friendly Calculator"}}</script></body></html>';
  const locale = { code: 'ar', direction: 'rtl', name: 'Arabic', nativeName: 'العربية' };
  const draft = await api.buildDraft(source, locale, async strings => strings.map(x => `X${x}X`));
  assert.match(draft, /<html lang="ar" dir="rtl">/);
  assert.match(draft, /<meta name="robots" content="noindex,nofollow">/);
  assert.match(draft, /MACHINE-TRANSLATED REVIEW DRAFT: DO NOT PUBLISH/);
  assert.doesNotMatch(draft, /content="index,follow"/);
  assert.match(draft, /content="XEnglish metadataX"/);
  assert.match(draft, /property="og:title" content="XSocial titleX"/);
  assert.match(draft, /alt="XA calculatorX"/);
  assert.match(draft, /placeholder="XEnter amountX" aria-label="XAmountX"/);
  assert.match(draft, /type="number" value="123"/);
  assert.match(draft, /type="submit" value="XCalculateX"/);
  assert.match(draft, /<script>const x="Keep";<\/script>/);
  assert.match(draft, /<b>Xyour totalX<\/b>/);
  assert.match(draft, /href="https:\/\/friendlycalculator\.in\/ar\/calculators\/example\.html"/);
  const schemaBlock = draft.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(schemaBlock);
  const schema = JSON.parse(schemaBlock[1]);
  assert.equal(schema.name, 'XPage nameX');
  assert.equal(schema.description, 'XPage descriptionX');
  assert.equal(schema.inLanguage, 'ar');
  assert.equal(schema.publisher.name, 'Friendly Calculator');
});

test('refuses empty translated output rather than silently erasing content', async () => {
  await assert.rejects(api.buildDraft('<p>Text</p>', { code: 'fr', direction: 'ltr' }, async () => ['']), /non-empty translated strings/);
});

test('fails closed when source HTML cannot receive noindex metadata', async () => {
  await assert.rejects(api.buildDraft('<p>Text</p>', { code: 'fr', direction: 'ltr' }, async strings => strings), /must contain both <html> and <head>/);
});
