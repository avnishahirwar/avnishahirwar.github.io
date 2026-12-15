-- Razorpay recurring subscription support. Additive only; existing plans and entitlements are preserved.
create table if not exists public.razorpay_plan_catalog (
  plan_code text primary key references public.subscription_plans(code) on update cascade on delete restrict,
  razorpay_plan_id text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.razorpay_plan_catalog enable row level security;
revoke all on table public.razorpay_plan_catalog from anon, authenticated;
grant all on table public.razorpay_plan_catalog to service_role;

create unique index if not exists webhook_events_provider_event_id_uidx
  on public.webhook_events(provider, event_id);

create index if not exists user_subscriptions_user_status_idx
  on public.user_subscriptions(user_id, status, created_at desc);
create index if not exists payment_transactions_user_created_idx
  on public.payment_transactions(user_id, created_at desc);

comment on table public.razorpay_plan_catalog is
  'Private mapping from Friendly Calculator subscription plan codes to Razorpay recurring billing plan IDs. Managed only by service role.';
