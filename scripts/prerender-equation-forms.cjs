#!/usr/bin/env node
// Writes the calculator fields of generated equation pages into the static HTML so the calculator
// appears with the first paint instead of after assets/generated-equation-calculator.js runs.
// Mirrors the DOM that script would build; the runtime skips building when data-prerendered is present.
// Usage: node scripts/prerender-equation-forms.cjs [--check]
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const engine = require(path.join(root, 'assets/generated-equation-calculator.js'));
const src = fs.readFileSync(path.join(root, 'assets/generated-equation-calculator.js'), 'utf8');
const VERSION = '20261213-prerender';

function pair(key) {
  const re = /T\(('(?:[^'\\]|\\.)*'),\s*('(?:[^'\\]|\\.)*')\)/g;
  let m;
  while ((m = re.exec(src))) {
    const en = Function('return ' + m[1])();
    if (en.indexOf(key) === 0) return [en, Function('return ' + m[2])()];
  }
  throw new Error('missing text: ' + key);
}
const TXT = {
  group: pair('Calculator inputs'), flag: pair('0 = no'), solve: pair('Leave blank to solve'), enter: pair('Enter value'),
  hint: pair('Fill in the values you know'), sample: pair('Fill sample values'), clear: pair('Clear')
};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const isFlag = n => /^(include|is|use|has|with)_/i.test(String(n));

function build(cfg, hi) {
  const t = k => TXT[k][hi ? 1 : 0];
  const eqs = engine.prepare(cfg);
  const solvable = {};
  eqs.forEach(e => { if (e.fn) solvable[e.lhs] = true; });
  const fields = cfg.variables.map((v, i) => {
    const date = engine.isDateVar(v);
    const ph = date ? '' : ' placeholder="' + esc(isFlag(v) ? t('flag') : (solvable[v] ? t('solve') : t('enter'))) + '"';
    return '<label><span>' + esc(engine.humanize(v)) + '</span><input name="' + esc(v) + '" id="eq-' + i + '" type="' + (date ? 'date' : 'number') + '"' +
      (date ? '' : ' step="any" inputmode="decimal"') + ph + '></label>';
  }).join('');
  return {
    hint: '<p class="muted">' + esc(t('hint')) + '</p>',
    form: '<form id="calc" class="fields" role="group" aria-label="' + esc(t('group')) + '" data-prerendered="1">' + fields + '</form>',
    buttons: '<button type="button" id="eq-sample" style="margin-left:8px">' + esc(t('sample')) + '</button><button type="button" id="eq-reset" style="margin-left:8px">' + esc(t('clear')) + '</button>'
  };
}

function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'assets') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const check = process.argv.includes('--check');
let changed = 0, skipped = 0, pending = 0;
for (const file of walk(root, [])) {
  let h = fs.readFileSync(file, 'utf8');
  if (h.indexOf('<form id="calc" class="fields"></form>') < 0) continue;
  const m = /window\.FC_EQUATION_CONFIG=("(?:[^"\\]|\\.)*")/.exec(h);
  if (!m) { skipped++; continue; }
  let cfg;
  try { cfg = JSON.parse(JSON.parse(m[1])); } catch (_) { skipped++; continue; }
  if (!cfg || !Array.isArray(cfg.variables) || !Array.isArray(cfg.equations)) { skipped++; continue; }
  const goRe = /<button id="go" type="button">/;
  if (!goRe.test(h)) { skipped++; continue; }
  pending++;
  if (check) continue;
  const hi = /<html[^>]*\blang="hi/i.test(h);
  const b = build(cfg, hi);
  h = h.replace('<form id="calc" class="fields"></form>', b.hint + b.form);
  h = h.replace(/(<button id="go" type="button">[^<]*<\/button>)/, '$1' + b.buttons);
  h = h.replace(/(<script src="\/assets\/generated-equation-calculator\.js)(?:\?v=[^"]*)?(")/, '$1?v=' + VERSION + '$2');
  fs.writeFileSync(file, h);
  changed++;
}
console.log(check ? 'pages needing prerender: ' + pending : 'prerendered ' + changed + ' pages, skipped ' + skipped);
process.exit(check && pending ? 1 : 0);
