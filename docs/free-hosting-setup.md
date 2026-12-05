# Free hosting mirror setup

This repository remains the source of truth. The workflow `.github/workflows/free-static-hosting.yml` prepares a static-only deployment artifact and publishes it to Cloudflare Pages and Netlify when the required GitHub Actions secrets are present.

## Cloudflare Pages

1. Create a Cloudflare Pages project named `friendlycalculator`.
2. In Cloudflare, create an API token with the minimum permissions needed to deploy Pages projects, and copy the account ID.
3. In GitHub repository Settings → Secrets and variables → Actions, add:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
4. Do not add a payment method, enable paid add-ons, or change DNS as part of this setup.

The workflow publishes the site to the Cloudflare Pages project URL. The custom domain is intentionally not configured by this workflow.

## Netlify

1. Create a Netlify site for the repository (do not change the custom domain).
2. Obtain a Netlify personal access token and the site's API ID.
3. In GitHub repository Settings → Secrets and variables → Actions, add:
   - `NETLIFY_AUTH_TOKEN`
   - `NETLIFY_SITE_ID`
4. Keep automatic credit top-ups / auto-recharge disabled. Stop deployment if the free-plan limit is reached; do not upgrade or enable billing.

The workflow publishes to the Netlify site URL. The custom domain is intentionally not configured by this workflow.

## Important limits and safety

- Firebase Hosting remains on its existing workflow and free-tier quota.
- The custom domain `friendlycalculator.in` and DNS records are not changed here. A production custom domain should have one primary host; the other hosts remain independent mirrors until a separately approved failover plan is configured.
- GitHub Pages and Vercel Hobby are not used for the commercial production site because their free-plan terms restrict this use.
- The workflow excludes repository configuration, CI, tests, scripts, backend/service folders, hidden files, Markdown documentation, and other files already excluded by the existing Firebase Hosting configuration.
- The workflow does not delete releases, modify production content, or enable paid billing.
