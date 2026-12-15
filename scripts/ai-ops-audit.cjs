#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createPublicationScope, isIndexablePublicHtml } = require('./lib/published-html-scope.cjs');

const root = path.resolve(__dirname, '..');
const args = new Set(process.argv.slice(2));
const jsonOnly = args.has('--json');
const now = new Date().toISOString();

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}
function read(file) { return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''; }
function rel(file) { return path.relative(root, file).replaceAll(path.sep, '/'); }
function finding(priority, code, title, evidence, action, status = 'open') {
  return { priority, code, title, evidence, action, status };
}

const htmlFiles = walk(root).filter(f => f.endsWith('.html'));
const deployWorkflow = read(path.join(root, '.github', 'workflows', 'deploy-pages.yml'));
const publicationScope = createPublicationScope(deployWorkflow);
const publishedHtml = htmlFiles.filter(file => isIndexablePublicHtml(rel(file), read(file), publicationScope));
const sitemap = read(path.join(root, 'sitemap.xml'));
const robots = read(path.join(root, 'robots.txt'));
const packageJson = (() => { try { return JSON.parse(read(path.join(root, 'package.json')) || '{}'); } catch (_) { return {}; } })();
const findings = [];

if (!robots.trim()) findings.push(finding('blocker', 'robots-missing', 'robots.txt is missing or empty', ['robots.txt'], 'Restore a crawler policy that links to the canonical sitemap and does not block published pages.'));
if (!sitemap.includes('<urlset') && !sitemap.includes('<sitemapindex')) findings.push(finding('blocker', 'sitemap-invalid', 'sitemap.xml is missing a valid sitemap root', ['sitemap.xml'], 'Regenerate the sitemap with the existing generator and run its check mode.'));
if (!fs.existsSync(path.join(root, 'sitemap-index.xml'))) findings.push(finding('high', 'sitemap-index-missing', 'sitemap-index.xml is not present in the repository', ['sitemap-index.xml'], 'Confirm whether the current deploy generator intentionally serves the index; if not, add it through the existing sitemap workflow.'));
if (!fs.existsSync(path.join(root, 'calculator', 'ai-integration.html'))) findings.push(finding('high', 'ai-doc-missing', 'Public AI integration documentation is missing', ['calculator/ai-integration.html'], 'Keep the public AI contract documented before exposing an assistant or API.'));
if (!fs.existsSync(path.join(root, 'agents', 'friendly-calculator-site-ops.md'))) findings.push(finding('high', 'agent-config-missing', 'The site-operations agent definition is missing', ['agents/friendly-calculator-site-ops.md'], 'Add the least-privilege agent definition and keep it separate from public runtime code.'));

const homepage = read(path.join(root, 'index.html'));
if (homepage && !/<title>\s*[^<]+\s*<\/title>/i.test(homepage)) findings.push(finding('high', 'homepage-title', 'Homepage title is missing or blank', ['index.html'], 'Add a truthful, unique title and test it with the existing metadata checks.'));

