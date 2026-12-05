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


## Free-tier options reviewed

| Provider | Free capability | Important limitation / fit |
| --- | --- | --- |
| Cloudflare Pages | Global static CDN, custom domains and SSL; 500 builds/month | Free site limit is 20,000 files and 25 MiB per asset. The workflow checks the file count and skips Cloudflare safely if the complete site is over the limit. |
| Render Static Sites | Free static-site hosting, global CDN, custom domains and managed TLS | Good mirror candidate. Existing preview service is separate from the production domain. |
| Netlify Free | $0 plan, global CDN and deploy previews | 300 credits/month with a hard limit; site functions pause when credits are exhausted. Keep auto-recharge disabled. |
| GitLab Pages | Free static hosting, custom domains and TLS | GitLab documentation lists a 200,000 file-entry limit. Requires a GitLab mirror and CI pipeline. |
| Surge Free | Free publishing, custom domains and basic SSL | Useful for a simple static mirror; advanced redirects, rewrites and access controls require Pro. |
| Firebase Hosting Spark | 10 GB Hosting storage and up to 360 MB/day transfer at no cost | Existing Firebase project remains unchanged; daily transfer quota can pause service until quota resets. |
| AWS Amplify Hosting | 1,000 build minutes, 5 GB CDN storage and 15 GB transfer in the AWS Free Tier | The introductory hosting allowance is free for 12 months, not a permanent $0 guarantee. |
| Vercel Hobby | Free deployment and CDN | Hobby is intended for personal, non-commercial projects; do not rely on it as the long-term host for a monetized business site. |
| GitHub Pages | Free static hosting and custom domains | GitHub explicitly says Pages is not for online businesses, commercial transactions or commercial SaaS; not suitable for Friendly Calculator. |

## Deployment policy

- Keep the GitHub repository as the only source of truth.
- Keep friendlycalculator.in on its current verified production host until a replacement host is deployed, tested and explicitly approved for DNS cutover.
- Cloudflare Pages is deployed only when the complete artifact is within its 20,000-file Free limit. The workflow never truncates or silently omits calculator or language pages to force a deploy.
- Render is a practical full-site mirror candidate. Do not repoint the existing preview service or change the primary domain as part of this workflow.
- Netlify and Firebase remain optional mirrors subject to their published hard quotas. No auto-recharge, paid add-ons or billing upgrades are enabled.
- GitLab Pages and Surge are documented candidates only; they are not configured by this workflow.
