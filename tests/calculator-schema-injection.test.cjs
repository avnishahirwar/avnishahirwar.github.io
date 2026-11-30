'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
const blockStart = shell.indexOf('function getCalculatorSchemaPageContext(){');
const blockEnd = shell.indexOf('/* Localized, dated small-savings rate notes', blockStart);
assert.ok(blockStart >= 0 && blockEnd > blockStart, 'shared calculator schema functions should exist');
const schemaCode = shell.slice(blockStart, blockEnd);

function makeScript(data) {
  return {
    type: 'application/ld+json',
    textContent: typeof data === 'string' ? data : JSON.stringify(data),
    dataset: {}
  };
}

function makeHarness(options = {}) {
  const pathName = options.path || '/calculators/sample-calculator.html';
  const currentUrl = 'https://friendlycalculator.in' + pathName;
  const scripts = (options.scripts || []).map(makeScript);
  const appended = [];
  const robots = (options.robots || []).map(content => ({ content }));
  const summaryText = options.question || 'What does this calculator do?';
  const answerText = options.answer === undefined ? 'It calculates an estimate from the values entered.' : options.answer;
  const summary = { textContent: summaryText };
  const answer = { textContent: answerText };
  const detail = {
    children: [summary, answer],
    querySelector(selector) {
      return selector === ':scope > summary' || selector === 'summary' ? summary : null;
    }
  };
  const faqRoot = {
    querySelectorAll(selector) {
      return selector === 'details' && options.visibleFaq ? [detail] : [];
    }
  };
  const heading = {
    textContent: options.heading || 'Sample Calculator',
    closest() { return faqRoot; },
    parentElement: faqRoot
  };
  const canonical = options.canonical === null ? null : {
    href: options.canonical || currentUrl
  };
  const document = {
    title: (options.heading || 'Sample Calculator') + ' | Friendly Calculator',
    documentElement: { lang: options.language || 'en-IN' },
    head: {
      appendChild(script) {
        appended.push(script);
        scripts.push(script);
      }
    },
    createElement(tagName) {
      return { tagName: String(tagName).toUpperCase(), type: '', textContent: '', dataset: {} };
    },
    querySelector(selector) {
      if (selector === 'link[rel="canonical"]') return canonical;
      if (selector === 'main h1,h1') return heading;
      if (selector === 'meta[name="description"]') return { content: 'A concise calculator description.' };
      return null;
    },
    querySelectorAll(selector) {
      if (selector === 'script[type="application/ld+json"]') return scripts;
      if (selector === 'meta[name="robots"],meta[name="googlebot"]') return robots;
      if (selector === '.faq,.faq-section,[data-faq],section[id*="faq" i]') {
        return options.visibleFaq ? [faqRoot] : [];
      }
      if (selector === 'h2,h3') {
        return options.visibleFaq ? [{ ...heading, textContent: 'Frequently asked questions' }] : [];
      }
      return [];
    }
  };
  const window = { location: { pathname: pathName, href: currentUrl } };
  vm.runInNewContext(schemaCode, { document, window, URL, JSON, Array, Object, RegExp }, { timeout: 1000 });
  return { scripts, appended };
}

function parsedScripts(scripts) {
  return scripts.map(script => {
    try { return JSON.parse(script.textContent); } catch { return null; }
  }).filter(Boolean);
}

function findEntities(value, type, found = []) {
  if (!value || typeof value !== 'object') return found;
  if (Array.isArray(value)) {
    value.forEach(item => findEntities(item, type, found));
    return found;
  }
  const types = Array.isArray(value['@type']) ? value['@type'] : [value['@type']];
  if (types.includes(type)) found.push(value);
  Object.values(value).forEach(item => findEntities(item, type, found));
  return found;
}

{
  const { scripts, appended } = makeHarness();
  const apps = parsedScripts(scripts).flatMap(data => findEntities(data, 'WebApplication'));
  assert.equal(apps.length, 1, 'a calculator page without static app markup should receive one WebApplication');
  assert.equal(apps[0].name, 'Sample Calculator');
  assert.equal(apps[0].offers.price, '0');
  assert.equal(apps[0].isAccessibleForFree, true);
  assert.equal(apps[0].applicationCategory, 'UtilitiesApplication');
  assert.equal(apps[0].inLanguage, 'en-IN');
  assert.equal(apps[0]['@id'], 'https://friendlycalculator.in/calculators/sample-calculator.html#softwareapplication');
  assert.equal(appended.length, 1);
}

