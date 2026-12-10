-- Directory MVP: additive schema only. Apply only after review against hosted migration history.
create table if not exists public.directory_listings (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category text not null check (category in ('business','service')),
  title text not null check (char_length(btrim(title)) between 3 and 120),
  description text not null check (char_length(btrim(description)) between 20 and 2000),
  website_url text,
  public_phone text,
  public_email text,
  country_code char(2) not null,
  region text,
  city text not null,
  status text not null default 'pending_review'
    check (status in ('pending_review','approved','rejected','suspended')),
  submitted_by_user_id uuid not null references auth.users(id) on delete restrict,
  owner_user_id uuid references auth.users(id) on delete set null,
  published_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists directory_listings_public_idx
  on public.directory_listings (status, category, published_at desc)
  where status = 'approved';
create index if not exists directory_listings_location_idx
  on public.directory_listings (country_code, city);
create index if not exists directory_listings_submitter_idx
  on public.directory_listings (submitted_by_user_id, created_at desc);
create index if not exists directory_listings_owner_idx
  on public.directory_listings (owner_user_id);

create table if not exists public.directory_listing_requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.directory_listings(id) on delete cascade,
  requester_user_id uuid not null references auth.users(id) on delete restrict,
  request_type text not null check (request_type in ('claim','edit','remove')),
  proposed_changes jsonb not null default '{}'::jsonb
    check (pg_column_size(proposed_changes) <= 8192),
  status text not null default 'pending_review'
    check (status in ('pending_review','approved','rejected','cancelled')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id)
);
create index if not exists directory_listing_requests_queue_idx
  on public.directory_listing_requests (status, created_at);
create index if not exists directory_listing_requests_listing_idx
  on public.directory_listing_requests (listing_id, created_at desc);

create table if not exists public.directory_listing_reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.directory_listings(id) on delete cascade,
  reporter_user_id uuid references auth.users(id) on delete set null,
  reason_code text not null check (reason_code in ('spam','incorrect','duplicate','fraud','unsafe','other')),
  details text check (details is null or char_length(details) <= 1000),
  status text not null default 'open'
    check (status in ('open','reviewed','dismissed','actioned')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id)
);
create index if not exists directory_listing_reports_queue_idx
  on public.directory_listing_reports (status, created_at);

create table if not exists public.directory_listing_events (
  id bigint generated always as identity primary key,
  listing_id uuid not null references public.directory_listings(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  event_type text not null check (event_type in (
    'submitted','approved','rejected','suspended','claim_requested',
    'edit_requested','remove_requested','report_received','owner_assigned'
  )),
  metadata jsonb not null default '{}'::jsonb check (pg_column_size(metadata) <= 4096),
  created_at timestamptz not null default now()
);
create index if not exists directory_listing_events_listing_idx
  on public.directory_listing_events (listing_id, created_at desc);

-- Small, short-lived hashed-key limiter. No raw IP or email is stored.
create table if not exists public.directory_rate_limits (
  key_hash text primary key check (key_hash ~ '^[a-f0-9]{64}$'),
  window_start timestamptz not null,
  attempts integer not null check (attempts >= 1 and attempts <= 1000),
  expires_at timestamptz not null
);

create or replace function public.reserve_directory_rate_limit(
  p_key_hash text,
  p_window_start timestamptz,
  p_max_attempts integer
) returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  allowed boolean := false;
begin
  if p_key_hash !~ '^[a-f0-9]{64}$' or p_max_attempts < 1 or p_max_attempts > 100 then
    return false;
  end if;
  insert into public.directory_rate_limits(key_hash, window_start, attempts, expires_at)
  values (p_key_hash, p_window_start, 1, p_window_start + interval '2 days')
  on conflict (key_hash) do update
    set window_start = excluded.window_start,
        attempts = case when public.directory_rate_limits.window_start = excluded.window_start
                        then public.directory_rate_limits.attempts + 1 else 1 end,
        expires_at = excluded.expires_at
    where public.directory_rate_limits.window_start <> excluded.window_start
       or public.directory_rate_limits.attempts < p_max_attempts
  returning true into allowed;
  delete from public.directory_rate_limits where expires_at < now();
  return coalesce(allowed, false);
end;
$$;

alter table public.directory_listings enable row level security;
alter table public.directory_listing_requests enable row level security;
alter table public.directory_listing_reports enable row level security;
alter table public.directory_listing_events enable row level security;
alter table public.directory_rate_limits enable row level security;

revoke all on public.directory_listings, public.directory_listing_requests,
  public.directory_listing_reports, public.directory_listing_events,
  public.directory_rate_limits from anon, authenticated;
grant all on public.directory_listings, public.directory_listing_requests,
  public.directory_listing_reports, public.directory_listing_events,
  public.directory_rate_limits to service_role;
grant usage, select on sequence public.directory_listing_events_id_seq to service_role;
revoke all on sequence public.directory_listing_events_id_seq from public, anon, authenticated;
revoke all on function public.reserve_directory_rate_limit(text,timestamptz,integer) from public, anon, authenticated;
grant execute on function public.reserve_directory_rate_limit(text,timestamptz,integer) to service_role;
