# Directory MVP — implementation contract

**Status:** implementation foundation in a draft pull request. The static Directory UI, isolated Edge Function source, additive SQL migration, Supabase function configuration and initial CI contract tests are committed on the feature branch. Nothing has been applied to the production database, deployed, merged or made publicly live.

**Related issue:** https://github.com/avnishahirwar/avnishahirwar.github.io/issues/1362  
**Product order:** Directory first; Marketplace later.  
**First release slice:** Businesses and Services only.

## 1. Existing-system boundaries

- Keep the curated Global Free Technology Directory at `/technologies/` intact. Link it from the broader discovery directory; do not merge its catalogue into user-submitted records.
- The public site is static HTML/CSS/JS on GitHub Pages. Browser code must never receive a Supabase secret/service-role key.
- The existing `submit-enquiry` workflow is a contact-enquiry endpoint, not a listings backend. Do not repurpose it or write listings into `contact_submissions`.
- The existing `business-checkout` function and payment-related schema are outside this release. No checkout, paid placement, escrow, user-to-user transactions, or Marketplace flows.
- The hosted Supabase migration history is only partially represented in this repository. The existing `supabase/README.md` explicitly warns against using `supabase db push` or resetting the project from this partial migration folder. Any migration must be generated and reviewed against the connected project history before it is considered deployable.
- Existing security posture includes strict browser-role grants. New tables must not inherit broad public privileges.

## 2. Current branch implementation\n\nThe following files are now present on `feature/directory-mvp-foundation`:\n\n- `directory/index.html` — responsive public browse/search UI, secure email-link sign-in, Businesses/Services submission form, consent-gated public contact fields, accessible status states and a link to the separate curated technology directory. Listing cards are rendered with DOM text nodes, not submitted HTML.\n- `supabase/functions/directory-api/index.ts` — isolated API for approved/unexpired public reads, verified-email submissions, reports, owner claim/edit/removal requests and server-checked admin review. It uses the server-side secret key only inside the Edge Function.\n- `supabase/migrations/20261210090000_directory_mvp.sql` — additive listing, request, report, event and rate-limit schema; RLS enabled; browser roles revoked; service-role-only table access; rate-limit RPC execution restricted to service role.
- `supabase/migrations/20261210120000_directory_atomic_moderation.sql` and `supabase/migrations/20261210150000_directory_atomic_intake.sql` — service-role-only transactional RPCs that commit moderation/intake state changes together with audit events; all remain review-only until reconciled with the hosted migration history.\n- `supabase/config.toml` — sets `verify_jwt = false` only for the public-read Directory function; the function independently checks the publishable key and verifies user tokens for protected actions.\n- `tests/directory-mvp.test.cjs` — initial source-contract regression checks, wired into the existing PR CI workflow.\n- `calculator/site-directory.html` — adds a discovery link without changing the calculator catalogue.\n\nThe API and UI are not live until the PR is reviewed, the migration is safely applied, the function is deployed, and auth redirect/CORS settings are verified. The Supabase email-link flow depends on the project's configured email provider and allowed redirect URLs; verify those settings before launch. The privacy-policy Directory disclosure is included in this PR as a draft and requires owner/legal review before production publication.\n\n## 3. User experience

### Public directory

Route: `/directory/`

- Search by title, description and location.
- Filter by category (Businesses / Services), country and city.
- Sort by recently published; pagination is mandatory.
- Display only approved, non-expired listings.
- Show clear empty, loading, error and no-results states.
- Treat all listing text as untrusted plain text. Never inject submitted HTML.
- Show the listing's last-updated/published date and a report link.
- Link to the existing `/technologies/` directory as a separate curated collection.

### Submission

Route: `/directory/submit/`

