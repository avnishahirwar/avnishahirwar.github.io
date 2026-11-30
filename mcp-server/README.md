# Friendly Calculator MCP Server

Friendly Calculator exposes calculator operations through a remote Model Context Protocol (MCP) server over Streamable HTTP.

- Website: https://friendlycalculator.in/
- Source repository: https://github.com/avnishahirwar/avnishahirwar.github.io
- MCP endpoint: https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp/mcp
- Health endpoint: https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp/health
- Transport: Streamable HTTP
- Tools: `list_supported_calculators`, `calculate`
- Calculator operations currently exposed by the API: 20

## Authentication and free usage

Tool discovery (`list_supported_calculators`) is public. The production health endpoint currently reports anonymous calculations as available. Anonymous callers can run up to **10 calculations per client per UTC day and 5 requests per minute**, without an API key. API-key callers use the existing account quota and rate limits. Do not expose or commit the server-side signing secret; it is configured only in Supabase Edge Function Secrets.

The live health endpoint is verified. Keep the anonymous calculation smoke test and API-key regression test in CI so changes to the Edge Function or quota service are checked continuously.

## Connect a compatible MCP client

Configure the remote URL above as a Streamable HTTP MCP server. No API key is required for the anonymous free tier. If you have a paid or higher-quota API key, store it using your MCP client's secure secret-management feature and send it as `X-API-Key`. Client configuration formats and support for remote Streamable HTTP servers vary.

Example generic configuration without an API key:

```json
{
  "mcpServers": {
    "friendly-calculator": {
      "url": "https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp/mcp"
    }
  }
}
```

## Open source

The repository's MIT License applies to original software source code, subject to the scope notice in the root LICENSE and README. It does not grant rights to trademarks, logos, third-party assets, datasets, or separately licensed editorial content.