{
  const staticGraph = {
    '@context': 'https://schema.org',
    '@graph': [{
      '@type': 'WebApplication',
      name: 'BMI Calculator',
      applicationCategory: 'HealthApplication',
      url: 'https://friendlycalculator.in/calculators/bmi-calculator.html'
    }]
  };
  const { scripts, appended } = makeHarness({
    path: '/calculators/bmi-calculator.html',
    heading: 'BMI Calculator',
    scripts: [staticGraph]
  });
  const normalized = parsedScripts(scripts).flatMap(data => findEntities(data, 'WebApplication'));
  assert.equal(normalized.length, 1, 'normalizing static markup must not create a second application entity');
  assert.equal(normalized[0].offers.price, '0', 'missing free offer price should be filled');
  assert.equal(normalized[0].isAccessibleForFree, true);
  assert.equal(normalized[0].operatingSystem, 'Any');
  assert.equal(normalized[0].inLanguage, 'en-IN');
  assert.equal(normalized[0].provider.name, 'Friendly Calculator');
  assert.equal(appended.length, 0, 'an existing application script should be updated in place');
}

{
  const paid = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Paid Example',
    offers: { '@type': 'Offer', price: '4.99', priceCurrency: 'USD' }
  };
  const { scripts, appended } = makeHarness({ scripts: [paid] });
  const normalized = parsedScripts(scripts).flatMap(data => findEntities(data, 'SoftwareApplication'));
  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].offers.price, '4.99', 'existing non-zero prices must never be overwritten');
  assert.equal(normalized[0].isAccessibleForFree, false);
  assert.equal(normalized[0].offers.priceCurrency, 'USD');
  assert.equal(appended.length, 0);
}

{
  const pricedBySpecification = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Subscription Example',
    offers: {
      '@type': 'Offer',
      priceSpecification: { '@type': 'PriceSpecification', price: '19.99', priceCurrency: 'EUR' }
    }
  };
  const { scripts, appended } = makeHarness({ scripts: [pricedBySpecification] });
  const normalized = parsedScripts(scripts).flatMap(data => findEntities(data, 'SoftwareApplication'));
  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].offers.price, '19.99', 'priceSpecification must remain a paid offer, not become free');
  assert.equal(normalized[0].offers.priceCurrency, 'EUR');
  assert.equal(normalized[0].isAccessibleForFree, false);
  assert.equal(appended.length, 0);
}

{
  const { scripts, appended } = makeHarness({
    path: '/calculators/noindex-example.html',
    robots: ['noindex,follow'],
    visibleFaq: true
  });
  assert.equal(scripts.length, 0, 'noindex calculator pages should not receive generated app or FAQ schema');
  assert.equal(appended.length, 0);
}

{
  const { scripts, appended } = makeHarness({
    path: '/calculators/alias.html',
    canonical: 'https://friendlycalculator.in/calculators/canonical.html',
    visibleFaq: true
  });
  assert.equal(scripts.length, 0, 'non-canonical aliases should not receive generated schema');
  assert.equal(appended.length, 0);
}

{
  const { scripts, appended } = makeHarness({ visibleFaq: true });
  const faqs = parsedScripts(scripts).flatMap(data => findEntities(data, 'FAQPage'));
  assert.equal(faqs.length, 1, 'visible FAQ details should produce exactly one FAQPage entity');
  assert.equal(faqs[0].mainEntity.length, 1);
  assert.equal(faqs[0].mainEntity[0].name, 'What does this calculator do?');
  assert.equal(faqs[0].mainEntity[0].acceptedAnswer.text, 'It calculates an estimate from the values entered.');
  assert.equal(appended.length, 2, 'new app and FAQ data should be generated only once each');
}

{
  const staticFaq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [{ '@type': 'Question', name: 'Existing question', acceptedAnswer: { '@type': 'Answer', text: 'Existing answer' } }]
  };
  const { scripts, appended } = makeHarness({ scripts: [staticFaq], visibleFaq: true });
  const faqs = parsedScripts(scripts).flatMap(data => findEntities(data, 'FAQPage'));
  assert.equal(faqs.length, 1, 'existing static FAQ markup must suppress duplicate FAQ injection');
  assert.equal(appended.length, 1, 'only the missing application entity should be injected');
}

{
  const { scripts } = makeHarness({ visibleFaq: true, answer: '   ' });
  const faqs = parsedScripts(scripts).flatMap(data => findEntities(data, 'FAQPage'));
  assert.equal(faqs.length, 0, 'empty answers must never be marked up as FAQ answers');
}


