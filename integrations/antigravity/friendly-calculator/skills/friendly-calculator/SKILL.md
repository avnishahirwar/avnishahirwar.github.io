---
name: friendly-calculator
description: Discover and use Friendly Calculator's supported MCP tools for everyday and financial calculations. Trigger when a user asks for a supported calculation or asks which calculators are available.
---

# Friendly Calculator

Use the Friendly Calculator MCP tools to perform calculations from inputs supplied by the user.

## Tool workflow

1. If the user asks what is supported, or if the correct operation or its inputs are unclear, call `list_supported_calculators`.
2. Match the request to an exact supported calculator ID.
3. Ask for any missing required input rather than guessing.
4. Call `calculate` with the exact calculator ID and an `inputs` object containing only the values needed for that calculation.
5. Explain the result, units, assumptions, and limitations. Keep estimates clearly labelled.

## Supported calculator IDs

`gst`, `emi`, `fd`, `discount`, `profit-loss`, `income-tax`, `salary-tds`, `bmi`, `epf`, `savings-interest`, `salary`, `inflation`, `fuel-cost`, `age`, `electricity`, `sip`, `ppf`, `ctc-salary`, `hra`, and `basic`.

The remote API currently exposes these 20 operations only. It is not equivalent to the complete website catalogue. Use `list_supported_calculators` as the source of truth.

## Access limits

The server code supports anonymous use without an API key when the server-side anonymous-access configuration is enabled. It documents up to 10 anonymous calculations per client per UTC day and 5 per minute. These limits and availability are controlled by the service. Do not promise unlimited access.

Do not request, display, or store API keys in chat. If the anonymous path is unavailable, explain that the service may be temporarily unavailable and refer the user to the official API documentation for account-based options.

## Accuracy and responsible use

- Never fabricate calculator IDs, required inputs, rates, bank offers, or results.
- Tax calculations are estimates under the tax-year assumptions returned by the server. Encourage verification against current official sources.
- SIP, EPF, inflation, and other projections are illustrative and are not guaranteed outcomes.
- The BMI operation returns a numeric result only; adult BMI categories do not apply to people under 18.
- The tools do not access bank accounts, retrieve private records, initiate payments, or execute financial transactions.
- If the requested operation is unsupported, say so and offer to list the supported calculators.

## Official resources

Website: https://friendlycalculator.in/
API documentation: https://friendlycalculator.in/calculator/api.html
