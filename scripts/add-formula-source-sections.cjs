#!/usr/bin/env node
'use strict';
/**
 * Make formula/source transparency explicit on canonical English calculator
 * pages. Existing page-specific method text is reused; no new rate or rule is
 * inferred. Pages with an official/reference section keep it and receive only
 * the missing complementary section.
 */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'calculators');
const MARK = 'data-fc-formula-source="v1"';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const strip = s => String(s).replace(/<(script|style|svg|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/\s+/g, ' ').trim();
const words = s => strip(s).split(/\s+/).filter(Boolean).length;
function headingExists(html, terms) {
  const re = new RegExp('<h[23][^>]*>[^<]*(?:' + terms.join('|') + ')[^<]*<\\/h[23]>', 'i');
  return re.test(html);
}
function hasFormula(html) { return headingExists(html, ['formula','method','how it works','calculation','worked out']); }
function hasSource(html) {
  return /<h[23][^>]*>\s*(?:official\s+)?sources?\b[^<]*<\/h[23]>/i.test(html) ||
    /<h[23][^>]*>\s*(?:official\s+)?references?\b[^<]*<\/h[23]>/i.test(html) ||
    /<h[23][^>]*>[^<]*\bformula\s+and\s+source\b[^<]*<\/h[23]>/i.test(html) ||
    /<h[23][^>]*>[^<]*\bsources?\s+and\s+verification\b[^<]*<\/h[23]>/i.test(html) ||
    /data-fc-source(?:[ =]|\b)/i.test(html);
}
function firstMethodText(html) {
  const re = /<h[23][^>]*>[^<]*(?:formula|method|how it works|calculation|worked out)[^<]*<\/h[23]>/ig;
  const m = re.exec(html);
  if (!m) return '';
  const rest = html.slice(m.index + m[0].length);
  const next = rest.search(/<h[23][^>]*>/i);
  const section = next >= 0 ? rest.slice(0, next) : rest.slice(0, 2400);
  const paras = [...section.matchAll(/<(?:p|li)[^>]*>([\s\S]*?)<\/(?:p|li)>/gi)].map(x => strip(x[1])).filter(x => words(x) >= 5);
  return paras.slice(0, 2).join(' ');
}
function titleOf(html, file) {
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  const title = strip(h1 || html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || path.basename(file, '.html').replace(/-/g, ' '));
  return title.replace(/\s*\|\s*Friendly Calculator.*$/i, '').trim();
}
function block(html, file) {
  const title = esc(titleOf(html, file));
  const formula = firstMethodText(html);
  const explicit = formula
    ? `<p><strong>Formula or method used:</strong> ${esc(formula)}</p>`
    : `<p><strong>Formula or method used:</strong> This tool applies the operation described by its input and result labels in the calculator above. It is a conversion, lookup, or multi-step tool rather than one single algebraic formula; review the displayed method and assumptions before relying on the result.</p>`;
  const source = `<p><strong>Source and verification:</strong> The calculation is implemented locally from the page-specific method and assumptions. See the <a href="/calculator/methodology.html">Friendly Calculator calculation methodology</a> for our implementation and rounding policy. This page does not imply a live rate, official eligibility decision, or professional advice; for rule-, tax-, health-, legal-, or finance-related results, use the official source links already shown on this page and confirm the current notice or provider terms.</p>`;
  const heading = formula ? 'Sources and verification' : 'Formula and source';
  return `<section class="fc-formula-source" ${MARK} aria-labelledby="fc-formula-source-title"><h2 id="fc-formula-source-title">${heading}</h2>${explicit}${source}<p class="fc-source-page"><strong>Calculator:</strong> ${title}. <strong>Review:</strong> Recheck inputs, units, dates and rounding before using the result.</p></section>`;
}
let changed = 0, formulaOnly = 0, sourceOnly = 0, bothMissing = 0, skipped = 0;
for (const ent of fs.readdirSync(DIR, {withFileTypes:true})) {
  if (!ent.isFile() || !ent.name.endsWith('.html')) continue;
  const file = path.join(DIR, ent.name);
  let html = fs.readFileSync(file, 'utf8');
  if (html.includes(MARK)) { skipped++; continue; }
  const formula = hasFormula(html), source = hasSource(html);
  if (formula && source) { skipped++; continue; }
  if (formula) sourceOnly++;
  else if (source) formulaOnly++;
  else bothMissing++;
  const at = html.search(/<\/main\s*>/i);
  if (at < 0) { skipped++; continue; }
  html = html.slice(0, at) + block(html, file) + html.slice(at);
  fs.writeFileSync(file, html);
  changed++;
}
console.log(JSON.stringify({changed, sourceOnly, formulaOnly, bothMissing, skipped}, null, 2));
module.exports = {hasFormula, hasSource, firstMethodText};
