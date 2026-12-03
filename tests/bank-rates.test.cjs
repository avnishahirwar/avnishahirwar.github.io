const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const widget = fs.readFileSync(path.join(__dirname, '../assets/bank-rates-widget.js'), 'utf8');
const updater = fs.readFileSync(path.join(__dirname, '../scripts/update-bank-rates.py'), 'utf8');
const workflow = fs.readFileSync(path.join(__dirname, '../.github/workflows/bank-rates-daily.yml'), 'utf8');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/bank-rates.json'), 'utf8'));
const emptyFixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/empty-bank-rates.json'), 'utf8'));
const shell = fs.readFileSync(path.join(__dirname, '../assets/site-shell.js'), 'utf8');
const parserTests = fs.readFileSync(path.join(__dirname, 'test_bank_rates_updater.py'), 'utf8');

test('updater reads only official SBI, ICICI, Axis, HDFC, PNB and RBI sources', () => {
  for (const domain of ['sbi.bank.in', 'icici.bank.in', 'www.axis.bank.in', 'www.hdfc.bank.in', 'pnb.bank.in', 'rbi.org.in']) {
    assert.ok(updater.includes(domain), 'Missing official source: ' + domain);
  }
  assert.doesNotMatch(updater, /rapidapi|third.party.rate.api/i);
});

test('updater maps rates by explicit columns, excludes penalty/premium rows and fails closed', () => {
  assert.match(updater, /choose_rate_columns/);
  assert.match(updater, /eligible_deposit_table/);
  assert.match(updater, /above card rate/);
  assert.match(updater, /All official bank deposit-rate sources failed/);
  assert.match(updater, /successful_bank_refreshes/);
  assert.match(updater, /stale/);
  assert.match(updater, /Maximum published rate \(tenure-dependent\)/);
  for (const product of ['Home Loan', 'Car Loan', 'Education Loan', 'Personal Loan']) {
    assert.ok(updater.includes('"product": "' + product + '"'), 'Missing persistent loan links for ' + product);
  }
});

test('SIP widget separates market-linked assumptions from bank rates', () => {
  assert.match(widget, /SIP is not a bank deposit/);
  assert.match(widget, /not a bank interest rate or guaranteed return/);
  assert.match(widget, /These rates are not applied to the SIP projection/);
});

