#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const REPO_ROOT = path.resolve(__dirname, '..');
const DEFAULT_ROOT = path.join(REPO_ROOT, '_site');
const EQUATION_ENGINE = require(path.join(REPO_ROOT, 'assets', 'generated-equation-calculator.js'));
const COMMON_RUNTIME_SCRIPTS = new Set([
  'fc-cmp.js',
  'adsense-domain-gate.js',
  'generated-equation-calculator.js',
  'site-shell.js',
  'bank-rates-widget.js',
  'adsense-curate.js',
  'calculator-visual-report.js',
  'calculator-phase1.js',
  'calculator-phase2.js',
  'fc-push.js'
]);
const NOTICE = '<aside class="fc-equation-unavailable" data-fc-equation-unavailable="true" role="status"><strong>Calculator temporarily unavailable.</strong> The current browser calculation engine cannot evaluate this page’s formula set, so no result can be verified. Do not rely on these inputs for decisions; use a related working calculator listed below.</aside>';

function extractEquationConfig(html) {
  const match = String(html).match(/window\.FC_EQUATION_CONFIG\s*=\s*("(?:[^"\\]|\\.)*")/i);
  if (!match) return null;
  try {
    const configText = JSON.parse(match[1]);
    const config = typeof configText === 'string' ? JSON.parse(configText) : configText;
    return config && typeof config === 'object' ? config : null;
  } catch {
    return null;
  }
}

function tagAttribute(tag, name) {
  const match = String(tag).match(new RegExp(`\\b${name}\\s*=\\s*(["'])(.*?)\\1`, 'i'));
  return match ? match[2] : '';
}

