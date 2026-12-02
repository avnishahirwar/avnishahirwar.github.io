'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const pages = [
  ['hi/calculators/ctc-salary-calculator.html', 'hi'],
  ['hi/calculators/epf-pf-calculator.html', 'hi'],
  ['es/calculators/ctc-salary-calculator.html', 'es'],
  ['es/calculators/salary-calculator.html', 'es'],
  ['es/calculators/ppf-calculator.html', 'es'],
  ['es/calculators/savings-interest-calculator.html', 'es'],
  ['es/calculators/step-up-sip-calculator.html', 'es'],
  ['es/calculators/rd-calculator.html', 'es'],
  ['es/calculators/gratuity-calculator.html', 'es'],
  ['es/calculators/nps-calculator.html', 'es'],
  ['es/calculators/swp-calculator.html', 'es']
];

function plain(html) {
  return String(html)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function visibleFaq(html) {
  const headings = [...html.matchAll(/<h[2-4][^>]*>([\s\S]*?)<\/h[2-4]>/gi)];
  const heading = headings.find(item =>
    /^(?:अक्सर पूछे जाने वाले प्रश्न|अक्सर पूछे जाने वाले सवाल|Preguntas frecuentes)$/i.test(plain(item[1]))
  );
  assert.ok(heading, 'visible FAQ heading is present');
  const sectionStart = html.lastIndexOf('<section', heading.index);
  const sectionEnd = html.indexOf('</section>', heading.index);
  assert.ok(sectionStart >= 0 && sectionEnd > sectionStart, 'FAQ section is well-formed');
  const section = html.slice(sectionStart, sectionEnd + 10);
  return [...section.matchAll(/<details[^>]*>[\s\S]*?<summary[^>]*>([\s\S]*?)<\/summary>[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>[\s\S]*?<\/details>/gi)]
    .map(item => ({ name: plain(item[1]), text: plain(item[2]) }));
}

function faqSchema(html) {
  const blocks = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const schemas = blocks.map(block => JSON.parse(block[1].trim()));
  const matches = schemas.filter(schema => schema && schema['@type'] === 'FAQPage');
  assert.equal(matches.length, 1, 'exactly one FAQPage schema is present');
  return matches[0];
}

test('Hindi and Spanish FAQ structured data exactly matches the visible questions and answers', () => {
  for (const [relative, language] of pages) {
    const html = fs.readFileSync(path.join(root, relative), 'utf8');
    const lang = (html.match(/<html\b[^>]*\blang=["']([^"']+)["']/i) || [])[1];
    assert.equal(lang, language, relative + ' has the expected language');
    assert.ok(/<link\b[^>]*rel=["']canonical["']/i.test(html), relative + ' has a canonical URL');
    const visible = visibleFaq(html);
    const schema = faqSchema(html);
    assert.ok(visible.length > 0, relative + ' has visible FAQ entries');
    assert.deepEqual(
      schema.mainEntity.map(item => ({
        name: item.name,
        text: item.acceptedAnswer && item.acceptedAnswer.text
      })),
      visible,
      relative + ' schema must match visible FAQ wording'
    );
  }
});

test('salary examples use the current calculator defaults and formulas', () => {
  const hiCtc = fs.readFileSync(path.join(root, 'hi/calculators/ctc-salary-calculator.html'), 'utf8');
  const esCtc = fs.readFileSync(path.join(root, 'es/calculators/ctc-salary-calculator.html'), 'utf8');
  const hiEpf = fs.readFileSync(path.join(root, 'hi/calculators/epf-pf-calculator.html'), 'utf8');
  for (const [file, html] of [['Hindi CTC', hiCtc], ['Spanish CTC', esCtc]]) {
    assert.ok(html.includes('₹12,00,000'), file + ' shows the default annual CTC example');
    assert.ok(html.includes('₹84,776'), file + ' shows the worked monthly take-home result');
  }
  assert.ok(hiEpf.includes('₹10,93,788.39'), 'EPF example uses the page formula with its default inputs');
  assert.ok(hiEpf.includes('₹6,61,788.39'), 'EPF example reports the corresponding estimated interest');
});

test('EPF and PPF FAQs use the correct product context', () => {
  const epf = fs.readFileSync(path.join(root, 'hi/calculators/epf-pf-calculator.html'), 'utf8');
  const ppf = fs.readFileSync(path.join(root, 'es/calculators/ppf-calculator.html'), 'utf8');
  const epfVisible = visibleFaq(epf).map(item => item.name + ' ' + item.text).join(' ');
  const ppfVisible = visibleFaq(ppf).map(item => item.name + ' ' + item.text).join(' ');
  assert.ok(!/PPF में न्यूनतम|PPF को 15 वर्ष/.test(epfVisible), 'EPF FAQs must not describe PPF account rules');
  assert.ok(!/EPFO/.test(ppfVisible), 'Spanish PPF FAQs must not refer to the EPFO account');
  assert.ok(ppfVisible.includes('PPF'), 'Spanish PPF FAQ wording stays about PPF');
});
