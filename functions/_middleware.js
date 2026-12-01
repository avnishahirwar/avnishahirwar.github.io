/**
 * Friendly Calculator Cloudflare Pages middleware.
 *
 * Keep ordinary pages.dev requests redirected to the canonical website, while
 * hosting the global Gemini MCP endpoint and Google verification challenge on
 * the existing generic-TLD Pages hostname. MCP proxying is disabled by default
 * until the Supabase signature verifier and matching HMAC secrets are deployed.
 */
const PREVIEW_ROOT = 'friendly-calculator.pages.dev';
const PREVIEW_SUFFIX = '.friendly-calculator.pages.dev';
const PRODUCTION_ORIGIN = 'https://friendlycalculator.in';
const MCP_UPSTREAM = 'https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp';
const IP_SIGNING_CONTEXT = 'friendly-calculator-mcp-proxy-v1';

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), { status, headers: JSON_HEADERS });
}

function isSafeClientIp(value) {
  return typeof value === 'string'
    && value.length > 0
    && value.length <= 64
    && !(/[\s\u0000-\u001f\u007f]/.test(value));
}

function toHex(bytes) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return toHex(new Uint8Array(signature));
}

async function proxyRequest(request, env, pathname) {
  if (pathname === '/mcp' && env?.MCP_PROXY_ENABLED !== 'true') {
    return jsonResponse(503, {
      ok: false,
      error: 'The Friendly Calculator Gemini MCP endpoint is not enabled yet.',
    });
  }

  try {
    const url = new URL(request.url);
    const targetUrl = `${MCP_UPSTREAM}${pathname}${url.search}`;
    const upstreamRequest = new Request(targetUrl, request);
    const headers = new Headers(upstreamRequest.headers);

    // Supabase is on a separate Cloudflare zone, so CF-Connecting-IP is
    // rewritten for the cross-zone subrequest. Sign the visitor IP observed
    // by this Pages Function; the Supabase function verifies it before quota use.
    if (pathname === '/mcp' && request.method === 'POST') {
      const secret = env?.MCP_PROXY_IP_HMAC_SECRET?.trim() || '';
      const clientIp = request.headers.get('cf-connecting-ip')?.trim() || '';
      if (new TextEncoder().encode(secret).length < 32 || !isSafeClientIp(clientIp)) {
        return jsonResponse(503, {
          ok: false,
          error: 'Trusted client identity forwarding is not configured.',
        });
      }

      const timestamp = String(Date.now());
      const message = `${IP_SIGNING_CONTEXT}\n${clientIp}\n${timestamp}`;
      const signature = await hmacHex(secret, message);

      // Overwrite all caller-supplied identity headers; never trust them.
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
    return jsonResponse(502, {
      ok: false,
      error: 'The Friendly Calculator MCP upstream is temporarily unavailable.',
    });
  }
}

export async function onRequest(context) {
  const request = context.request;
  const url = new URL(request.url);
  const hostname = url.hostname.toLowerCase();
  const isPagesHost = hostname === PREVIEW_ROOT || hostname.endsWith(PREVIEW_SUFFIX);

  // Google supplies this token only after the MCP endpoint URL is entered
  // in Connected Console. Never fabricate a token or redirect this path.
  if (isPagesHost && url.pathname === '/.well-known/google-connected-apps') {
    if (request.method !== 'GET') {
      return jsonResponse(405, { ok: false, error: 'Method not allowed.' });
    }
    const token = context.env?.GOOGLE_CONNECTED_APPS_VERIFICATION_TOKEN?.trim();
    if (!token) {
      return jsonResponse(503, {
        ok: false,
        error: 'Google domain-verification token has not been configured.',
      });
    }
    return jsonResponse(200, { verification_tokens: [token] });
  }

  if (isPagesHost && url.pathname === '/mcp') {
    if (!['GET', 'POST', 'DELETE', 'OPTIONS'].includes(request.method)) {
      return jsonResponse(405, { ok: false, error: 'Method not allowed.' });
    }
    return proxyRequest(request, context.env, '/mcp');
  }

  if (isPagesHost && url.pathname === '/health') {
    if (!['GET', 'HEAD'].includes(request.method)) {
      return jsonResponse(405, { ok: false, error: 'Method not allowed.' });
    }
    return proxyRequest(request, context.env, '/health');
  }

  // Preserve the site's existing canonical-domain redirect for every normal page.
  const hasPreviewOptIn = url.searchParams.get('fc-preview') === '1';
  if (isPagesHost && hasPreviewOptIn) {
    const response = await context.next();
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('text/html') || !response.body || response.status === 204 || response.status === 304) {
      return response;
    }

    // Legacy localized and calculator HTML still contains direct GA4 snippets.
    // Strip those tags from every Pages preview response so QA traffic never
    // enters the production GA4 property, without changing production HTML.
    const html = await response.text();
    const previewHtml = html
      .replace(/<script\s+async\s+src=["']https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=G-QVWQSEDRGL["'][^>]*>\s*<\/script>/gi, '')
      .replace(/<script\b[^>]*>[\s\S]*?gtag\(\s*["']config["']\s*,\s*["']G-QVWQSEDRGL["']\s*\)\s*;?[\s\S]*?<\/script>/gi, '');
    const headers = new Headers(response.headers);
    headers.delete('content-length');
    headers.delete('content-encoding');
    headers.delete('etag');
    headers.set('cache-control', 'no-store');
    return new Response(previewHtml, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  if (!isPagesHost || hasPreviewOptIn) {
    return context.next();
  }

  const destination = new URL(`${url.pathname}${url.search}`, PRODUCTION_ORIGIN);
  return Response.redirect(destination.toString(), 301);
}
