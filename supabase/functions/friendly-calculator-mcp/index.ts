import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { z } from "zod";
import { createAnonymousIdentity } from "../_shared/anonymous-mcp-auth.ts";

const CALCULATORS = [
  { id: "gst", name: "GST Calculator" },
  { id: "emi", name: "EMI Calculator" },
  { id: "fd", name: "Fixed Deposit Calculator" },
  { id: "discount", name: "Discount Calculator" },
  { id: "profit-loss", name: "Profit and Loss Calculator" },
  { id: "income-tax", name: "Income Tax Calculator" },
  { id: "salary-tds", name: "Salary TDS Calculator" },
  { id: "bmi", name: "BMI Calculator" },
  { id: "epf", name: "EPF Calculator" },
  { id: "savings-interest", name: "Savings Interest Calculator" },
  { id: "salary", name: "Salary Calculator" },
  { id: "inflation", name: "Inflation Calculator" },
  { id: "fuel-cost", name: "Fuel Cost Calculator" },
  { id: "age", name: "Age Calculator" },
  { id: "electricity", name: "Electricity Bill Calculator" },
  { id: "sip", name: "SIP Calculator" },
  { id: "ppf", name: "PPF Calculator" },
  { id: "ctc-salary", name: "CTC Salary Calculator" },
  { id: "hra", name: "HRA Calculator" },
  { id: "basic", name: "Basic Calculator" }
] as const;

const app = new Hono();
const mcpApp = new Hono();

// Public Glama ownership proof is read by a separate origin during verification.
app.use("*", cors({
  origin: "*",
  allowMethods: ["GET", "OPTIONS"],
  allowHeaders: ["Content-Type"]
}));

// Glama appends /.well-known/glama.json to the exact MCP endpoint URL.
// Handle the proof suffix at the outer function router before the MCP sub-app mount.
app.use("*", async (c, next) => {
  if (c.req.method === "GET" && c.req.path.endsWith("/mcp/.well-known/glama.json")) {
    return c.json({
      "$schema": "https://glama.ai/mcp/schemas/connector.json",
      "claim": "glama_claim_U2YTijKnvtRZm4Ogq7pyOWBS9yKBDHg8"
    });
  }
  await next();
});

mcpApp.use("*", cors({
  origin: "*",
  allowMethods: ["GET", "POST", "DELETE", "OPTIONS"],
  allowHeaders: [
    "Content-Type",
    "Authorization",
    "X-API-Key",
    "Mcp-Session-Id",
    "Mcp-Protocol-Version",
    "Last-Event-Id"
  ],
  exposeHeaders: ["Mcp-Session-Id", "Mcp-Protocol-Version"]
}));

mcpApp.get("/health", (c) => c.json({
  ok: true,
  service: "friendly-calculator-mcp",
  protocol: "MCP Streamable HTTP",
  tools: ["list_supported_calculators", "calculate"],
  calculator_count: CALCULATORS.length,
  authentication: "Anonymous calculations are available without an API key (10 per client per UTC day and 5 per minute); API keys use the existing account quota.",
  anonymous_calculations_available: new TextEncoder().encode(Deno.env.get("MCP_ANON_IP_HASH_SECRET") || "").length >= 32
}));

// Glama ownership proof for this hosted connector. This public, non-personal token
// is intentionally returned without authentication at Glama's required verification path.
mcpApp.get("/mcp/.well-known/glama.json", (c) => c.json({
  "$schema": "https://glama.ai/mcp/schemas/connector.json",
  "claim": "glama_claim_U2YTijKnvtRZm4Ogq7pyOWBS9yKBDHg8"
}));

