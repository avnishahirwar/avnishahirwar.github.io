'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {ensureTrustBlock, MARK} = require('../scripts/add-brand-trust-block.cjs');

test('existing calculator trust blocks are refreshed without duplicate markup', () => {
  const input = '<!doctype html><html><head></head><body><main><h1>Calculator</h1></main>' +
    '<aside class="fc-trust" data-fc-trust="1"><h2>About this calculator</h2><p>Results are estimates for planning and learning, not professional advice.</p></aside>' +
    '</body></html>';
  const output = ensureTrustBlock(input, '2026-12-10');
  assert.match(output, /Maintained by Friendly Calculator\. Founded by Avnish Ahirwar\./);
  assert.match(output, /Last updated: 10 December 2026/);
  assert.match(output, /Each result follows the inputs and method shown on this page/);
  assert.doesNotMatch(output, /not professional advice|not a substitute/i);
  assert.equal((output.match(new RegExp(MARK, 'g')) || []).length, 1);
  assert.match(output, /rel="manifest"/);
});

test('new calculator pages receive the same trust block exactly once', () => {
  const input = '<!doctype html><html><head></head><body><main><h1>New calculator</h1></main></body></html>';
  const output = ensureTrustBlock(input, '2026-12-10');
  assert.equal((output.match(new RegExp(MARK, 'g')) || []).length, 1);
  assert.match(output, /How we calculate/);
  assert.match(output, /Editorial policy/);
  assert.equal(ensureTrustBlock(output, '2026-12-10'), output);
});
