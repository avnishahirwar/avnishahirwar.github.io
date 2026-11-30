# Friendly Calculator — Antigravity Plugin

Connect Antigravity to the Friendly Calculator remote MCP server for supported everyday and financial calculations.

## What is included

- Remote MCP Streamable HTTP connection to the existing Friendly Calculator service.
- `list_supported_calculators` to discover the exact supported operations.
- `calculate` to run one supported calculation using user-provided inputs.
- A bundled skill with usage guidance and limitations.

## Supported operations

The current MCP server exposes exactly 20 API-enabled operations:

`gst`, `emi`, `fd`, `discount`, `profit-loss`, `income-tax`, `salary-tds`, `bmi`, `epf`, `savings-interest`, `salary`, `inflation`, `fuel-cost`, `age`, `electricity`, `sip`, `ppf`, `ctc-salary`, `hra`, and `basic`.

This is a limited API/MCP subset, not the full Friendly Calculator website catalogue. Ask the MCP server for the current list before assuming an operation is supported.

## Install on a desktop Antigravity environment

The Antigravity plugin must be installed in the Antigravity desktop app, CLI, or supported IDE environment. It does not install into the ChatGPT Android app.

1. Install the official Antigravity CLI:
   - macOS / Linux: `curl -fsSL https://antigravity.google/cli/install.sh | bash`
   - Windows PowerShell: `irm https://antigravity.google/cli/install.ps1 | iex`
2. Clone the current `main` branch (the plugin package is already merged into the repository):

   **Windows PowerShell**
   ```powershell
   git clone --depth 1 --branch main https://github.com/avnishahirwar/avnishahirwar.github.io.git
   Set-Location .\avnishahirwar.github.io
   ```

   **macOS / Linux**
   ```bash
   git clone --depth 1 --branch main https://github.com/avnishahirwar/avnishahirwar.github.io.git
   cd avnishahirwar.github.io
   ```

3. Validate and install the plugin from the repository folder:

   **Windows PowerShell**
   ```powershell
   agy plugin validate --strict .\integrations\antigravity\friendly-calculator
   agy plugin install .\integrations\antigravity\friendly-calculator
   agy plugin list
   ```

   **macOS / Linux**
   ```bash
   agy plugin validate --strict ./integrations/antigravity/friendly-calculator
   agy plugin install ./integrations/antigravity/friendly-calculator
   agy plugin list
   ```

4. In Antigravity, open **Customizations → Installed**, enable Friendly Calculator if needed, and test the suggested prompts.

The GitHub Actions validation workflow has passed strict CLI validation and installed the package in its isolated runner. That does not mean it is already installed on your own device.

Official Antigravity references:
- [Build plugins](https://antigravity.google/docs/build-plugins)
- [Manage and install plugins](https://antigravity.google/docs/plugins)
- [Install the Antigravity CLI](https://antigravity.google/docs/getting-started?tab=cli)

## Free-use limits and availability

The current MCP server code supports anonymous calculations without an API key when its server-side anonymous-access configuration is enabled. The server documents a limit of up to 10 calculations per client per UTC day and 5 per minute. Availability depends on the live server configuration and service availability; the plugin does not promise unlimited use.

The plugin does not embed API keys, create user accounts, or require a paid API key for the anonymous path. If anonymous access is unavailable, do not ask users to paste secrets into chat. Direct them to the official API documentation for supported account-based access.

## Accuracy and safety

- Ask for missing inputs; never invent rates, dates, terms, or assumptions.
- Identify results as estimates where applicable.
- Tax estimates depend on the server's stated tax-year assumptions; verify current official rules before relying on them.
- SIP and other projections are illustrative, not guaranteed returns.
- BMI output is a number only; adult BMI categories are not applicable to people under 18.
- This plugin performs calculations only. It cannot log in to banks, retrieve private financial data, initiate payments, or perform transactions.

## Links

- Website: https://friendlycalculator.in/
- API documentation: https://friendlycalculator.in/calculator/api.html
- OpenAPI: https://friendlycalculator.in/api/openapi.json
- Privacy policy: https://friendlycalculator.in/calculator/privacy.html
- Terms: https://friendlycalculator.in/calculator/terms.html
- Support: https://friendlycalculator.in/calculator/contact.html

## Publication status

This folder is a GitHub-distributed plugin package for local validation and testing. It is not yet approved or listed in the Antigravity Marketplace. Marketplace publication requires the separate Google partner submission and review process.
