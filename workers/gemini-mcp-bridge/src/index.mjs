const UPSTREAM_BASE =
  'https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp';

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: JSON_HEADERS,
  });
}

function upstreamUrl(pathname, search) {
  return `${UPSTREAM_BASE}${pathname}${search}`;
}

async function proxyRequest(request, targetUrl) {
  try {
    // The upstream host is fixed here, never derived from user input. Cloning
    // the original Request preserves MCP headers and streaming request bodies.
    const upstreamRequest = new Request(targetUrl, request);
    const upstreamResponse = await fetch(upstreamRequest, { redirect: 'manual' });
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/.well-known/google-connected-apps') {
      if (request.method !== 'GET') {
        return jsonResponse(405, { ok: false, error: 'Method not allowed.' });
      }

      const token = env?.GOOGLE_CONNECTED_APPS_VERIFICATION_TOKEN?.trim();
      if (!token) {
        return jsonResponse(503, {
          ok: false,
          error: 'Google domain-verification token has not been configured.',
        });
      }

      return jsonResponse(200, { verification_tokens: [token] });
    }

    if (url.pathname === '/health') {
      if (!['GET', 'HEAD'].includes(request.method)) {
        return jsonResponse(405, { ok: false, error: 'Method not allowed.' });
      }
      return proxyRequest(request, upstreamUrl('/health', url.search));
    }

    if (url.pathname === '/mcp') {
      if (!['GET', 'POST', 'DELETE', 'OPTIONS'].includes(request.method)) {
        return jsonResponse(405, { ok: false, error: 'Method not allowed.' });
      }
      return proxyRequest(request, upstreamUrl('/mcp', url.search));
    }

    return jsonResponse(404, { ok: false, error: 'Not found.' });
  },
};