- Require a signed-in account with a confirmed email before accepting a submission. Do not rely on client-side confirmation flags.
- First release accepts only Businesses and Services.
- Collect only necessary public fields: category, name, short description, website, country, city/region, and optional public phone/email only when the submitter explicitly opts in to publication.
- Include a honeypot and clear consent/privacy copy.
- Show a receipt/reference ID and explain that submission is pending human review.
- Never claim that submission guarantees publication, ranking, customers or financial outcomes.

### Owner and moderation workflows

- A listing is not editable merely because someone knows its URL or ID.
- Claiming requires an authenticated user with a confirmed email and a server-side claim check.
- Owners submit proposed edits/removal requests; they do not directly change public fields or status.
- Moderators can approve, reject or suspend. Every moderation action records actor, time and reason.
- Reports are private to moderators; reporter details are not public.
- Do not add an admin browser dashboard until the exact admin authorization path is verified.

## 4. Data model (implemented as a review-only migration file)

Use separate tables so pending submissions, public records, owner requests and reports have distinct access rules.

### `directory_listings`

- `id uuid primary key`
- `slug text not null unique` — generated server-side from a normalized title plus a random suffix; never trust a submitted slug.
- `category text not null check (category in ('business','service'))`
- `title text not null` — bounded length, plain text.
- `description text not null` — bounded length, plain text.
- `website_url text` — validated server-side; HTTPS only for publication.
- `public_phone text`, `public_email text` — nullable and only populated after explicit opt-in.
- `country_code char(2)`, `region text`, `city text` — bounded, normalized fields.
- `status text not null check (status in ('pending_review','approved','rejected','suspended'))`
- `submitted_by_user_id uuid references auth.users(id)`
- `owner_user_id uuid references auth.users(id)` — nullable until a verified claim is approved.
- `published_at timestamptz`, `expires_at timestamptz`
- `created_at timestamptz not null default now()`, `updated_at timestamptz not null default now()`

Constraints/indexes: category/status/published_at; country_code/city; owner_user_id; unique slug; bounded title/description; expiry check in public query. Do not enforce unique website host because legitimate multiple branches/services may share a domain.

### `directory_listing_requests`

- `id uuid primary key`, `listing_id uuid references directory_listings(id)`
- `requester_user_id uuid references auth.users(id)`
- `request_type text check (request_type in ('claim','edit','remove'))`
- `proposed_changes jsonb` — bounded allow-listed fields only; no arbitrary HTML.
- `status text check (status in ('pending_review','approved','rejected','cancelled'))`
- `created_at timestamptz default now()`, `reviewed_at timestamptz`, `reviewed_by uuid references auth.users(id)`

### `directory_listing_reports`

- `id uuid primary key`, `listing_id uuid references directory_listings(id)`
- `reason_code text` from a fixed allow-list.
- `details text` bounded; `reporter_user_id uuid` nullable.
- `status text check (status in ('open','reviewed','dismissed','actioned'))`
- `created_at timestamptz default now()`, `reviewed_at timestamptz`, `reviewed_by uuid`

### `directory_listing_events`

- `id uuid primary key`, `listing_id uuid references directory_listings(id)`
- `actor_user_id uuid` nullable for system actions.
- `event_type text` fixed allow-list.
- `metadata jsonb` limited to safe before/after field names and moderation reasons; never include raw tokens, raw IPs, or private email/phone values.
- `created_at timestamptz default now()`

## 5. Authorization and RLS contract

- Enable RLS on every new table.
- Browser roles receive only the minimum `SELECT` grants needed for public listings. No browser-role INSERT/UPDATE/DELETE grants on the four tables.
- Public `SELECT` policy on `directory_listings` returns only `status = 'approved'` and `(expires_at is null or expires_at > now())`.
- Do not expose requests, reports or audit events to `anon`. Do not expose them directly to ordinary authenticated users either; route those reads through a server-side endpoint after authorization.
- All writes go through a new Edge Function. It authenticates a bearer token using `auth.getUser(token)`; it does not trust client-supplied user IDs, email-confirmation state, role or status.
- Moderator authorization must check the verified user's `app_metadata.role === 'admin'` server-side, matching the existing server-side admin convention. Confirm the actual authorized admin account/claims before enabling moderation in production.
- Service-role/secret credentials remain server-side only. Never create a `SECURITY DEFINER` public function as a shortcut around RLS.
- Use explicit grants and policies; do not change existing table grants or policies as part of this feature.

