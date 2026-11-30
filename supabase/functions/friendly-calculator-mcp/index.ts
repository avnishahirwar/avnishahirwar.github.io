import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { z } from "zod";

async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(signature)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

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
  authentication: "A Friendly Calculator API key is required for calculate; tool discovery is public."
}));

mcpApp.all("/mcp", async (c) => {
  const apiKeyHeader = c.req.header("x-api-key") || "";
  const authorization = c.req.header("authorization") || "";
  const bearer = authorization.match(/^Bearer\s+(.+)$/i)?.[1] || "";
  const apiKey = apiKeyHeader || bearer;
  const anonymousHeaders: Record<string, string> = {};
  if (!apiKey) {
    // Supabase API Gateway sets cf-connecting-ip. Do not trust client X-Forwarded-For.
    const clientIp = c.req.header("cf-connecting-ip")?.trim() || "";
    const secret = Deno.env.get("MCP_ANON_IP_HASH_SECRET") || "";
    if (!clientIp || !secret) {
      return c.json({ error: "Anonymous free calculations are temporarily unavailable. Please retry later." }, 503);
    }
    const ipHash = await hmacHex(secret, "ip:" + clientIp);
    const utcDate = new Date().toISOString().slice(0, 10);
    const timestamp = String(Date.now());
    const signature = await hmacHex(secret, "api-anon:" + ipHash + ":" + utcDate + ":" + timestamp);
    anonymousHeaders["x-mcp-anonymous-ip-hash"] = ipHash;
    anonymousHeaders["x-mcp-anonymous-date"] = utcDate;
    anonymousHeaders["x-mcp-anonymous-timestamp"] = timestamp;
    anonymousHeaders["x-mcp-anonymous-signature"] = signature;
  }

  const server = new McpServer({
    name: "friendly-calculator",
    version: "1.0.0"
  });

  server.registerTool(
    "list_supported_calculators",
    {
      title: "List supported Friendly Calculator tools",
      description: "Returns the exact 20 calculator operations currently available through the Friendly Calculator API. This list is narrower than the full public website catalogue.",
      inputSchema: {}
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
      description: "Runs one of the 20 API-enabled calculators. Anonymous callers receive up to 10 free calculations per UTC day and 5 per minute per IP; API-key callers use their existing account quota. Inputs are validated server-side.",
      inputSchema: {
        calculator: z.enum(CALCULATORS.map((item) => item.id) as [string, ...string[]]),
        inputs: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
      }
    },
    async ({ calculator, inputs }) => {
      if (!apiKey.startsWith("avsk_live_") || apiKey.length < 35) {
        return {
          isError: true,
          content: [{
            type: "text",
            text: "Authentication required. Configure your own Friendly Calculator API key using the x-api-key HTTP header or Authorization: Bearer header. Create or manage keys in the Friendly Calculator API dashboard. Never paste your key into a public prompt or commit it to a repository."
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

app.route("/friendly-calculator-mcp", mcpApp);
Deno.serve(app.fetch);
