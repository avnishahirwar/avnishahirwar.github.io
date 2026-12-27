-- User-created calculators are private until a moderator approves them.
-- The browser must never read or write this table directly. The calculator-listings
-- Edge Function performs owner checks and exposes approved rows only.
begin;

create table if not exists public.calculator_listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  source_save_id uuid not null references public.custom_calculator_saves (id) on delete cascade,
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*-[a-f0-9]{8}$'),
  title text not null
    check (char_length(btrim(title)) between 5 and 80),
  description text not null
    check (char_length(btrim(description)) between 80 and 300),
  category text not null
    check (char_length(btrim(category)) between 2 and 60),
  creator_name text not null
    check (char_length(btrim(creator_name)) between 2 and 80),
  methodology text not null
    check (char_length(btrim(methodology)) between 40 and 4000),
  sample_inputs text not null
    check (char_length(btrim(sample_inputs)) between 10 and 1200),
  sample_output text not null
    check (char_length(btrim(sample_output)) between 1 and 600),
  config jsonb not null
    check (
      jsonb_typeof(config) = 'object'
      and config ->> 'version' = '1'
      and config ->> 'mode' = 'custom'
      and pg_column_size(config) <= 100000
    ),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'changes_requested', 'rejected', 'suspended', 'withdrawn')),
  review_note text
    check (review_note is null or char_length(review_note) <= 1200),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint calculator_listings_one_per_save unique (source_save_id)
);

create index if not exists calculator_listings_public_directory_idx
  on public.calculator_listings (published_at desc)
  where status = 'approved';

create index if not exists calculator_listings_owner_updated_idx
  on public.calculator_listings (owner_id, updated_at desc);

create index if not exists calculator_listings_review_queue_idx
  on public.calculator_listings (status, submitted_at asc)
  where status in ('pending', 'changes_requested');

alter table public.calculator_listings enable row level security;
alter table public.calculator_listings force row level security;

-- No anon/authenticated table access. Public reading and authenticated submissions
-- go only through the server-side Edge Function, which applies status/owner checks.
revoke all on table public.calculator_listings from anon, authenticated;
grant all on table public.calculator_listings to service_role;

comment on table public.calculator_listings is
  'User-submitted Friendly Calculator listings. Pending and review data are private; only approved rows are returned by the calculator-listings Edge Function.';

commit;
