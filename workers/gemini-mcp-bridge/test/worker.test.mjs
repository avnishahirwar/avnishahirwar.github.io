import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.mjs';

const originalFetch = globalThis.fetch;

test.afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('serves Google verification token only when configured', async () => {
  const response = await worker.fetch(
    new Request('https://mcp.friendlycalculator.in/.well-known/google-connected-apps'),
    { GOOGLE_CONNECTED_APPS_VERIFICATION_TOKEN: 'google-test-token' },
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { verification_tokens: ['google-test-token'] });
});

test('does not invent a verification token', async () => {
  const response = await worker.fetch(
    new Request('https://mcp.friendlycalculator.in/.well-known/google-connected-apps'),
    {},
  );
  assert.equal(response.status, 503);
});

test('forwards MCP POST body and protocol headers to the fixed upstream', async () => {
  let observed;
  globalThis.fetch = async (request) => {
    observed = request;
    return new Response('{"jsonrpc":"2.0","result":{}}', {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };

  const response = await worker.fetch(new Request('https://mcp.friendlycalculator.in/mcp?x=1', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      'mcp-protocol-version': '2025-03-26',
    },
    body: '{"jsonrpc":"2.0","method":"tools/list","id":1}',
  }), {});

  assert.equal(observed.url, 'https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp/mcp?x=1');
  assert.equal(observed.headers.get('mcp-protocol-version'), '2025-03-26');
  assert.equal(await observed.text(), '{"jsonrpc":"2.0","method":"tools/list","id":1}');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('rejects paths outside the allowlist without proxying', async () => {
  globalThis.fetch = async () => {
    throw new Error('fetch should not be called');
  };
  const response = await worker.fetch(new Request('https://mcp.friendlycalculator.in/arbitrary'), {});
  assert.equal(response.status, 404);
});

test('rejects unsupported methods', async () => {
  const response = await worker.fetch(new Request('https://mcp.friendlycalculator.in/mcp', {
    method: 'PUT',
  }), {});
  assert.equal(response.status, 405);
});
