# Friendly Calculator Gemini MCP bridge

This Worker is a dedicated, allowlisted reverse proxy for Google Connected Apps domain verification and MCP access. It is separate from the website Worker and does not replace or edit the existing Supabase MCP endpoint.

## Routes
- `GET /.well-known/google-connected-apps`: serves Google's generated token from the `GOOGLE_CONNECTED_APPS_VERIFICATION_TOKEN` Worker secret. Returns HTTP 503 until configured.
- `GET /health`: forwards to the existing Supabase MCP health endpoint.
- `GET|POST|DELETE|OPTIONS /mcp`: forwards only to the existing Supabase MCP endpoint.
- Other paths are rejected; users cannot select the upstream host.

## Global endpoint choice

Google supports one global MCP endpoint. A country-code domain such as `.in` is suitable only for an India-exclusive launch. Do not use `mcp.friendlycalculator.in` for a worldwide launch.

For a no-new-domain-cost attempt, this Worker is configured for Cloudflare's account-scoped `workers.dev` hostname. Deploy it and use the exact HTTPS URL printed by Wrangler, with `/mcp` appended. `workers.dev` is a shared Cloudflare platform domain, not a domain the project owns outright; confirm in Google Connected Console that its challenge-token flow accepts this hostname before proceeding. If Google rejects it, a generic globally suitable domain will be required. Do not switch to `.in` unless the launch is India-only.

## Required secrets and client-IP integrity

Cloudflare rewrites `CF-Connecting-IP` to a shared Worker address on cross-zone Worker subrequests to another Cloudflare zone. Supabase's `*.supabase.co` endpoint is Cloudflare-fronted, so blindly forwarding that header would collapse anonymous users onto one quota identity.

The Worker reads the Cloudflare-injected `CF-Connecting-IP` from the visitor request and signs it with HMAC-SHA256. The Supabase Edge Function verifies the signature and timestamp before using the IP for anonymous quotas. The Worker overwrites client-supplied `x-fc-client-ip*` headers; Supabase never trusts those values without a valid signature.

Generate one random secret locally. Do not commit it or send it in chat:

```bash
openssl rand -hex 32
```

Set the same value in both services:

1. Cloudflare Worker Secret:
```bash
npx wrangler secret put MCP_PROXY_IP_HMAC_SECRET --config workers/gemini-mcp-bridge/wrangler.jsonc
```

2. Supabase Dashboard → project `gtuycqunlihegsbvvsol` → Edge Functions → Secrets. Add `MCP_PROXY_IP_HMAC_SECRET` with that same value. Supabase requires Owner or Administrator permission to create production secrets; new Edge Function secrets are available immediately without redeployment.

Do not deploy the Worker until both secrets are configured. If either secret is missing, proxied POST requests fail closed with HTTP 503.

## Deploy on Cloudflare Workers Free

From the repository root, with Wrangler installed and the authorized Cloudflare account selected:

```bash
npx wrangler deploy --config workers/gemini-mcp-bridge/wrangler.jsonc
```

Wrangler prints the assigned `workers.dev` URL. Confirm it is publicly reachable before using it in Google Connected Console. Cloudflare Workers Free currently allows 100,000 requests/day and 10 ms CPU time per invocation; exceeding daily requests may return error 1027. This is a free-tier cap, not unlimited capacity.

After Google generates the domain token (after you enter the MCP endpoint URL in Console), set it as a Worker Secret:

```bash
npx wrangler secret put GOOGLE_CONNECTED_APPS_VERIFICATION_TOKEN --config workers/gemini-mcp-bridge/wrangler.jsonc
```

## Google Console sequence
1. An authorized adult account owner/admin must personally review and accept Google's Connected Apps Terms; do not automate legal acceptance.
2. Create the app, inspect the irreversible category choices, then enter the exact Worker MCP endpoint URL.
3. Google then generates the domain token. Configure it with the Worker secret command above.
4. Verify `https://<assigned-workers-dev-host>/.well-known/google-connected-apps` returns HTTP 200 with the exact token and no redirect.
5. Select no authorization only after unauthenticated MCP `initialize` and `tools/list` return HTTP 200. Sync and test tools, add eligible testers, then submit for Google's review.
6. Publish only after Google shows `Ready to publish` and the authorized owner/admin chooses Publish.

## Live verification checklist
- `https://<assigned-workers-dev-host>/health` returns the existing MCP health JSON.
- `https://<assigned-workers-dev-host>/.well-known/google-connected-apps` returns the exact generated token directly with HTTP 200.
- An MCP Streamable HTTP client can initialize, list tools and execute a harmless calculation through `https://<assigned-workers-dev-host>/mcp`.
- Proxied anonymous calculation preserves per-client quota identity; spoofed or malformed `x-fc-client-ip*` headers are rejected upstream unless HMAC verifies.

## Tests

Run from the repository root:

```bash
npm --prefix workers/gemini-mcp-bridge test
```

Local tests cover token serving, unconfigured-token fail-closed behavior, signed client identity, spoofed header replacement, rejected paths and rejected methods. They do not replace live Cloudflare, DNS/TLS, Supabase secrets, Streamable HTTP or Google Console tests.
