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

Tool discovery is public. The production deployment now supports anonymous calculations without an API key, subject to a per-client quota of 10 calculations per UTC day and 5 requests per minute. Clients that have a Friendly Calculator API key may also send it in the `X-API-Key` header or as a Bearer token. Never place a real key in a shared configuration file, source control, prompt, or issue.

The quota enforcement function has passed production SQL smoke tests for both limits. The Edge Functions are deployed and active. A complete external MCP-client test of anonymous `tools/call calculate`, invalid-signature rejection, and API-key regression is still pending; integrations should therefore be treated as available for evaluation, not as fully end-to-end certified.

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