## 6. Edge Function API contract

Proposed function: `directory-api` (new, isolated from `submit-enquiry`).

Actions:
- `list_public`: anonymous or authenticated; allow-listed filters, bounded page size (max 50), stable cursor pagination; returns approved, unexpired public fields only.
- `get_public`: returns one approved, unexpired record by slug.
- `submit`: confirmed-email user only; creates `pending_review`; ignores client status/owner/slug fields.
- `claim`: confirmed-email user only; creates a pending claim request; duplicate/ownership checks are server-side.
- `request_edit` / `request_remove`: owner only; creates a pending request, never mutates the listing directly.
- `report`: public with bounded input and abuse controls; does not reveal whether a report was actioned.
- `admin_queue` / `admin_review`: server-verified admin only; review action and event are atomic from the caller's perspective.

Request safeguards:
- Reject non-JSON, oversized bodies (12 KiB maximum for first release), unsupported methods/actions and unknown fields.
- Enforce exact production origin allow-list; CORS is not authorization.
- Validate website URLs by parsing, allowing HTTPS only, rejecting credentials, localhost/private IPs, non-web schemes and malformed hosts.
- Bound all strings and normalize whitespace. Store plain text only.
- Honeypot must be empty. Add per-user and keyed-IP rate limits with a short retention window; store only keyed hashes, never raw IPs.
- Duplicate detection is a moderator signal (normalized domain + similar title), not an automatic destructive merge.
- Return generic errors that do not leak table names, auth internals or whether an email/listing exists.
- Add request IDs and structured logs that exclude tokens and personal data.

## 7. Search, SEO and static hosting constraints

- The first indexable page is the directory landing page at `/directory/`, with unique title, description, canonical, breadcrumbs and CollectionPage/ItemList structured data only for records actually displayed.
- The current static host cannot server-render arbitrary listing detail pages. Do not create indexable client-only detail URLs or add them to the sitemap until a safe static-generation or server-rendering strategy is reviewed.
- Keep the listing data endpoint non-cacheable for submissions and owner/admin actions. Public reads may use short, explicitly configured caching after stale-publication behavior is tested.
- Do not add automatic scheduled GitHub workflows or automated repository writes in this phase. The user must approve new scheduled routines.

## 8. Test and release gates

Before a PR can be marked ready:
1. SQL migration is generated from the connected project's real migration history, additive only, and reviewed; no production apply in this PR.
2. RLS tests prove anon cannot write, edit, delete, claim or moderate; public reads cannot see pending/rejected/suspended/expired rows.
3. Edge Function tests cover auth, confirmed email, admin app_metadata, owner checks, request limits, honeypot, rate limits, URL validation, duplicate signals and generic errors.
4. Public API tests cover filtering, pagination, expiry, output field allow-list and HTML/script payload safety.
5. Frontend tests cover keyboard navigation, mobile layout, loading/error/empty states and text-only rendering.
6. Regression tests preserve `/technologies/`, existing calculator routes, `/calculator/site-directory.html`, sitemap generation, canonicals and SEO calendar files.
7. Review free-plan email/auth quotas and function/database usage. Do not add paid services, enable billing or upgrade.
8. Keep the PR draft until the migration, function, UI and tests are complete. Merge, deploy and production verification are separate gates.

## 9. Explicitly out of scope

Marketplace checkout/payments, escrow, paid listings, lead resale, chat/messaging, ratings/reviews, user-to-user transactions, job applications, ads, and paid third-party services.
