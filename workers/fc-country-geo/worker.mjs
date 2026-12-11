const allowedOrigins = new Set([
  "https://friendlycalculator.in",
  "https://www.friendlycalculator.in"
]);

function corsHeaders(origin) {
  const headers = {
    "Vary": "Origin",
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff"
  };
  if (allowedOrigins.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
    headers["Access-Control-Max-Age"] = "86400";
  }
  return headers;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      if (!allowedOrigins.has(origin)) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (request.method !== "GET") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: corsHeaders(origin)
      });
    }

    if (url.pathname !== "/country") {
      return new Response(JSON.stringify({ error: "Not found" }), {
        status: 404,
        headers: corsHeaders(origin)
      });
    }

    if (origin && !allowedOrigins.has(origin)) {
      return new Response(JSON.stringify({ error: "Origin not allowed" }), {
        status: 403,
        headers: corsHeaders("")
      });
    }

    const cf = request.cf || {};
    const code = typeof cf.country === "string" && /^[A-Z]{2}$/.test(cf.country) &&
      cf.country !== "XX" && cf.country !== "T1"
      ? cf.country
      : null;

    return new Response(JSON.stringify({
      countryCode: code,
      continentCode: typeof cf.continent === "string" ? cf.continent : null,
      source: "cloudflare-edge",
      detected: Boolean(code)
    }), {
      status: 200,
      headers: corsHeaders(origin)
    });
  }
};