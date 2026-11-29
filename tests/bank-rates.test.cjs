const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const widget = fs.readFileSync(path.join(__dirname, '../assets/bank-rates-widget.js'), 'utf8');
const updater = fs.readFileSync(path.join(__dirname, '../scripts/update-bank-rates.py'), 'utf8');
const workflow = fs.readFileSync(path.join(__dirname, '../.github/workflows/bank-rates-daily.yml'), 'utf8');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/bank-rates.json'), 'utf8'));
const shell = fs.readFileSync(path.join(__dirname, '../assets/site-shell.js'), 'utf8');
const parserTests = fs.readFileSync(path.join(__dirname, 'test_bank_rates_updater.py'), 'utf8');

test('updater reads only official SBI, ICICI, Axis, HDFC, PNB and RBI sources', () => {
  for (const domain of ['sbi.bank.in', 'icici.bank.in', 'www.axis.bank.in', 'www.hdfc.bank.in', 'pnb.bank.in', 'www.rbi.org.in']) {
    assert.ok(updater.includes(domain), 'Missing official source: ' + domain);
  }
  assert.doesNotMatch(updater, /rapidapi|third.party.rate.api/i);
});

test('updater maps rate columns explicitly and fails closed on ambiguous pages', () => {
  assert.match(updater, /choose_rate_columns/);
  assert.match(updater, /No unambiguous tenure\/general\/senior rate columns were found/);
  assert.match(updater, /refusing to publish an empty data set/);
  assert.match(updater, /stale/);
});

test('SIP widget separates market-linked assumptions from bank rates', () => {
  assert.match(widget, /SIP is not a bank deposit/);
  assert.match(widget, /not a bank interest rate or guaranteed return/);
  assert.match(widget, /These rates are not applied to the SIP projection/);
});

test('rate widget escapes external data and displays effective dates and sources', () => {
  assert.match(widget, /const esc = value/);
  assert.match(widget, /Data checked:/);
  assert.match(widget, /Verify the exact amount, tenure/);
  assert.match(widget, /Effective from/);
  assert.match(widget, /Official bank home-loan rate pages/);
  assert.match(widget, /noopener noreferrer/);
});

test('daily workflow is manual plus daily, and validates before writing data', () => {
  assert.match(workflow, /schedule:/);
  assert.match(workflow, /workflow_dispatch/);
  assert.match(workflow, /permissions:\s+contents: write/);
  assert.match(workflow, /Test official bank-rate HTML table parsing/);
  assert.match(workflow, /Refresh rates from official public pages/);
  assert.match(workflow, /git push origin HEAD:main/);
});

test('shared site shell loads the widget only on relevant finance calculator routes', () => {
  assert.match(shell, /data-fc-bank-rates-widget/);
  assert.match(shell, /bank-rates-widget\\.js/);
});

test('fixture tests cover each table layout and RBI benchmark ranges', () => {
  assert.match(parserTests, /test_sbi_chooses_revised_public/);
  assert.match(parserTests, /test_pnb_maps_period_and_revised_rate_columns/);
  assert.match(parserTests, /test_icici_uses_withdrawable_general_and_senior_columns/);
  assert.match(parserTests, /test_hdfc_accepts_hyphenated_tenure/);
  assert.match(parserTests, /test_rbi_parses_policy_and_range_benchmarks/);
});

test('initial data contains no fabricated bank rate values', () => {
  assert.deepEqual(data.bank_rates, []);
  assert.deepEqual(data.rbi_benchmarks, []);
  assert.equal(data.schema_version, 1);
  assert.ok(Array.isArray(data.loan_rate_sources));
});
