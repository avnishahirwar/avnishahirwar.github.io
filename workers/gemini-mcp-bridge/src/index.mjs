const UPSTREAM_BASE = 'https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp';
const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};
const IP_SIGNING_CONTEXT = 'friendly-calculator-mcp-proxy-v1';

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), { status, headers: JSON_HEADERS });
}
function upstreamUrl(pathname, search) {
  return `${UPSTREAM_BASE}${pathname}${search}`;
}
function isSafeClientIp(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 64
    && !/[\\s\\u0000-\\u001f\\u007f]/.test(value);
}
function toHex(bytes) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return toHex(new Uint8Array(signature));
}

async function proxyRequest(request, targetUrl, env) {
  try {
    // The upstream host is fixed here, never derived from user input.
    // Clone the original Request to preserve streaming bodies and MCP headers.
    const upstreamRequest = new Request(targetUrl, request);
    const headers = new Headers(upstreamRequest.headers);

    // Cross-zone Cloudflare Worker subrequests rewrite CF-Connecting-IP.
    // Sign the IP observed at this Worker edge; Supabase verifies it before quota use.
    if (new URL(targetUrl).pathname.endsWith('/mcp') && request.method === 'POST') {
      const secret = env?.MCP_PROXY_IP_HMAC_SECRET?.trim() || '';
      const clientIp = request.headers.get('cf-connecting-ip')?.trim() || '';
      if (new TextEncoder().encode(secret).length < 32 || !isSafeClientIp(clientIp)) {
        return jsonResponse(503, { ok: false, error: 'Trusted client identity forwarding is not configured.' });
      }
      const timestamp = String(Date.now());
      const message = `${IP_SIGNING_CONTEXT}\\n${clientIp}\\n${timestamp}`;
      const signature = await hmacHex(secret, message);
      // Always overwrite client-supplied proxy identity headers.
      headers.set('x-fc-client-ip', clientIp);
      headers.set('x-fc-client-ip-timestamp', timestamp);
      headers.set('x-fc-client-ip-signature', signature);
    }

    const signedRequest = new Request(upstreamRequest, { headers });
    const upstreamResponse = await fetch(signedRequest, { redirect: 'manual' });
    const responseHeaders = new Headers(upstreamResponse.headers);
    responseHeaders.set('cache-control', 'no-store');
    responseHeaders.set('x-content-type-options', 'nosniff');
    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers: responseHeaders,
    });
  } catch {
    return jsonResponse(502, { ok: false, error: 'The Friendly Calculator MCP upstream is temporarily unavailable.' });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/.well-known/google-connected-apps') {
      if (request.method !== 'GET') return jsonResponse(405, { ok: false, error: 'Method not allowed.' });
      const token = env?.GOOGLE_CONNECTED_APPS_VERIFICATION_TOKEN?.trim();
      if (!token) return jsonResponse(503, { ok: false, error: 'Google domain-verification token has not been configured.' });
      return jsonResponse(200, { verification_tokens: [token] });
    }
    if (url.pathname === '/health') {
      if (!['GET', 'HEAD'].includes(request.method)) return jsonResponse(405, { ok: false, error: 'Method not allowed.' });
      return proxyRequest(request, upstreamUrl('/health', url.search), env);
    }
    if (url.pathname === '/mcp') {
      if (!['GET', 'POST', 'DELETE', 'OPTIONS'].includes(request.method)) return jsonResponse(405, { ok: false, error: 'Method not allowed.' });
      return proxyRequest(request, upstreamUrl('/mcp', url.search), env);
    }
    return jsonResponse(404, { ok: false, error: 'Not found.' });
  },
};
