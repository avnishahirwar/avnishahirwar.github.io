# Friendly Calculator — Cursor Plugin

Connect Cursor to the public Friendly Calculator MCP server.

## What it provides

- `list_supported_calculators` — discover supported calculator operations.
- `calculate` — run supported finance, tax, salary and everyday calculations.

The MCP service currently advertises 20 API-enabled calculator operations. This is not the same as the full calculator catalogue on the website.

## Remote MCP endpoint

`https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp/mcp`

Transport: Streamable HTTP.

## Install

This plugin packages the remote MCP configuration for Cursor. After it is installed, enable Friendly Calculator in Cursor's Customize → MCP settings. If using a manual setup, add the following to your Cursor `mcp.json`:

```json
{
  "mcpServers": {
    "friendly-calculator": {
      "url": "https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp/mcp"
    }
  }
}
```

## Test

Ask Cursor to list the supported calculators, then request a simple supported calculation (for example, GST on ₹12,000 at 18%). Review the tool name and arguments before approving execution.

## Links

- Website: https://friendlycalculator.in/
- Official MCP Registry: https://registry.modelcontextprotocol.io/?q=io.github.avnishahirwar%2Ffriendly-calculator
- Source repository: https://github.com/avnishahirwar/avnishahirwar.github.io

## Privacy and limits

Anonymous requests are subject to the server's published rate limits. Do not send passwords, API secrets or sensitive personal data through prompts. Calculations are estimates; verify important financial or tax decisions with qualified sources.

## Publication status

This repository addition prepares the plugin package. It does not mean Cursor Marketplace has approved or published it. Cursor manually reviews Marketplace plugins; submission and approval remain separate steps.
