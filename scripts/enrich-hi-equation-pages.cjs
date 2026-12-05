#!/usr/bin/env node
'use strict';
/* Hindi enrichment for hi/calculators equation pages: Hindi UI strings, Hindi
 * "formulas used" reference derived from each page's own equations.
 * Idempotent. Usage: node scripts/enrich-hi-equation-pages.cjs */
const fs = require('fs');
const path = require('path');
const engine = require('../assets/generated-equation-calculator.js');
const DIR = path.resolve(__dirname, '..', 'hi', 'calculators');
const SECTION_RE = /\n?<section class="content" id="formula-reference"[\s\S]*?<\/section>/;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const CAT = { FINANCE: 'वित्त', PHYSICS: 'भौतिकी', MATH: 'गणित', CONVERSION: 'रूपांतरण', HEALTH: 'स्वास्थ्य', 'EVERYDAY LIFE': 'रोज़मर्रा का जीवन', OTHER: 'अन्य', CONSTRUCTION: 'निर्माण', STATISTICS: 'सांख्यिकी', BIOLOGY: 'जीव विज्ञान', SPORTS: 'खेल', FOOD: 'खाद्य', ECOLOGY: 'पारिस्थितिकी', CHEMISTRY: 'रसायन' };
const hiName = (s) => s.replace(/Friendly Calculator/g, 'फ्रेंडली कैलकुलेटर').replace(/\bCalculators\b/g, 'कैलकुलेटर').replace(/\bCalculator\b/g, 'कैलकुलेटर');

function readConfig(html) {
  const m = html.match(/window\.FC_EQUATION_CONFIG=("(?:[^"\\]|\\.)*")/);
  if (!m) return null;
  try { return JSON.parse(JSON.parse(m[1])); } catch (_) { return null; }
}
const pretty = (f) => String(f).replace(/\*/g, ' × ').replace(/\s+/g, ' ').trim();

function build(title, cfg) {
  const eqs = engine.prepare(cfg);
  const ok = eqs.filter((e) => e.fn);
  const skipped = eqs.length - ok.length;
  const seen = new Set(); const listed = [];
  ok.slice().sort((a, b) => a.formula.length - b.formula.length).forEach((e) => {
    if (seen.has(e.lhs) || listed.length >= 8) return;
    seen.add(e.lhs); listed.push(e);
  });
  const p = [];
  p.push('<section class="content" id="formula-reference">');
  p.push('<h2>इस कैलकुलेटर में इस्तेमाल हुए सूत्र</h2>');
  if (!ok.length) {
    p.push(`<p>${esc(title)} पेज पर ${cfg.variables.length} इनपुट दिए गए हैं, लेकिन इसके पीछे का हर संबंध किसी लुकअप तालिका या सहायक रूटीन पर निर्भर है जिसे ब्राउज़र का सॉल्वर हल नहीं कर सकता, इसलिए यह भरोसेमंद नतीजा नहीं दे सकता। इस पेज पर दिए गए संबंधित कैलकुलेटर इस्तेमाल करें, या आँकड़ों को किसी प्रामाणिक संदर्भ से मिलाएँ।</p>`);
  } else {
    p.push(`<p>${esc(title)} में ${cfg.variables.length} राशियाँ और उनके बीच ${ok.length} संबंध हैं। जो मान आपको पता हैं वे भरें, जिसे निकालना है उसे ख़ाली छोड़ें और गणना करें दबाएँ। ख़ाली खानों को कभी शून्य नहीं माना जाता। नीचे हर सूत्र एक राशि के लिए हल किया गया है।</p>`);
    p.push('<ul>');
    listed.forEach((e) => p.push(`<li><strong>${esc(engine.humanize(e.lhs))}</strong> (<code>${esc(e.lhs)}</code>) = <code>${esc(pretty(e.formula))}</code></li>`));
    p.push('</ul>');
    if (ok.length > listed.length && ok.length > seen.size) p.push(`<p>इन्हीं संबंधों के ${ok.length - listed.length} और पुनर्व्यवस्थित रूप आपको दूसरी राशियाँ निकालने देते हैं।</p>`);
  }
  p.push('<h2>इनपुट</h2>');
  p.push('<table><thead><tr><th>फ़ील्ड</th><th>सूत्रों में नाम</th><th>हल किया जा सकता है</th></tr></thead><tbody>');
  const solvable = new Set(ok.map((e) => e.lhs));
  cfg.variables.slice(0, 40).forEach((v) => p.push(`<tr><td>${esc(engine.humanize(v))}</td><td><code>${esc(v)}</code></td><td>${solvable.has(v) ? 'हाँ' : 'केवल इनपुट'}</td></tr>`));
  p.push('</tbody></table>');
  if (cfg.variables.length > 40) p.push(`<p>कैलकुलेटर फ़ॉर्म में ${cfg.variables.length - 40} और इनपुट उपलब्ध हैं।</p>`);
  if (skipped > 0 && ok.length) p.push(`<p><strong>सीमा:</strong> ${eqs.length} में से ${skipped} संबंध लुकअप तालिकाओं या सहायक रूटीन पर निर्भर हैं जो केवल मूल स्रोत कैलकुलेटर पर चलते हैं, इसलिए यह पेज उन्हें छोड़ देता है। इन संबंधों पर निर्भर राशियाँ यहाँ हल नहीं होतीं।</p>`);
  p.push('</section>');
  return p.join('\n');
}

