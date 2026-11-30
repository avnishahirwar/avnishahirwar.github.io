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

Tool discovery (`list_supported_calculators`) is public. The anonymous calculation quota is designed for 10 calculations per client per UTC day and 5 requests per minute, but **anonymous `calculate` calls are currently not production-ready**: the production health endpoint reports that the required server-side signing secret is not configured or is shorter than 32 bytes. The owner must configure `MCP_ANON_IP_HASH_SECRET` in Supabase Edge Function Secrets before no-key calculations can be enabled and verified. Never share or commit this secret.

API-key authentication is implemented in the server, but its external regression test has not yet passed; do not treat it as independently certified. The production SQL quota checks passed, and the MCP Edge Function is deployed and active, but this does not by itself prove that live calculation calls work.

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
