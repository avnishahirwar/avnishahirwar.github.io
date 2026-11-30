# Friendly Calculator Gemini MCP bridge

This Worker is a dedicated, allowlisted reverse proxy for Google Connected Apps domain verification and MCP access. It is intentionally separate from the main website Worker and does not replace or edit the existing Supabase MCP endpoint.

## Routes

- `GET /.well-known/google-connected-apps`: serves Google's verification token from the `GOOGLE_CONNECTED_APPS_VERIFICATION_TOKEN` Worker secret. Returns HTTP 503 until Google has generated the token and the authorized account owner has configured it.
- `GET /health`: forwards to the existing Supabase MCP health endpoint.
- `GET|POST|DELETE|OPTIONS /mcp`: forwards only to the existing Supabase MCP endpoint, preserving MCP headers and streaming request bodies.
- All other paths are rejected. User input can never select the upstream host.

## Requirements before deployment

1. The `friendlycalculator.in` zone must be active in the Cloudflare account used for deployment.
2. Confirm `mcp.friendlycalculator.in` is not already assigned to another service. Cloudflare Custom Domains create their own DNS record and certificate; an existing CNAME on that hostname can block setup.
3. Keep the apex `friendlycalculator.in` DNS and existing website CNAME unchanged.
4. Use the Cloudflare account owner's own login and review the exact custom-domain change before deploying.
5. No Google token should be invented or hardcoded. Only set the Worker secret after Google generates the challenge token.

## Deploy (Cloudflare Workers Free plan)

From the repository root, with Wrangler installed and the authorized Cloudflare account selected:

```bash
npx wrangler deploy --config workers/gemini-mcp-bridge/wrangler.jsonc
```

After Google issues the token in Connected Console:

```bash
npx wrangler secret put GOOGLE_CONNECTED_APPS_VERIFICATION_TOKEN --config workers/gemini-mcp-bridge/wrangler.jsonc
```

Then verify:

- `https://mcp.friendlycalculator.in/health` returns the upstream health JSON.
- `https://mcp.friendlycalculator.in/.well-known/google-connected-apps` returns HTTP 200 with Google's exact token in `verification_tokens`, without redirects.
- A real MCP Streamable HTTP client can list tools and execute one harmless calculation through `https://mcp.friendlycalculator.in/mcp`.

Cloudflare's current Workers Free plan lists 100,000 requests per day; exceeding the daily limit can produce error 1027. This is a free-tier limit, not unlimited service capacity. Review the plan before public rollout.

## Tests

Run:

```bash
npm test
```

The local Node tests cover token serving, the unconfigured-token guard, fixed-upstream MCP request forwarding, rejected arbitrary paths and rejected HTTP methods. They do not replace live Cloudflare, DNS, TLS, CORS or Google Console tests. Cloudflare documents that `CF-Connecting-IP` is preserved for Worker subrequests to a non-Cloudflare customer zone when the incoming headers are forwarded unchanged; the bridge deliberately preserves the original request headers so the Supabase anonymous per-client quota can continue to identify the caller.