const noTitle = [];
const noDescription = [];
const noH1 = [];
for (const file of publishedHtml) {
  const html = read(file);
  if (!/<title>\s*[^<]+\s*<\/title>/i.test(html)) noTitle.push(rel(file));
  if (!/<meta\s+[^>]*name=["']description["'][^>]*content=["'][^"']+[^>]*>/i.test(html)) noDescription.push(rel(file));
  if (!/<h1\b[^>]*>[^<]+<\/h1>/i.test(html)) noH1.push(rel(file));
}
if (noTitle.length) findings.push(finding('high', 'html-title-gaps', `${noTitle.length} HTML pages have no non-empty title`, noTitle.slice(0, 20), 'Repair templates or page metadata in small batches; do not mass-generate duplicate titles.'));
if (noDescription.length) findings.push(finding('medium', 'description-gaps', `${noDescription.length} HTML pages have no meta description`, noDescription.slice(0, 20), 'Review high-priority pages first and write intent-matched descriptions.'));
if (noH1.length) findings.push(finding('medium', 'h1-gaps', `${noH1.length} HTML pages have no text H1`, noH1.slice(0, 20), 'Add a clear page heading where the page is intended to be indexable; noindex utility/alias pages when appropriate.'));

const workflowFiles = walk(path.join(root, '.github', 'workflows')).filter(f => f.endsWith('.yml') || f.endsWith('.yaml'));
const hasScheduledWorkflow = workflowFiles.some(f => /schedule:/m.test(read(f)));
if (!hasScheduledWorkflow) findings.push(finding('medium', 'scheduled-check-missing', 'No scheduled repository check was found', workflowFiles.map(rel), 'Add a low-privilege scheduled audit that creates an artifact rather than publishing content.'));

let gitStatus = '';
try { gitStatus = execFileSync('git', ['status', '--short'], { cwd: root, encoding: 'utf8' }).trim(); } catch (_) { gitStatus = 'git status unavailable'; }
if (gitStatus) findings.push(finding('observation', 'working-tree', 'Working tree contains uncommitted changes', ['git status --short'], 'Review and commit only the intended files; do not let generated reports obscure source changes.', 'review'));
if (!packageJson.scripts || !packageJson.scripts['ai:ops:audit']) findings.push(finding('observation', 'package-script-missing', 'The audit is not exposed as an npm script', ['package.json'], 'Expose the deterministic runner as `npm run ai:ops:audit` for local and CI use.'));

const counts = { html: publishedHtml.length, workflows: workflowFiles.length, noTitle: noTitle.length, noDescription: noDescription.length, noH1: noH1.length, findings: findings.length };
const report = {
  generatedAt: now,
  agent: 'friendly-calculator-site-ops',
  mode: 'deterministic-read-only',
  scope: 'repository static-site health, metadata and automation readiness',
  counts,
  findings,
  boundaries: [
    'No LLM call was made by this audit.',
    'No page, marketing message, ad setting or external account was changed.',
    'Traffic, rankings, revenue and sales require authorized analytics or Search Console data; they are not inferred from repository files.'
  ]
};

const lines = [
  '# Friendly Calculator AI site-operations audit',
  '',
  `Generated: ${now}`,
  '',
  'This report is produced by a deterministic read-only check. It detects repository issues and queues actions; it does not publish content, send marketing messages or claim traffic results.',
  '',
  '## Inventory',
  '',
  `- HTML files scanned: ${counts.html}`,
  `- Workflow files scanned: ${counts.workflows}`,
  `- Pages without a non-empty title: ${counts.noTitle}`,
  `- Pages without a meta description: ${counts.noDescription}`,
  `- Pages without a text H1: ${counts.noH1}`,
  `- Findings: ${counts.findings}`,
  '',
  '## Prioritized queue',
  ''
];
if (!findings.length) lines.push('No findings were produced by the checks in this run. Continue with connector-backed analytics and Search Console review before making marketing decisions.');
for (const item of findings) {
  lines.push(`### ${item.priority.toUpperCase()} — ${item.title}`);
  lines.push(`- Code: \`${item.code}\``);
  lines.push(`- Status: ${item.status}`);
  lines.push(`- Evidence: ${item.evidence.map(x => `\`${x}\``).join(', ')}`);
  lines.push(`- Action: ${item.action}`);
  lines.push('');
}
lines.push('## Safety boundaries', '', ...report.boundaries.map(x => `- ${x}`), '');

const reportDir = path.join(root, 'reports');
fs.mkdirSync(reportDir, { recursive: true });
fs.writeFileSync(path.join(reportDir, 'ai-ops-latest.json'), JSON.stringify(report, null, 2) + '\n');
fs.writeFileSync(path.join(reportDir, 'ai-ops-latest.md'), lines.join('\n'));
if (jsonOnly) process.stdout.write(JSON.stringify(report, null, 2) + '\n');
else process.stdout.write(lines.join('\n'));
