import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../../../functions/_middleware.js', import.meta.url), 'utf8');
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const { onRequest } = await import(moduleUrl);

const originalFetch = globalThis.fetch;
const TEST_SECRET = 'test-only-secret-for-pages-hmac-1234567890';

async function expectedHmac(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const bytes = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function makeContext(url, { method = 'GET', headers = {}, body, env = {} } = {}) {
  return {
    request: new Request(url, { method, headers, body }),
    env,
    next: async () => new Response('next'),
  };
}

test.afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('Google verification path serves only a configured token with HTTP 200', async () => {
  const response = await onRequest(makeContext(
    'https://friendly-calculator.pages.dev/.well-known/google-connected-apps',
    { env: { GOOGLE_CONNECTED_APPS_VERIFICATION_TOKEN: 'google-test-token' } },
  ));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { verification_tokens: ['google-test-token'] });
  assert.equal(response.headers.get('location'), null);
});

test('Google verification path fails closed when no token exists', async () => {
  const response = await onRequest(makeContext('https://friendly-calculator.pages.dev/.well-known/google-connected-apps'));
  assert.equal(response.status, 503);
});

test('MCP endpoint remains disabled until explicitly enabled', async () => {
  globalThis.fetch = async () => {
    throw new Error('fetch should not be called while the endpoint is disabled');
  };
  const response = await onRequest(makeContext('https://friendly-calculator.pages.dev/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.8' },
    body: '{"jsonrpc":"2.0","method":"tools/list","id":1}',
  }));
  assert.equal(response.status, 503);
});

test('enabled MCP endpoint signs Cloudflare-observed IP, overwrites spoofed headers and preserves MCP body', async () => {
  let observed;
  globalThis.fetch = async (request) => {
    observed = request;
    return new Response('{"jsonrpc":"2.0","result":{}}', {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };

  const before = Date.now();
  const response = await onRequest(makeContext('https://friendly-calculator.pages.dev/mcp?sample=1', {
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
    env: { MCP_PROXY_ENABLED: 'true', MCP_PROXY_IP_HMAC_SECRET: TEST_SECRET },
  }));
  const after = Date.now();

  assert.equal(observed.url, 'https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp/mcp?sample=1');
  assert.equal(observed.headers.get('mcp-protocol-version'), '2025-03-26');
  assert.equal(observed.headers.get('x-fc-client-ip'), '203.0.113.17');
  assert.notEqual(observed.headers.get('x-fc-client-ip'), '198.51.100.99');
  const timestamp = Number(observed.headers.get('x-fc-client-ip-timestamp'));
  assert.ok(timestamp >= before && timestamp <= after);
  assert.equal(
    observed.headers.get('x-fc-client-ip-signature'),
    await expectedHmac(TEST_SECRET, `friendly-calculator-mcp-proxy-v1\n203.0.113.17\n${timestamp}`),
  );
  assert.equal(await observed.text(), '{"jsonrpc":"2.0","method":"tools/list","id":1}');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('health endpoint proxies to the fixed Supabase upstream', async () => {
  let target;
  globalThis.fetch = async (request) => {
    target = request.url;
    return new Response('{"ok":true}', { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const response = await onRequest(makeContext('https://friendly-calculator.pages.dev/health'));
  assert.equal(target, 'https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp/health');
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
});

test('normal pages.dev paths retain the previous canonical redirect', async () => {
  const response = await onRequest(makeContext('https://friendly-calculator.pages.dev/some-page?x=1'));
  assert.equal(response.status, 301);
  assert.equal(response.headers.get('location'), 'https://friendlycalculator.in/some-page?x=1');
});

test('custom domain requests continue through to the existing website', async () => {
  const response = await onRequest(makeContext('https://friendlycalculator.in/'));
  assert.equal(await response.text(), 'next');
});
