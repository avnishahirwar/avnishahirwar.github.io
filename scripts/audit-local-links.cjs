#!/usr/bin/env node
'use strict';

// Read-only audit of local href/src targets in public HTML files.
// It never edits pages, follows external URLs, or makes network requests.
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const ORIGIN_HOSTS = new Set(['friendlycalculator.in', 'www.friendlycalculator.in']);
const IGNORED_DIRS = new Set(['.git', '.github', 'node_modules', 'tests', 'admin', 'artifacts', 'avnish-ai', 'extension', 'coverage', 'dist', '.next']);
const HTML_EXTENSIONS = new Set(['.html']);

function collectHtmlFiles(root, directory = root, files = []) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) collectHtmlFiles(root, path.join(directory, entry.name), files);
    } else if (entry.isFile() && HTML_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      files.push(path.relative(root, path.join(directory, entry.name)).split(path.sep).join('/'));
    }
  }
  return files.sort();
}

function resolveLocalTarget(reference, sourceRelativePath, root) {
  const ref = String(reference || '').trim();
  if (!ref || ref.startsWith('#') || /^(?:mailto:|tel:|javascript:|data:|blob:)/i.test(ref) || ref.startsWith('//')) {
    if (!ref.startsWith('//')) return null;
  }

  let resolved;
  try {
    const base = new URL(sourceRelativePath, 'https://friendlycalculator.in/');
    resolved = new URL(ref, base);
  } catch {
    return { invalid: true, target: null };
  }

  if (!ORIGIN_HOSTS.has(resolved.hostname.toLowerCase())) return null;

  let pathname;
  try {
    pathname = decodeURIComponent(resolved.pathname);
  } catch {
    return { invalid: true, target: null };
  }
  if (pathname === '/') pathname = '/index.html';

  const target = path.resolve(root, '.' + pathname);
  const rootPrefix = root.endsWith(path.sep) ? root : root + path.sep;
  if (target !== root && !target.startsWith(rootPrefix)) return { invalid: true, target: null };

  let finalTarget = target;
  if (fs.existsSync(finalTarget) && fs.statSync(finalTarget).isDirectory()) {
    finalTarget = path.join(finalTarget, 'index.html');
  }
  return { invalid: false, target: finalTarget };
}

function auditLocalLinks(root = ROOT) {
  root = path.resolve(root);
  const pages = collectHtmlFiles(root);
  const broken = [];
  let inspectedLinks = 0;

  for (const relativePage of pages) {
    const absolutePage = path.join(root, relativePage);
    const html = fs.readFileSync(absolutePage, 'utf8');
    // Inspect static markup only; JavaScript templates and CSS URLs are not rendered anchors.
    const markup = html
      .replace(/<script\\b[^>]*>[\\s\\S]*?<\\/script>/gi, '')
      .replace(/<style\\b[^>]*>[\\s\\S]*?<\\/style>/gi, '')
      .replace(/<!--[\\s\\S]*?-->/g, '');

    for (const match of markup.matchAll(/\\b(?:href|src)\\s*=\\s*["']([^"']+)["']/gi)) {
      const reference = match[1].trim();
      const result = resolveLocalTarget(reference, relativePage, root);
      if (!result) continue;
      inspectedLinks++;
      if (result.invalid || !result.target || !fs.existsSync(result.target) || !fs.statSync(result.target).isFile()) {
        broken.push({ page: relativePage, reference, reason: result.invalid ? 'invalid-or-unsafe-local-url' : 'target-not-found' });
      }
    }
  }

  return { scannedPages: pages.length, inspectedLinks, broken };
}

function main() {
  const result = auditLocalLinks(ROOT);
  const artifactDir = path.join(ROOT, 'artifacts');
  fs.mkdirSync(artifactDir, { recursive: true });
  const reportPath = path.join(artifactDir, 'broken-link-audit.json');
  fs.writeFileSync(reportPath, JSON.stringify({
    generatedAt: new Date().toISOString(),
    mode: 'read-only-static-local-link-audit',
    ...result
  }, null, 2) + '\\n');

  console.log('Scanned ' + result.scannedPages + ' HTML pages and inspected ' + result.inspectedLinks + ' local href/src references.');
  console.log('Broken local references: ' + result.broken.length);
  for (const item of result.broken.slice(0, 200)) {
    console.log(item.page + ' -> ' + item.reference + ' [' + item.reason + ']');
  }
  if (result.broken.length > 200) console.log('... ' + (result.broken.length - 200) + ' additional findings are in artifacts/broken-link-audit.json');
  if (result.broken.length) process.exitCode = 1;
}

if (require.main === module) main();
module.exports = { auditLocalLinks, collectHtmlFiles, resolveLocalTarget };
