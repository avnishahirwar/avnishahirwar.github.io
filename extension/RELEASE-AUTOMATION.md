# Browser extension release automation

## Release sequence

A tag named `extension-v<manifest-version>` builds and validates Chrome, Edge, and Firefox packages, then creates a GitHub Release containing the ZIP files. It does **not** submit to either store automatically.

To submit a release, open **Actions → Publish browser extension release → Run workflow**, select the matching `extension-vX.Y.Z` tag, and enable only the store checkboxes you intend to submit to. The store jobs use the `extension-store-release` GitHub Environment. Configure required reviewers for that environment in **Settings → Environments** so an authorized person approves each submission before it runs. The first release created by the tag is the downloadable GitHub release; store submission is a separate explicit run.

An upload/submission is not store approval or public availability. Google and Mozilla conduct their own review. The Chrome job polls upload processing and confirms the submitted revision status. Firefox uses Mozilla's `web-ext sign` listed-channel submission API; review/signing may continue after the action run. Check the AMO Developer Hub for the final review state.

## One-time store setup

**Chrome Web Store:** An eligible developer account must complete account setup, 2-step verification, and first upload/listing/privacy/data-use declarations in the Developer Dashboard. The Chrome API cannot create the initial CWS item. After the first item exists, obtain the publisher ID and 32-character item ID. Create OAuth credentials with the Chrome Web Store write scope and refresh token for the owning account.

**Firefox Add-ons:** Create an AMO developer account and complete any account or listing declarations. The workflow can use `web-ext` v10 listed-channel submission, including a first submission; `extension/amo-metadata.json` supplies the minimum listing summary, category, and MIT license. Review and complete the full public listing in AMO. Mozilla may require source code or other disclosures depending on the extension/submission.

## GitHub Actions configuration

Add these in repository **Settings → Secrets and variables → Actions**. Keep credential values in GitHub Secrets; never commit them or paste them into the repository.

Actions variables:

- `CWS_PUBLISHER_ID`
- `CWS_ITEM_ID`

Actions secrets:

- `CWS_OAUTH_CLIENT_ID`
- `CWS_OAUTH_CLIENT_SECRET`
- `CWS_OAUTH_REFRESH_TOKEN`
- `AMO_API_KEY` (Mozilla JWT issuer)
- `AMO_API_SECRET` (Mozilla JWT secret)

Protect the `extension-store-release` environment with required reviewers. The workflow intentionally does not add the GitHub edge add-on or publish any store without a deliberate manual dispatch. The repository's GitHub API access available to this task did not permit inspecting or adding Actions secrets, so store credentials have not been configured here.

## Versioning

Keep `version` identical in `extension/manifest.json` and `extension/manifest.firefox.json`. The release tag must exactly match `extension-v<version>`; for example, version `1.2.0` uses tag `extension-v1.2.0`. Package filenames are derived from the manifests. Every store update must use a strictly greater version than the one currently uploaded to that store.