{
  const internationalApp = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'UK Student Loan Repayment Calculator',
    url: 'https://friendlycalculator.in/international/uk-student-loan-calculator.html',
    applicationCategory: 'FinanceApplication'
  };
  const { scripts, appended } = makeHarness({
    path: '/international/uk-student-loan-calculator.html',
    scripts: [internationalApp]
  });
  const apps = parsedScripts(scripts).flatMap(data =>
    findEntities(data, 'WebApplication').concat(findEntities(data, 'SoftwareApplication'))
  );
  assert.equal(apps.length, 1, 'international pages must normalize an existing application entity in place');
  assert.equal(apps[0].offers.price, '0');
  assert.equal(apps[0].isAccessibleForFree, true);
  assert.equal(apps[0].inLanguage, 'en-IN');
  assert.equal(appended.length, 0, 'an existing international application entity must not be duplicated');
}

{
  const internationalFaqApp = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'VAT Calculator',
    url: 'https://friendlycalculator.in/international/vat-calculator.html',
    offers: { '@type': 'Offer', price: '0' }
  };
  const { scripts, appended } = makeHarness({
    path: '/international/vat-calculator.html',
    heading: 'VAT Calculator',
    scripts: [internationalFaqApp],
    visibleFaq: true
  });
  const apps = parsedScripts(scripts).flatMap(data =>
    findEntities(data, 'WebApplication').concat(findEntities(data, 'SoftwareApplication'))
  );
  const faqs = parsedScripts(scripts).flatMap(data => findEntities(data, 'FAQPage'));
  assert.equal(apps.length, 1);
  assert.equal(faqs.length, 1, 'visible FAQ details on international calculators should produce one FAQPage');
  assert.equal(faqs[0].mainEntity.length, 1);
  assert.equal(appended.length, 1, 'only the missing FAQ schema should be appended');
}

{
  const { scripts, appended } = makeHarness({
    path: '/international/country-tax-guide.html',
    visibleFaq: true
  });
  assert.equal(scripts.length, 0, 'non-calculator international information pages must not receive calculator schema');
  assert.equal(appended.length, 0);
}

{
  const internationalRoutes = [
    '/international/vat-calculator.html',
    '/international/uk-student-loan-calculator.html',
    '/international/us-home-affordability-calculator.html',
    '/international/uk-mortgage-calculator.html',
    '/international/uk-council-tax-calculator.html',
    '/international/us-student-loan-calculator.html',
    '/international/us-property-tax-calculator.html'
  ];
  for (const route of internationalRoutes) {
    const html = fs.readFileSync(path.join(root, route.slice(1)), 'utf8');
    assert.ok(html.includes('rel="canonical" href="https://friendlycalculator.in' + route + '"'), route + ' should be self-canonical');
    assert.ok(!/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*\bnoindex\b/i.test(html), route + ' should not be noindex');
    assert.ok(html.includes('/assets/site-shell.js'), route + ' should load the shared schema normalizer');
    const rawSchemas = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
      .map(match => {
        try { return JSON.parse(match[1]); } catch { return null; }
      }).filter(Boolean);
    const originalApps = rawSchemas.flatMap(data =>
      findEntities(data, 'WebApplication').concat(findEntities(data, 'SoftwareApplication'))
    );
    assert.equal(originalApps.length, 1, route + ' should contain one static application entity');
    const { scripts, appended } = makeHarness({ path: route, scripts: rawSchemas });
    const normalizedApps = parsedScripts(scripts).flatMap(data =>
      findEntities(data, 'WebApplication').concat(findEntities(data, 'SoftwareApplication'))
    );
    assert.equal(normalizedApps.length, 1, route + ' should retain one application entity after normalization');
    assert.equal(normalizedApps[0].offers.price, '0', route + ' should expose a zero price for its free calculator');
    assert.equal(normalizedApps[0].isAccessibleForFree, true, route + ' should be marked free from its normalized offer');
    assert.equal(appended.length, 0, route + ' should normalize in place without adding duplicate application markup');
  }
}


{
  const { scripts, appended } = makeHarness({
    path: '/international/new-calculator.html',
    heading: 'International Calculator'
  });
  const apps = parsedScripts(scripts).flatMap(data =>
    findEntities(data, 'WebApplication').concat(findEntities(data, 'SoftwareApplication'))
  );
  assert.equal(apps.length, 1, 'new international calculator routes should receive one application entity');
  assert.equal(apps[0].offers.price, '0');
  assert.equal(appended.length, 1);
}

{
  const { scripts, appended } = makeHarness({
    path: '/international/uk-calculator.html',
    robots: ['noindex,follow'],
    visibleFaq: true
  });
  assert.equal(scripts.length, 0, 'noindex international calculators must not receive schema');
  assert.equal(appended.length, 0);
}

console.log('Calculator schema normalization: app properties, duplicate guards, canonical/noindex eligibility, and visible FAQ parity passed.');
