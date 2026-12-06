# Friendly Calculator

Friendly Calculator is a static, browser-first collection of online calculators and explanatory pages. The application is built with semantic HTML, CSS and vanilla JavaScript; calculator pages and editorial content are served as static files.

## Production hosting and domain

- **Production host:** Firebase Hosting
- **Firebase project / site ID:** `friendlycalculatorin`
- **Production domain:** https://friendlycalculator.in/
- **Hosting configuration:** `firebase.json`
- **Project selection:** `.firebaserc`
- **Production deployment workflow:** `.github/workflows/firebase-hosting-merge.yml`
- **Pull-request preview workflow:** `.github/workflows/firebase-hosting-preview.yml`

The production workflow deploys the Firebase Hosting `live` channel after changes reach `main`. Pull requests create an isolated preview channel named `pr-<number>`, configured to expire after seven days. Preview deployments are not production releases.

The root `CNAME` file is retained as a domain marker from the repository's earlier static-hosting setup. Firebase Hosting's custom-domain association and DNS verification are managed in Firebase/your DNS provider; changing this file alone does not change DNS or attach a domain.

**Contribution rule:** create a feature branch, run the relevant checks, and open a pull request. Do not push directly to `main`. Merge only after reviewing the diff, required checks and deployment impact.

## Local development

No root-level package manager build step is required. The published site is made from the HTML, CSS, JavaScript and static assets in this repository.

Serve the repository locally with Python:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000/. This provides a basic static preview; it does not reproduce Firebase Hosting redirects or headers.

For a Firebase Hosting emulator preview, install/use the Firebase CLI without adding a project dependency:

```sh
npx firebase-tools emulators:start --only hosting --project friendlycalculatorin
```

## Repository structure

- `index.html`, `calculators/`, `calculator/`, `blog/`, `news/`, and language/country folders contain public pages.
- `assets/` contains shared JavaScript, CSS, images, search indexes and browser-side calculator logic.
- `scripts/` contains catalogue, locale, sitemap, content-quality and SEO maintenance tools.
- `config/` contains curated directory assignments and other site configuration.
- `tests/` contains Node.js regression, formula, accessibility and content checks.
- `.github/workflows/` contains pull-request checks, preview deployment, production deployment and scheduled maintenance.
- `mcp-server/` documents the remote calculator MCP service.

## Environment variables and secrets

The static website has no required client-side `.env` file and no secrets should be embedded in HTML, JavaScript, JSON, or committed files.

GitHub Actions uses the following repository secret for Firebase deployment:

- `FIREBASE_SERVICE_ACCOUNT_FRIENDLYCALCULATORIN` — Firebase service-account JSON used by the Firebase Hosting deploy action. Store the value only in GitHub Actions Secrets; never paste it into source files, issues, pull requests or Notion.

GitHub Actions provides `GITHUB_TOKEN` to workflows that need repository access. Supabase Edge Function signing secrets belong in Supabase Function Secrets, not this repository. Never commit API keys, passwords, service-account JSON, private keys, tokens or customer data.

## Catalogue and SEO maintenance

Run these commands from the repository root, on a feature branch. Some scripts update generated files, so review the resulting diff before committing.

```sh
node scripts/merge-search-index.cjs
node scripts/adsense-quality-pass.cjs --threshold=300
node scripts/generate-sitemaps.cjs
node scripts/generate-human-sitemap.cjs
node scripts/build-site-directory.cjs
node scripts/generate-physics-calculator-directory.cjs
node scripts/sync-calculator-counts.cjs
```

Useful non-mutating checks after generated files are current:

```sh
node scripts/generate-sitemaps.cjs --check
node scripts/generate-locale-sitemaps.cjs --check
node scripts/build-site-directory.cjs --check
node scripts/sync-calculator-counts.cjs --check
node --check assets/site-shell.js
```

Run the full regression suite with a current Node.js release (CI currently uses Node.js 20 or 22 depending on workflow):

```sh
node --test tests/*.test.cjs
```

For a focused change, run the relevant tests first, for example:

```sh
node --test tests/calculator-counts.test.cjs tests/calculator-formulas.test.cjs tests/site-integrity.test.cjs
```

Review every generated-file change. Do not treat a successful local script as proof that a URL is indexed by Google or that a production deployment completed.

## Deployment and maintenance

1. Create a feature branch from the latest `main`.
2. Make a narrow change and update/add focused regression tests.
3. Run the relevant scripts and tests; inspect the complete diff.
4. Open a pull request. CI checks the directory, formulas, links, metadata, localization, sitemaps and other site-health rules.
5. Review the Firebase preview result. A preview URL is temporary and is not the production website.
6. Merge the approved pull request to `main`; the Firebase Hosting workflow then attempts the live deployment.
7. Verify the exact production URL and changed page after deployment. A merged commit or successful preview is not proof of production release.

### Firebase Hosting quota troubleshooting

Firebase Hosting provides up to 10 GB of storage at no cost. If a Spark-plan project reaches that limit, new deployments are blocked until older releases are deleted or the project is upgraded to Blaze. Do not upgrade billing as an automatic workaround.

Each channel (including `live`) can have a release-retention limit. When the limit is reduced, content for releases over the limit is scheduled for deletion, oldest first. The currently served live release cannot be deleted; only previous releases can be removed. The Firebase console path is Hosting & Serverless > Hosting > Release History > Release storage settings.

Preview channels expire after seven days by default. Deleting a preview channel deactivates its preview URL and schedules the channel's releases and associated versions for deletion within 24 hours. Review active PRs before deleting channels. Only remove obsolete releases or preview channels after explicit approval; do not change billing or DNS as a workaround.

## Remote MCP server

Friendly Calculator exposes its calculator catalogue through a public Model Context Protocol (MCP) endpoint using Streamable HTTP.

- **MCP endpoint:** `https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp/mcp`
- **Health endpoint:** `https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp/health`
- **Tools:** `list_supported_calculators` (discover available calculator operations) and `calculate` (run a supported calculation).
- **Detailed setup and current availability:** [MCP server documentation](mcp-server/README.md).

### Generic remote MCP client configuration

For clients that support remote Streamable HTTP MCP servers, add this configuration:

```json
{
  "mcpServers": {
    "friendly-calculator": {
      "url": "https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/friendly-calculator-mcp/mcp"
    }
  }
}
```

The production health endpoint currently reports anonymous calculations as available: up to 10 calculations per client per UTC day and 5 requests per minute, without an API key. API-key callers use the existing account quota and rate limits. Client configuration and remote MCP support vary by product; see the MCP server documentation for current connection and security details.

## Source code and content licences

The original application source code in this repository is available under the MIT License in [`LICENSE`](LICENSE). The software licence does not cover the website's editorial articles, educational explanations, or other written content. Original educational content expressly covered by the site's [Content Licence](https://friendlycalculator.in/calculator/content-license.html) is licensed separately under CC BY 4.0.

Logos, trademarks, brand illustrations, third-party assets, datasets, fonts, and other externally licensed works are not granted under the MIT License; check their individual notices and terms before reuse.

## Contributions

Before proposing changes, review the relevant calculator's assumptions, formula, source notes, language edition and test coverage. Preserve existing navigation, header/footer, page content and user-owned SEO planning documents unless a change is explicitly approved. Do not commit secrets, private data or unapproved third-party materials.
