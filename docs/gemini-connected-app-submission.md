# Friendly Calculator — Google Connected Apps submission prep

Status: preparation only. This document does not claim Google preview access, approval, or publication.

## Product summary

- Display name: Friendly Calculator
- Website: https://friendlycalculator.in/
- Public privacy policy: https://friendlycalculator.in/calculator/privacy.html
- Public terms: https://friendlycalculator.in/calculator/terms.html
- MCP protocol: Streamable HTTP; the pinned `@modelcontextprotocol/sdk` v1.25.3 is on the v1 line that supports MCP through `2025-11-25`, which matches Google's current maximum supported protocol version.
- Current MCP endpoint: https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp/mcp
- Current health endpoint: https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp/health
- Current MCP tools: `list_supported_calculators`, `calculate`
- Scope: 20 API-enabled calculator operations, not the entire website catalogue.
- Authentication: anonymous calculations are supported; no API key is required for the anonymous tier. Optional API keys use the existing account quota.
- Anonymous limits: 10 calculations per client IP per UTC day and 5 requests per minute. Users sharing an IP address share the daily limit.

## Proposed public app details

**Description (under 30 words)**

Use Friendly Calculator to calculate common financial, business and everyday figures, discover supported calculators, and understand formulas and assumptions.

**Capabilities (one capability per entry)**

- Calculate supported financial and everyday estimates, including GST, EMI, FD, SIP, PPF, income tax, salary, BMI, fuel cost and electricity.
- List supported calculator operations and explain the inputs required for each calculation.
- Explain calculation formulas, assumptions, and result breakdowns.

**Example prompts**

- @Friendly Calculator calculate GST on ₹12,000 at 18%.
- @Friendly Calculator estimate the monthly EMI for a ₹15,00,000 loan at 9% over 20 years.
- Show me the supported calculators in Friendly Calculator and explain the inputs for an SIP estimate.

**Website and legal URLs**

- Website: https://friendlycalculator.in/
- Terms of Service: https://friendlycalculator.in/calculator/terms.html
- Privacy Policy: https://friendlycalculator.in/calculator/privacy.html

**Icon**

- Upload `assets/friendly-calculator-gemini-icon-512.png` (512 × 512 PNG, under 1 MB).

## Required registration sequence

1. Request access to the Connected Apps Platform preview at https://developers.google.com/connected-apps/ . Google says access is opening in phases; submitting a request does not grant access.
2. Use a Google account whose account owner/admin is authorized to accept the Connected Apps Terms of Service. The account owner/admin must review and accept the agreement personally; do not accept legal terms on someone else's behalf.
3. Inspect the available app categories before choosing. Google says the category cannot be changed later without creating a new app; do not guess or select a category until the console's choices are reviewed.
4. Create a Connected App named Friendly Calculator and select the MCP server connection type.
5. Add the public details and legal URLs above. Initially target the Gemini app. Choose only countries/regions and languages actually supported in the Console; start with English unless Hindi copy and tool behavior have been verified.
6. Deploy the candidate bridge, then enter its exact MCP endpoint URL in Connected Console. Google generates the domain-verification token after the endpoint is entered; configure that token at `/.well-known/google-connected-apps`, verify HTTP 200 without redirects, then continue to credentials and tool sync.
7. Google's troubleshooting guide says to select **No** under authorization only after unauthenticated `initialize` and `tools/list` calls return HTTP 200 at the exact MCP path. The current MCP function is deployed with `verify_jwt=false` and provides an anonymous tier, so validate this end-to-end before selecting No. Do not expose service-role keys or any API secrets.
8. Sync the two MCP tools, review schemas and policy annotations, test all example prompts, add authorized testers, and fix every blocking issue.
9. Submit for Google's review only after successful testing. Publish only after Google's release state changes to Ready to publish and the authorized account owner chooses Publish.

## Production endpoint and domain verification

The existing Cloudflare Pages project already serves the public site on `friendly-calculator.pages.dev`. That is the preferred no-new-domain-cost candidate for a global MCP endpoint because it uses a generic `.dev` suffix. Do not use `mcp.friendlycalculator.in` for a worldwide launch: Google says ccTLD endpoints such as `.in` are limited to country-exclusive launches.

**Candidate Google MCP endpoint:** `https://friendly-calculator.pages.dev/mcp`

**Google verification URL:** `https://friendly-calculator.pages.dev/.well-known/google-connected-apps`

Google requires the verification URL to return HTTP 200 directly over HTTPS, without redirects, and to include the exact token generated in Connected Console. The Pages middleware in this PR now exempts only `/mcp`, `/health`, and the verification path from the site's existing pages.dev → friendlycalculator.in redirect. Ordinary website paths retain their current redirect.

The Pages middleware is deliberately fail-closed:

- `/mcp` returns HTTP 503 until `MCP_PROXY_ENABLED=true` is configured in Cloudflare Pages.
- The HMAC secret must exist in both Cloudflare Pages and Supabase before enabling MCP POST requests.
- The Pages Function signs the client IP observed by Cloudflare with HMAC-SHA256; the Supabase MCP function verifies the signature and a 60-second timestamp before using the IP for anonymous quota.
- The Google token path returns HTTP 503 until Google generates the token and the exact value is saved as a Pages secret.
- All proxy destinations are hard-coded to the existing Supabase MCP service; arbitrary paths and caller-supplied upstream URLs are not forwarded.