let n = 0;
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.html'))) {
  const fp = path.join(DIR, f);
  let h = fs.readFileSync(fp, 'utf8');
  const cfg = readConfig(h);
  if (!cfg || !Array.isArray(cfg.variables) || !Array.isArray(cfg.equations)) continue;
  const t = ((h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || f.replace(/\.html$/, '').replace(/-/g, ' ')).replace(/<[^>]+>/g, '').trim();
  const title = hiName(t);
  const o = h;
  h = h.replace('<html lang="en"', '<html lang="hi"');
  h = h.replace(/<title>([^<]*)<\/title>/, (m, a) => `<title>${hiName(a)}</title>`);
  h = h.replace(/(<meta property="og:title" content=")([^"]*)/, (m, a, b) => a + hiName(b));
  h = h.replace(/(<meta name="twitter:title" content=")([^"]*)/, (m, a, b) => a + hiName(b));
  h = h.replace(/<h1>([^<]*)<\/h1>/, (m, a) => `<h1>${hiName(a)}</h1>`);
  h = h.replace(/"name":"([^"]*)"/g, (m, a) => `"name":"${hiName(a)}"`).replace('"inLanguage":"en"', '"inLanguage":"hi"');
  h = h.replace(/<nav aria-label="Breadcrumb"><a href="\/">Home<\/a> \/ <a href="([^"]*)">All Calculators<\/a> \/ ([^<]*)<\/nav>/, (m, u, c) => `<nav aria-label="Breadcrumb"><a href="/hi/">होम</a> / <a href="${u}">सभी कैलकुलेटर</a> / ${hiName(c)}</nav>`);
  h = h.replace(/<p class="muted">([A-Z ]+) · LOCAL CALCULATOR<\/p>/, (m, c) => `<p class="muted">${CAT[c.trim()] || c} · स्थानीय कैलकुलेटर</p>`);
  h = h.replace('<h2>Enter values</h2>', '<h2>मान दर्ज करें</h2>').replace('id="go" type="button">Calculate<', 'id="go" type="button">गणना करें<');
  h = h.replace('<h2>How it works</h2><p>This calculator evaluates the displayed equation variants locally in your browser. Enter the known values; results are shown for equations whose required inputs are available.</p><p>Check units, assumptions and professional guidance before using results for medical, financial, legal, engineering or safety-critical decisions.</p>',
    '<h2>यह कैसे काम करता है</h2><p>यह कैलकुलेटर दिखाए गए समीकरण-रूपों का मूल्यांकन आपके ब्राउज़र में ही स्थानीय रूप से करता है। ज्ञात मान दर्ज करें; जिन समीकरणों के लिए आवश्यक इनपुट उपलब्ध हैं, उनके नतीजे दिखाए जाते हैं।</p><p>चिकित्सा, वित्तीय, कानूनी, इंजीनियरिंग या सुरक्षा-संबंधी फ़ैसलों में नतीजे इस्तेमाल करने से पहले इकाइयाँ, मान्यताएँ और पेशेवर मार्गदर्शन जाँच लें।</p>');
  const sec = build(title, cfg);
  h = SECTION_RE.test(h) ? h.replace(SECTION_RE, () => '\n' + sec) : h.replace('</main>', () => '\n' + sec + '</main>');
  if (h !== o) { fs.writeFileSync(fp, h); n++; }
}
console.log(n + ' hi equation pages enriched');
