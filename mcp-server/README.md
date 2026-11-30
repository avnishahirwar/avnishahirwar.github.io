# Friendly Calculator MCP Server

Friendly Calculator provides a remote Model Context Protocol (MCP) server over Streamable HTTP.

- Website: https://friendlycalculator.in/
- Source repository: https://github.com/avnishahirwar/avnishahirwar.github.io
- MCP endpoint: https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp/mcp
- Health endpoint: https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp/health
- Transport: Streamable HTTP
- Tools: `list_supported_calculators`, `calculate`
- Current API-enabled calculator operations: 20

## Authentication and free usage

Tool discovery is public. At the current production deployment, `calculate` requires a Friendly Calculator API key in the `X-API-Key` HTTP header or an `Authorization: Bearer` header. Never place a real key in a shared configuration file, source control, prompt, or issue.

The source repository contains the anonymous daily-quota implementation, but that implementation is not yet activated in the production Supabase Edge Function. Anonymous free calculations must not be advertised as live until the required server-side secret is configured by a Supabase Owner/Administrator, the updated function is deployed, and production quota/security tests pass.

## Connect a compatible MCP client

Configure the remote URL above as a Streamable HTTP MCP server. If your client supports custom HTTP headers, provide your own API key through its secure secret store. Do not paste the key into a public prompt or commit it to source control.

Example generic configuration (replace the placeholder using the client's secure secret-management feature):

```json
{
  "mcpServers": {
    "friendly-calculator": {
      "url": "https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp/mcp",
      "headers": {
        "X-API-Key": "${FRIENDLY_CALCULATOR_API_KEY}"
      }
    }
  }
}
```

Client configuration formats and support for remote Streamable HTTP servers vary. A registry listing does not imply native integration with every AI application.

## Open source

The repository's MIT License applies to original software source code, subject to the scope notice in the root LICENSE and README. It does not grant rights to trademarks, logos, third-party assets, datasets, or separately licensed editorial content.