### Safe deployment order

1. Merge and deploy the Pages middleware and updated Supabase MCP source only after the PR checks are reviewed. Existing direct Supabase MCP clients remain available.
2. Generate one random secret locally (never commit it or send it in chat):

   `openssl rand -hex 32`

3. Add that exact value as `MCP_PROXY_IP_HMAC_SECRET` in **both** places:
   - Cloudflare Dashboard → Workers & Pages → Pages project `friendly-calculator` → Settings → Variables and Secrets → add secret to Production (and Preview if preview testing is needed).
   - Supabase Dashboard → project `gtuycqunlihegsbvvsol` → Edge Functions → Secrets → add `MCP_PROXY_IP_HMAC_SECRET`.

   Supabase requires Owner or Administrator permission to create production secrets. New Edge Function secrets are available immediately without redeployment.
4. Deploy the updated `friendly-calculator-mcp` Edge Function. Keep `MCP_PROXY_ENABLED` unset during this step, so the new Pages MCP endpoint stays closed.
5. In Connected Console, enter `https://friendly-calculator.pages.dev/mcp`. Google then supplies the verification token. Add the exact value as the Cloudflare Pages Production secret `GOOGLE_CONNECTED_APPS_VERIFICATION_TOKEN`.
6. Verify `https://friendly-calculator.pages.dev/.well-known/google-connected-apps` returns HTTP 200, no redirects, and the exact `verification_tokens` JSON.
7. Only after the Supabase function verifier and both HMAC secrets are confirmed live, set the Cloudflare Pages Production variable `MCP_PROXY_ENABLED` to the literal string `true`.
8. Test unauthenticated MCP `initialize`, `tools/list`, and one harmless calculation. Also confirm distinct client IPs receive separate anonymous quota buckets. If any verification fails, remove/disable `MCP_PROXY_ENABLED` before continuing.
9. Sync tools in Connected Console, test with eligible testers, then submit for Google review. Publish only after Google shows `Ready to publish` and the authorized account owner/admin chooses Publish.

### Secret rotation and rollback

For a secret rotation, temporarily disable the Pages bridge by removing or changing `MCP_PROXY_ENABLED`; update the Pages and Supabase HMAC secret values to the same new value, verify both are active, then re-enable the bridge. For a rollback, disable the Pages bridge first, then roll back the Supabase verifier code. This avoids a live bridge accepting unsigned IP forwarding or failing quota checks during a partial rollout.

The earlier standalone `workers/gemini-mcp-bridge` implementation remains as an un-deployed alternative in this PR; the existing Cloudflare Pages middleware is now the intended production route. No Cloudflare secret, Google token, or live deployment has been configured from this branch.

## Eligibility and policy notes

- Google Connected Apps Platform is currently in developer preview and access is phased. A public website or working MCP endpoint does not automatically grant preview access.
- Google's user-facing custom MCP connection/testing flow currently requires the user to be 18 or older and located in the United States; the current help page also says the custom app is English-only. This consumer testing flow is not available to under-18 users or users outside the US. Do not misstate age/location or try to bypass these restrictions. The separate developer preview/publication path must be checked directly with Google.
- The Connected Apps Platform preview is a separate developer onboarding flow. Confirm the selected Google account's eligibility directly with Google; do not assume India access or global publication is available.
- The Google Connected Console requires an account owner/admin to accept its Terms of Service. This is a legal account action, not an automation step.
- Do not claim Google partnership, approval, endorsement, or publication until Google's review and published release state confirm it.

## Current readiness

| Requirement | Status |
|---|---|
| Public MCP Streamable HTTP server | Supabase reports function ACTIVE v12; recheck live HTTP endpoint before submission |
| MCP server `instructions` field | Missing in deployed v12; added in this PR, requires deployment and initialize-response verification |
| MCP protocol compatibility | SDK v1.25.3; confirm `2025-11-25` handshake during live test |
| Two MCP tools and 20 API-enabled operations | Documented in current discovery metadata |
| Privacy Policy and Terms URLs | Already published |
| 512 × 512 PNG app icon | Prepared in this branch |
| Description, capabilities and example prompts | Prepared above |
| Google preview access | Not confirmed |
| Google-generated domain challenge token | Not available yet |
| Cloudflare Pages MCP route | Added in PR; endpoint remains disabled until secrets and verifier are deployed |
| Console tool sync and Gemini testing | Not done |
| Google review and publication | Not submitted |

## Official references

- Connected Apps overview: https://developers.google.com/connected-apps/
- MCP developer guide: https://developers.google.com/connected-apps/mcp
- Prerequisites: https://developers.google.com/connected-apps/gpc/prerequisites
- Register, test and publish: https://developers.google.com/connected-apps/gpc/perform-the-steps
- Gemini custom MCP app eligibility: https://support.google.com/gemini/answer/17209137
