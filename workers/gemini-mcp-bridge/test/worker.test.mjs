import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.mjs';

const originalFetch = globalThis.fetch;
const TEST_SECRET = 'test-only-secret-for-worker-hmac-1234567890';

async function expectedHmac(secret, message) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const bytes = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
test.afterEach(() => { globalThis.fetch = originalFetch; });

test('serves Google verification token only when configured', async () => {
  const response = await worker.fetch(new Request('https://friendly-calculator-gemini-mcp.example.workers.dev/.well-known/google-connected-apps'),
    { GOOGLE_CONNECTED_APPS_VERIFICATION_TOKEN: 'google-test-token' });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { verification_tokens: ['google-test-token'] });
});
test('does not invent a verification token', async () => {
  const response = await worker.fetch(new Request('https://friendly-calculator-gemini-mcp.example.workers.dev/.well-known/google-connected-apps'), {});
  assert.equal(response.status, 503);
});
test('fails closed when trusted IP signing is not configured', async () => {
  globalThis.fetch = async () => { throw new Error('fetch should not be called'); };
  const response = await worker.fetch(new Request('https://friendly-calculator-gemini-mcp.example.workers.dev/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.8' },
    body: '{"jsonrpc":"2.0","method":"tools/list","id":1}',
  }), {});
  assert.equal(response.status, 503);
});
test('signs edge-observed client IP and preserves MCP details while overwriting spoofed headers', async () => {
  let observed;
  globalThis.fetch = async (request) => {
    observed = request;
    return new Response('{"jsonrpc":"2.0","result":{}}', { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const before = Date.now();
  const response = await worker.fetch(new Request('https://friendly-calculator-gemini-mcp.example.workers.dev/mcp?x=1', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      'mcp-protocol-version': '2025-03-26',
      'cf-connecting-ip': '203.0.113.17',
      'x-fc-client-ip': '198.51.100.99',
      'x-fc-client-ip-timestamp': '1',
      'x-fc-client-ip-signature': 'spoofed',
    },
    body: '{"jsonrpc":"2.0","method":"tools/list","id":1}',
  }), { MCP_PROXY_IP_HMAC_SECRET: TEST_SECRET });
  const after = Date.now();
  assert.equal(observed.url, 'https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp/mcp?x=1');
  assert.equal(observed.headers.get('mcp-protocol-version'), '2025-03-26');
  assert.equal(observed.headers.get('x-fc-client-ip'), '203.0.113.17');
  assert.notEqual(observed.headers.get('x-fc-client-ip'), '198.51.100.99');
  const timestamp = Number(observed.headers.get('x-fc-client-ip-timestamp'));
  assert.ok(timestamp >= before && timestamp <= after);
  assert.equal(observed.headers.get('x-fc-client-ip-signature'),
    await expectedHmac(TEST_SECRET, `friendly-calculator-mcp-proxy-v1\\n203.0.113.17\\n${timestamp}`));
  assert.equal(await observed.text(), '{"jsonrpc":"2.0","method":"tools/list","id":1}');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
});
test('rejects paths outside the allowlist without proxying', async () => {
  globalThis.fetch = async () => { throw new Error('fetch should not be called'); };
  const response = await worker.fetch(new Request('https://friendly-calculator-gemini-mcp.example.workers.dev/arbitrary'), {});
  assert.equal(response.status, 404);
});
test('rejects unsupported methods', async () => {
  const response = await worker.fetch(new Request('https://friendly-calculator-gemini-mcp.example.workers.dev/mcp', { method: 'PUT' }), {});
  assert.equal(response.status, 405);
});