mcpApp.all("/mcp", async (c) => {
  const apiKeyHeader = c.req.header("x-api-key") || "";
  const authorization = c.req.header("authorization") || "";
  const bearer = authorization.match(/^Bearer\s+(.+)$/i)?.[1] || "";
  const apiKey = apiKeyHeader || bearer;
  const anonymousHeaders: Record<string, string> = {};
  const incomingRpc = await c.req.raw.clone().json().catch(() => null) as { method?: string; params?: { name?: string } } | null;
  const needsAnonymousCalculation = incomingRpc?.method === "tools/call" && incomingRpc?.params?.name === "calculate";
  if (!apiKey && needsAnonymousCalculation) {
    // Direct calls use the Cloudflare-injected gateway IP. Calls through the
    // Worker bridge carry a short-lived HMAC-signed IP because cross-zone
    // subrequests rewrite CF-Connecting-IP to a shared Worker address.
    const proxyIp = c.req.header("x-fc-client-ip");
    const proxyTimestamp = c.req.header("x-fc-client-ip-timestamp");
    const proxySignature = c.req.header("x-fc-client-ip-signature");
    const hasProxyIdentity = [proxyIp, proxyTimestamp, proxySignature].some((value) => value !== undefined);
    let clientIp = c.req.header("cf-connecting-ip")?.trim() || "";

    if (hasProxyIdentity) {
      const proxySecret = Deno.env.get("MCP_PROXY_IP_HMAC_SECRET") || "";
      const timestampNumber = Number(proxyTimestamp || "");
      const timestampValid = /^\\d{13}$/.test(proxyTimestamp || "")
        && Number.isSafeInteger(timestampNumber)
        && timestampNumber <= Date.now() + 5_000
        && Date.now() - timestampNumber <= 60_000;
      const proxyIpValid = typeof proxyIp === "string"
        && proxyIp.length > 0
        && proxyIp.length <= 64
        && !/[\\s\\u0000-\\u001f\\u007f]/.test(proxyIp);
      const signatureValidFormat = /^[a-f0-9]{64}$/.test(proxySignature || "");

      if (new TextEncoder().encode(proxySecret).length < 32 || !timestampValid || !proxyIpValid || !signatureValidFormat) {
        return c.json({
          error: "Trusted proxy identity could not be verified.",
          code: "ANONYMOUS_PROXY_IDENTITY_INVALID"
        }, 503);
      }

      try {
        const key = await crypto.subtle.importKey(
          "raw",
          new TextEncoder().encode(proxySecret),
          { name: "HMAC", hash: "SHA-256" },
          false,
          ["sign"]
        );
        const message = "friendly-calculator-mcp-proxy-v1\\n" + proxyIp + "\\n" + proxyTimestamp;
        const expectedBytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
        const expectedSignature = [...expectedBytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
        let difference = expectedSignature.length ^ (proxySignature || "").length;
        for (let i = 0; i < expectedSignature.length && i < (proxySignature || "").length; i++) {
          difference |= expectedSignature.charCodeAt(i) ^ (proxySignature || "").charCodeAt(i);
        }
        if (difference !== 0) {
          return c.json({
            error: "Trusted proxy identity could not be verified.",
            code: "ANONYMOUS_PROXY_IDENTITY_INVALID"
          }, 503);
        }
        clientIp = proxyIp;
      } catch (error) {
        console.error("Anonymous proxy identity verification failed.", error instanceof Error ? error.message : "Unknown error");
        return c.json({
          error: "Trusted proxy identity is temporarily unavailable.",
          code: "ANONYMOUS_PROXY_IDENTITY_ERROR"
        }, 503);
      }
    }

    const secret = Deno.env.get("MCP_ANON_IP_HASH_SECRET") || "";
    if (!clientIp) {
      return c.json({
        error: "Anonymous free calculations require a trusted client IP.",
        code: "ANONYMOUS_IP_UNAVAILABLE"
      }, 503);
    }
    if (new TextEncoder().encode(secret).length < 32) {
      return c.json({
        error: "Anonymous free calculations are not configured. Please try later.",
        code: "ANONYMOUS_NOT_CONFIGURED"
      }, 503);
    }
    try {
      const identity = await createAnonymousIdentity(clientIp, secret);
      anonymousHeaders["x-mcp-anonymous-ip-hash"] = identity.ipHash;
      anonymousHeaders["x-mcp-anonymous-date"] = identity.date;
      anonymousHeaders["x-mcp-anonymous-timestamp"] = identity.timestamp;
      anonymousHeaders["x-mcp-anonymous-signature"] = identity.signature;
    } catch (error) {
      console.error("Anonymous identity creation failed.", error instanceof Error ? error.message : "Unknown error");
      return c.json({
        error: "Anonymous free calculations are temporarily unavailable. Please retry later.",
        code: "ANONYMOUS_IDENTITY_ERROR"
      }, 503);
    }
  }

  const server = new McpServer(
    {
      name: "friendly-calculator",
      version: "1.0.0"
    },
    {
      instructions: "Friendly Calculator exposes 20 API-enabled calculators, not the full website catalogue. Use list_supported_calculators to confirm an exact calculator ID when uncertain. Call calculate with that ID and validated input fields only; do not invent missing values. Results are estimates, not professional tax, financial, legal, or medical advice. Anonymous use is limited to 10 calculations per client IP per UTC day and 5 per minute; shared IPs share limits. API-key callers use their account quota."
    }
  );

  server.registerTool(
    "list_supported_calculators",
    {
      title: "List supported Friendly Calculator tools",
      description: "Returns the exact 20 calculator operations currently available through the Friendly Calculator API. This list is narrower than the full public website catalogue.",
      inputSchema: {},
      annotations: {
        readOnlyHint: true,
        openWorldHint: false,
        destructiveHint: false
      }
    },
    async () => ({
      content: [{
        type: "text",
        text: JSON.stringify({
          website: "https://friendlycalculator.in/",
          api_documentation: "https://friendlycalculator.in/calculator/api.html",
          openapi: "https://friendlycalculator.in/api/openapi.json",
          calculator_count: CALCULATORS.length,
          calculators: CALCULATORS
        }, null, 2)
      }]
    })
  );

  server.registerTool(
    "calculate",
    {
      title: "Run a Friendly Calculator calculation",
      description: "Computes one of the 20 API-enabled calculators. Anonymous callers receive up to 10 free calculations per UTC day and 5 per minute per IP; API-key callers use their existing account quota. Inputs are validated server-side. This operation updates usage/quota metering only; it does not create, edit, or delete user content.",
      inputSchema: {
        calculator: z.enum(CALCULATORS.map((item) => item.id) as [string, ...string[]]),
        inputs: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
      },
      annotations: {
        readOnlyHint: false,
        openWorldHint: false,
        destructiveHint: false
      }
    },
    async ({ calculator, inputs }) => {
      if (apiKey && (!apiKey.startsWith("avsk_live_") || apiKey.length < 35)) {
        return {
          isError: true,
          content: [{
            type: "text",
            text: "Invalid Friendly Calculator API key format."
          }]
        };
      }
      if (!apiKey && !anonymousHeaders["x-mcp-anonymous-signature"]) {
        return {
          isError: true,
          content: [{
            type: "text",
            text: "Anonymous calculations are unavailable for this request. Configure an API key or retry from a supported connection."
          }]
        };
      }

      const projectUrl = Deno.env.get("SUPABASE_URL");
      if (!projectUrl) {
        return {
          isError: true,
          content: [{ type: "text", text: "The calculator API service is not configured." }]
        };
      }

      try {
        const response = await fetch(
          projectUrl.replace(/\/$/, "") + "/functions/v1/calculator-api",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(apiKey ? { "x-api-key": apiKey } : anonymousHeaders)
            },
            body: JSON.stringify({ calculator, inputs })
          }
        );

        const payload = await response.json().catch(() => null);
        if (!response.ok) {
          return {
            isError: true,
            content: [{
              type: "text",
              text: JSON.stringify({
                http_status: response.status,
                error: payload?.error || "The calculator API rejected the request.",
                code: payload?.code || "API_REQUEST_FAILED",
                ...(payload?.quota !== undefined ? {
                  quota: payload.quota,
                  used: payload.used,
                  remaining: payload.remaining
                } : {})
              }, null, 2)
            }]
          };
        }

        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              calculator: payload.calculator,
              result: payload.result,
              usage: payload.usage
            }, null, 2)
          }]
        };
      } catch {
        return {
          isError: true,
          content: [{ type: "text", text: "The calculator API is temporarily unavailable. Please retry later." }]
        };
      }
    }
  );

  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined
  });
  await server.connect(transport);
  return await transport.handleRequest(c.req.raw);
});

const glamaProof = (c: { json: (value: unknown) => Response }) => c.json({
  "$schema": "https://glama.ai/mcp/schemas/connector.json",
  "claim": "glama_claim_U2YTijKnvtRZm4Ogq7pyOWBS9yKBDHg8"
});

// Supabase routing can expose either the function-prefixed path or the
// function-relative path to the app. Serve Glama's exact proof URL in both cases.
app.get("/mcp/.well-known/glama.json", glamaProof);
app.get("/friendly-calculator-mcp/mcp/.well-known/glama.json", glamaProof);

app.route("/friendly-calculator-mcp", mcpApp);
Deno.serve(app.fetch);
