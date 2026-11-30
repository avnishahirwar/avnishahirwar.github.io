# Friendly Calculator MCP directory distribution

## Current verified listing

- Official MCP Registry name: `io.github.avnishahirwar/friendly-calculator`
- Version: `1.0.1`
- Remote transport: Streamable HTTP
- Endpoint: `https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp/mcp`
- Website: `https://friendlycalculator.in/`

## Smithery

Smithery's published shutdown notice says its connection-management services, accounts, API, CLI and SDK shut down on October 31, 2026. Smithery remains a public, curated, non-proxied directory, but the notice does not provide an open submission route. Do not use old Smithery CLI instructions, API keys, `server.smithery.ai` or `run.tools` URLs. Re-check the official Smithery announcement before any future submission attempt: https://www.smithery.ai/future

## Cursor

This repository now includes a Cursor plugin package at `plugins/friendly-calculator` and a root multi-plugin marketplace manifest at `.cursor-plugin/marketplace.json`.

Cursor Marketplace submissions are manually reviewed. The package must be tested locally and then submitted through Cursor's publisher process. A GitHub commit or pull request does not mean the plugin is approved or listed.

Official guidance:
- https://cursor.com/docs/plugins
- https://cursor.com/marketplace/publish

## Important scope

The MCP server currently advertises `list_supported_calculators` and `calculate`, with 20 API-enabled calculator operations. Do not describe this as exposing every calculator on the website.

No production website routes, existing site assets, Supabase functions, credentials, or secrets are changed by this directory package.
