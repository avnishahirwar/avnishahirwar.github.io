# Friendly Calculator

Friendly Calculator is a static, browser-first collection of online calculators and explanatory pages. The public site is served from this repository with GitHub Pages and the custom domain configured in `CNAME`.

## Use the source code

The original application source code in this repository is available under the MIT License in [`LICENSE`](LICENSE). You may use, copy, modify, merge, publish, distribute, sublicense, and sell copies of that software, subject to the license notice and terms.

**The software license does not cover the website's editorial articles, educational explanations, or other written content.** Original educational content expressly covered by the site's [Content Licence](https://friendlycalculator.in/calculator/content-license.html) is licensed separately under CC BY 4.0. Logos, trademarks, brand illustrations, third-party assets, datasets, fonts, and other externally licensed works are not granted under the MIT License; check their individual notices and terms before reuse.

## Remote MCP server

Friendly Calculator also exposes its calculator catalogue through a public Model Context Protocol (MCP) endpoint using Streamable HTTP.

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

## Project structure

- `index.html`, `calculators/`, `calculator/`, `blog/`, and language/country folders contain static pages.
- `assets/` contains application scripts, styles, images, and other resources.
- `scripts/` contains catalogue, locale, sitemap, and SEO maintenance tools.
- `tests/` contains Node.js regression and content checks.
- `.github/workflows/` contains automated checks and sitemap maintenance workflows.

The site is primarily static HTML, CSS, and JavaScript; there is no root-level package manager build step. GitHub Pages publishes the repository files.

## Checks

Use a current Node.js release to run the regression tests:

```sh
node --test tests/*.test.cjs
```

Some test suites depend on live catalogue totals and country-specific calculation fixtures; read failure details and verify those against the current pages rather than assuming every historical assertion matches the present catalogue.

## Contributions

Before proposing changes, review the relevant calculator's assumptions, formula, source notes, language edition, and test coverage. Do not commit API credentials, private keys, personal data, or unapproved third-party materials. The MIT License for source code does not change the separate licenses for written content, brand assets, or third-party works.

## Firebase Hosting preview-channel cleanup

The cleanup policy is deliberately conservative:

- Preview channels created by pull requests use a 7-day Firebase expiry.
- The scheduled GitHub Actions job runs daily at 01:00 IST and defaults to **dry-run**. It records channel decisions and logs as a workflow artifact; scheduled runs never delete channels.
- A channel is eligible for manual deletion only when its ID is `pr-<number>`, the linked GitHub PR is confirmed `closed`, the channel is at least 7 days old, and Firebase's `expireTime` has passed. Open PRs, unknown PRs, non-PR channels, and the `live` channel are always preserved.
- A manual deletion dispatch requires both `apply_deletions=true` and `confirm_deletion=true`. Deletion uses `firebase hosting:channel:delete ... --force` after rechecking the eligibility gates.
- The live-channel retained-release target is **3**. This is a separate Firebase Hosting channel setting and is not changed by the cleanup workflow. Reducing it can remove older rollback versions beyond the latest three.
- The workflow never deletes the live channel or live release and never changes the production domain, DNS, billing, Firebase project configuration, or application code.

### Required GitHub secret and permissions

Add or retain the repository Actions secret `FIREBASE_SERVICE_ACCOUNT_FRIENDLYCALCULATORIN` containing the Firebase service-account JSON. The service account must have Firebase Hosting channel-delete permission. The workflow mints a short-lived Hosting-scoped OAuth token at runtime, writes the credential JSON only to the ephemeral runner's temporary directory for Firebase CLI ADC, masks the token, and removes the temporary file at the end. The workflow's `GITHUB_TOKEN` is read-only for pull-request state checks.

If the service account lacks the required IAM permission, the run fails closed and no deletion is performed. Do not paste credentials into workflow inputs, repository files, issues, or logs.

### Run and review

1. Merge this cleanup workflow through the normal review process before expecting the schedule or `workflow_dispatch` to be available on the default branch. This PR is not merged by the automation author.
2. Review the daily `firebase-hosting-preview-cleanup` workflow artifact (`decisions.csv`, `summary.json`, and `cleanup.log`).
3. For a deliberate cleanup, open **Actions → Firebase Hosting preview cleanup → Run workflow** and enable both deletion confirmation inputs. Review the dry-run inventory first; do not enable deletion if any PR state or expiry is unknown.
4. Set live retained releases separately in **Firebase Console → Hosting → Release History → Release storage settings → Retained releases = 3**. Confirm that the currently served live release remains untouched.

Manual/local dry-run example:

```sh
FIREBASE_PROJECT_ID=friendlycalculatorin \
FIREBASE_SITE_ID=friendlycalculatorin \
APPLY=false \
bash scripts/firebase-cleanup.sh
```

The script also requires a short-lived `FIREBASE_ACCESS_TOKEN`, `GITHUB_REPOSITORY`, and `GH_TOKEN`; the workflow supplies these securely. Never put tokens or service-account JSON in the command line or source tree.
