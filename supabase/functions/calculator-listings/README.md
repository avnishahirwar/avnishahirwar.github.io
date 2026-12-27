# Calculator listings Edge Function

This is the server-side API for Friendly Calculator's moderated community directory.

## Public and private routes

- `GET ?action=directory` returns public metadata for approved listings only.
- `GET ?action=detail&slug=...` returns the approved listing and its validated Studio configuration.
- Authenticated `POST { "action": "submit", ... }` accepts a user's own private cloud-saved Studio calculator.
- Authenticated `POST { "action": "mine" }` returns the signed-in creator's listing statuses.
- Authenticated `POST { "action": "withdraw", "id": "..." }` withdraws the owner's listing.
- Admin-only `POST { "action": "admin-list" }` returns the moderation queue.
- Admin-only `POST { "action": "admin-review", "id": "...", "status": "...", "reviewNote": "..." }` approves, rejects, requests changes or suspends a listing.

Public listing URLs use this stable route format:

`https://friendlycalculator.in/community-calculators/?slug=<unique-slug>`

## Security model

The browser never receives service-role credentials and never has direct table permissions. The migration enables and forces RLS, revokes direct access from `anon` and `authenticated`, and grants table access only to `service_role`.

The Edge Function authenticates private POST actions itself with Supabase Auth `getUser(accessToken)`. Creator submissions additionally require a verified email address and a matching owner ID on `custom_calculator_saves`. Admin actions require the trusted `app_metadata.role === "admin"` claim. Do not use editable `user_metadata` for authorization.

Only rows with `status = 'approved'` are returned from public GET routes. Calculator formulas are parsed against a restricted grammar; submitted JavaScript, custom executable code and arbitrary remote calculator URLs are not accepted. Submission volume is limited to five new submissions per owner in 24 hours.

## Release order — not deployed by this branch

After the code review and approval of the pull request:

1. Apply the additive migration to project `gtuycqunlihegsbvvsol`:
   `supabase db push --project-ref gtuycqunlihegsbvvsol`
2. Deploy only this function with gateway JWT verification disabled, because the public directory GET route does not send a user JWT:
   `supabase functions deploy calculator-listings --project-ref gtuycqunlihegsbvvsol --no-verify-jwt`
3. Keep the public listing handler's API-key check and the explicit JWT verification for all private POST operations. `--no-verify-jwt` disables only the gateway check; it does not replace the `auth.getUser` check in this handler.
4. Test an unauthenticated public directory request, an unauthenticated POST (must return 401), a non-admin review attempt (must return 403), a pending listing detail (must return 404), an approved listing detail (must return 200), owner withdrawal and admin approval.
5. Publish the website by merging the reviewed PR to `main`; GitHub Pages deployment is separate from the Supabase migration/function deployment.

The function uses the project's existing `SUPABASE_SECRET_KEYS` convention used by `calculator-api`, and the public publishable key already used by the browser client. It does not require a new payment provider, paid service or secret in source control.

**This branch does not apply the migration, deploy the Edge Function, change production permissions, or publish the website.** The sequence above is a release checklist, not an action already completed.