function pagePolicyStatus(html, pageUrl) {
  const metaTags = [...String(html).matchAll(/<meta\b[^>]*>/gi)].map(match => match[0]);
  const hasNoindex = metaTags.some(tag => /\bname\s*=\s*["'](?:robots|googlebot)["']/i.test(tag) && /\bcontent\s*=\s*["'][^"']*\bnoindex\b/i.test(tag));
  if (hasNoindex) return 'already-noindex';
  if (metaTags.some(tag => /\bhttp-equiv\s*=\s*["']refresh["']/i.test(tag))) return 'refresh-redirect';
  if (pageUrl) {
    const canonicalTag = [...String(html).matchAll(/<link\b[^>]*>/gi)].map(match => match[0])
      .find(tag => /\brel\s*=\s*["'][^"']*\bcanonical\b/i.test(tag));
    const canonical = canonicalTag ? tagAttribute(canonicalTag, 'href') : '';
    const normalize = value => String(value).trim().split(/[?#]/, 1)[0].replace(/\/$/, '');
    if (canonical && normalize(canonical) !== normalize(pageUrl)) return 'canonical-to-other';
  }
  return '';
}

function hasPageSpecificRuntime(html) {
  if (/\bdata-(?:fc-native-calculator|mortgage-tool)\s*=/i.test(html)) return true;
  const sources = [...String(html).matchAll(/<script\b[^>]*\bsrc\s*=\s*(["'])(.*?)\1[^>]*>/gi)].map(m => m[2]);
  return sources.some(src => {
    const filename = path.posix.basename(src.split(/[?#]/, 1)[0]);
    return filename && !COMMON_RUNTIME_SCRIPTS.has(filename);
  });
}

function inspectPage(html, pageUrl = '') {
  const policyStatus = pagePolicyStatus(html, pageUrl);
  if (policyStatus) return { quarantine: false, reason: policyStatus };
  const config = extractEquationConfig(html);
  if (!config || !Array.isArray(config.equations) || config.equations.length === 0) return { quarantine: false, reason: 'no-equation-config' };
  if (hasPageSpecificRuntime(html)) return { quarantine: false, reason: 'page-specific-runtime' };
  let equations;
  try {
    equations = EQUATION_ENGINE.prepare(config);
  } catch {
    return { quarantine: false, reason: 'equation-parse-error' };
  }
  if (!Array.isArray(equations) || equations.length === 0 || equations.some(eq => typeof eq.fn === 'function')) {
    return { quarantine: false, reason: 'at-least-one-equation-supported' };
  }
  return { quarantine: true, reason: 'no-equation-supported', equationCount: equations.length };
}

function setNoindex(html) {
  const robotsMetaRe = /<meta\b(?=[^>]*\bname\s*=\s*["'](?:robots|googlebot)["'])(?=[^>]*\bcontent\s*=\s*["'][^"']*["'])[^>]*>/gi;
  if (robotsMetaRe.test(html)) {
    robotsMetaRe.lastIndex = 0;
    return html.replace(robotsMetaRe, '<meta name="robots" content="noindex,follow">');
  }
  return html.replace(/<head\b[^>]*>/i, tag => `${tag}<meta name="robots" content="noindex,follow">`);
}

function setAutoAdsFalse(html) {
  return html.replace(/<html\b[^>]*>/i, tag => {
    if (/\bdata-fc-enable-auto-ads\s*=\s*["']false["']/i.test(tag)) return tag;
    if (/\bdata-fc-enable-auto-ads\s*=\s*["']true["']/i.test(tag)) {
      return tag.replace(/\bdata-fc-enable-auto-ads\s*=\s*(["'])true\1/i, 'data-fc-enable-auto-ads="false"');
    }
    return tag.replace(/>$/, ' data-fc-enable-auto-ads="false">');
  });
}

function disableCalculatorControls(html) {
  let next = html.replace(/(<form\b[^>]*\bid\s*=\s*["'](?:calc|fcNewCalc)["'][^>]*>)([\s\S]*?)(<\/form\s*>)/i, (whole, open, inner, close) => {
    const disabledInner = inner.replace(/<(input|select|textarea)\b[^>]*>/gi, tag => {
      return /\bdisabled(?:\s|=|\/?>)/i.test(tag) ? tag : tag.replace(/\s*\/?>$/, end => ` disabled${end}`);
    });
    return open + disabledInner + close;
  });
  next = next.replace(/<button\b(?=[^>]*\bid\s*=\s*["'](?:go|eq-sample|eq-reset)["'])[^>]*>/gi, tag => {
    return /\bdisabled(?:\s|=|\/?>)/i.test(tag) ? tag : tag.replace(/\s*\/?>$/, end => ` disabled${end}`);
  });
  return next;
}

function quarantineHtml(html) {
  const initial = String(html);
  const status = inspectPage(initial);
  if (!status.quarantine) return { html: initial, ...status };
  let next = setNoindex(initial);
  next = setAutoAdsFalse(next);
  next = disableCalculatorControls(next);
  if (!/data-fc-equation-unavailable\s*=/.test(next)) {
    if (/<h2\b[^>]*>\s*Enter values\s*<\/h2>/i.test(next)) {
      next = next.replace(/(<h2\b[^>]*>\s*Enter values\s*<\/h2>)/i, `$1${NOTICE}`);
    } else {
      next = next.replace(/<main\b[^>]*>/i, tag => `${tag}${NOTICE}`);
    }
  }
  return { html: next, ...status };
}

function walk(directory, out = []) {
  if (!fs.existsSync(directory)) return out;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(file, out);
    else if (entry.isFile() && entry.name.endsWith('.html')) out.push(file);
  }
  return out;
}

function run(root = DEFAULT_ROOT, dryRun = process.argv.includes('--dry-run')) {
  const calculatorRoot = path.join(path.resolve(root), 'calculators');
  let checked = 0;
  let quarantined = 0;
  let customRuntimeSkipped = 0;
  const changed = [];
  for (const file of walk(calculatorRoot)) {
    const html = fs.readFileSync(file, 'utf8');
    const relative = path.relative(path.resolve(root), file).split(path.sep).join('/');
    const pageUrl = `https://friendlycalculator.in/${relative}`;
    const status = inspectPage(html, pageUrl);
    if (status.reason === 'no-equation-config') continue;
    checked += 1;
    if (status.reason === 'page-specific-runtime') customRuntimeSkipped += 1;
    if (!status.quarantine) continue;
    const result = quarantineHtml(html);
    if (result.html !== html) {
      if (!dryRun) fs.writeFileSync(file, result.html);
      changed.push(path.relative(path.resolve(root), file));
    }
    quarantined += 1;
  }
  const report = { dryRun, checkedEquationPages: checked, quarantined, customRuntimeSkipped, changed: changed.length, files: changed };
  console.log(JSON.stringify(report, null, 2));
  return report;
}

if (require.main === module) run(process.argv.slice(2).find(arg => !arg.startsWith('--')) || DEFAULT_ROOT);

module.exports = { extractEquationConfig, hasPageSpecificRuntime, pagePolicyStatus, inspectPage, quarantineHtml, run };