test('rate widget withholds bank rows unless the official source refreshed successfully', () => {
  assert.match(widget, /Never present a bank row unless its official source refreshed successfully/);
  assert.match(widget, /item\.url === row\.source && item\.status === 'updated'/);
  assert.match(widget, /status\.filter\(item => item\.status === 'updated'/);
  assert.match(widget, /Unverified rates are withheld/);
});

test('rate widget escapes external data and displays effective dates and sources', () => {
  assert.match(widget, /const esc = value/);
  assert.match(widget, /Rate data file last refreshed:/);
  assert.match(widget, /Verify the exact amount, tenure/);
  assert.match(widget, /Rate effective from/);
  assert.match(widget, /Official bank/);
  assert.match(widget, /Education Loan/);
  assert.match(widget, /Car Loan/);
  assert.match(widget, /Personal Loan/);
  assert.match(widget, /savings account interest rates/i);
  assert.match(widget, /Savings account rates \(reference\)/);
  assert.match(widget, /These are published savings-account rates for reference only/);
  assert.match(widget, /row.product === 'Savings'/);
  assert.match(widget, /if \(isLoan && rbi\.length\)/);
  assert.match(widget, /item.product === 'benchmark'/);
  assert.match(widget, /noopener noreferrer/);
  assert.match(widget, /fallbackSources/);
  assert.match(widget, /Official sources:/);
});

test('daily workflow is scheduled and manually dispatchable, and requests a Pages build', () => {
  assert.match(workflow, /schedule:/);
  assert.match(workflow, /workflow_dispatch/);
  assert.match(workflow, /permissions:\s+contents: write/);
  assert.match(workflow, /pages: write/);
  assert.match(workflow, /Test official bank-rate HTML table parsing/);
  assert.match(workflow, /Refresh rates from official public pages/);
  assert.match(workflow, /git push origin HEAD:main/);
  assert.match(workflow, /Request a GitHub Pages build/);
  assert.match(workflow, /gh api --method POST/);
});

test('shared site shell loads the widget only on relevant finance calculator routes', () => {
  assert.match(shell, /data-fc-bank-rates-widget/);
  assert.ok(shell.includes('bank-rates-widget.js'));
  assert.match(shell, /bank-rates-widget\.js\?v=20261203/);
  assert.match(shell, /savings/);
  assert.match(shell, /savings/);
});

test('fixture tests cover all source layouts and RBI benchmark ranges', () => {
  for (const name of [
    'test_sbi_chooses_revised_public',
    'test_header_mapping_survives_tables_with_more_than_six_tenures',
    'test_pnb_skips_bulk_deposit_table_before_retail_table',
    'test_pnb_maps_period_and_revised_rate_columns',
    'test_icici_uses_withdrawable_general_and_senior_columns',
    'test_hdfc_accepts_hyphenated_tenure',
    'test_icici_headline_maximum_rates_are_not_given_a_fabricated_tenure',
    'test_icici_does_not_borrow_senior_maximum_for_general_rate',
    'test_icici_does_not_borrow_senior_maximum_for_general_rate',
    'test_savings_rate_sources_parse_balance_based_rates',
    'test_sbi_non_callable_premium_table_is_excluded',
    'test_icici_penalty_table_is_excluded',
    'test_rbi_parses_policy_and_range_benchmarks'
  ]) assert.ok(parserTests.includes(name), 'Missing parser test: ' + name);
});

test('empty fixture tests initial state, while published rates data remains mutable', () => {
  assert.deepEqual(emptyFixture.bank_rates, []);
  assert.deepEqual(emptyFixture.rbi_benchmarks, []);
  assert.equal(emptyFixture.schema_version, 1);

  assert.equal(data.schema_version, 1);
  assert.ok(Array.isArray(data.bank_rates));
  assert.ok(Array.isArray(data.rbi_benchmarks));
  assert.ok(Array.isArray(data.sources));
  for (const product of ['Home Loan', 'Car Loan', 'Education Loan', 'Personal Loan']) {
    assert.ok(data.loan_rate_sources.some(item => item.product === product), 'Missing data-file loan links for ' + product);
  }
  for (const row of data.bank_rates) {
    assert.equal(typeof row.bank, 'string');
    assert.equal(typeof row.tenure, 'string');
    assert.equal(typeof row.general_rate, 'number');
    assert.ok(row.general_rate > 0 && row.general_rate <= 20);
    assert.ok(row.senior_rate === null || (typeof row.senior_rate === 'number' && row.senior_rate > 0 && row.senior_rate <= 20));
    assert.equal(typeof row.source, 'string');
  }
  for (const row of data.rbi_benchmarks) {
    assert.equal(typeof row.label, 'string');
    assert.equal(typeof row.rate, 'string');
    assert.ok(/^\d{1,2}(?:\.\d{1,2})?%(?:\s*-\s*\d{1,2}(?:\.\d{1,2})?%)?$/.test(row.rate));
  }
});

test('SBI rate freshness distinguishes the rate effective date from the official page update and source check', () => {
  const sbiSource = data.sources.find(item => item.bank === 'State Bank of India' && item.product === 'FD');
  const sbiRows = data.bank_rates.filter(row => row.bank === 'State Bank of India' && row.product === 'FD');
  assert.ok(sbiSource, 'SBI FD source metadata must exist');
  assert.equal(sbiSource.status, 'updated', 'manually verified current SBI source must not be labelled stale');
  assert.equal(sbiSource.page_updated_date, '16/06/2026');
  assert.ok(Date.parse(sbiSource.checked_at), 'SBI source check timestamp must be recorded');
  assert.ok(sbiRows.length > 0);
  assert.ok(sbiRows.every(row => row.effective_date === '15/12/2025'), 'the historical effective date must remain visible and accurate');
  assert.match(widget, /Rate effective from/);
  assert.match(widget, /Official page updated/);
  assert.match(widget, /Source checked/);
  assert.match(widget, /Rate data file last refreshed/);
});
