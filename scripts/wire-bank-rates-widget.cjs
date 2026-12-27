#!/usr/bin/env node
/**
 * Loads the live bank-rate widget on every calculator page whose topic the
 * widget actually serves (deposits, savings, SIP assumptions, loans).
 *
 * The widget self-gates on location.pathname and fails closed when the daily
 * refresh has not produced a recently verified row, so this script only has to
 * decide *which pages* pay the cost of one extra deferred asset.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CALC_DIR = path.join(ROOT, 'calculators');
const TAG = '<script defer src="/assets/bank-rates-widget.js?v=20261215-live"></script>';
const MARK = 'bank-rates-widget.js';

// Exactly mirrors the relevance test inside assets/bank-rates-widget.js so we
// never pay for an asset the widget would ignore. Matching is per slug segment:
// a substring test such as /rd-/ would wrongly match "bird-seed" and "lord-date".
function isRelevant(file) {
  const path = `/${file.toLowerCase()}`;
  const segments = path.split(/[^a-z]+/).filter(Boolean);
  const hasSegment = (...words) => words.some((word) => segments.includes(word));
  const isSip = hasSegment('sip', 'lumpsum') || path.includes('mutual-fund');
  const isSavings = hasSegment('savings');
  const isSimpleInterest = path.includes('simple-interest');
  const isDeposit = hasSegment('fd', 'rd', 'deposit') || path.includes('fixed-deposit') ||
    path.includes('recurring-deposit') || path.includes('compound-interest') ||
    isSavings || isSimpleInterest;
  const isLoan = hasSegment('loan', 'emi', 'mortgage');
  return isSip || isDeposit || isLoan;
}

function main() {
  const dryRun = process.argv.includes('--dry-run');
  const files = fs.readdirSync(CALC_DIR).filter((f) => f.endsWith('.html') && isRelevant(f));
  let added = 0;
  let already = 0;
  let noBody = 0;

  for (const file of files) {
    const full = path.join(CALC_DIR, file);
    const html = fs.readFileSync(full, 'utf8');
    if (html.includes(MARK)) {
      already += 1;
      continue;
    }
    if (!html.includes('</body>')) {
      noBody += 1;
      continue;
    }
    const next = html.replace('</body>', `${TAG}\n</body>`);
    if (!dryRun) fs.writeFileSync(full, next);
    added += 1;
  }

  console.log(`relevant pages: ${files.length} | wired: ${added} | already: ${already} | no </body>: ${noBody}`);
  if (dryRun) console.log('(dry run - nothing written)');
}

main();
