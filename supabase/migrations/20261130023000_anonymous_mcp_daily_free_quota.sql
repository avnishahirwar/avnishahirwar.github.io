-- Anonymous daily quota for the public Friendly Calculator MCP tier.
-- Stores only a keyed IP digest; never store raw client IP addresses.
create table if not exists public.anonymous_mcp_usage (
  ip_hash text not null check (ip_hash ~ '^[a-f0-9]{64}$'),
  usage_date date not null default (now() at time zone 'utc')::date,
  daily_count integer not null default 0 check (daily_count >= 0 and daily_count <= 10),
  minute_window_started_at timestamptz not null default date_trunc('minute', now()),
  minute_count integer not null default 0 check (minute_count >= 0 and minute_count <= 5),
  updated_at timestamptz not null default now(),
  primary key (ip_hash, usage_date)
);

create index if not exists anonymous_mcp_usage_date_idx
  on public.anonymous_mcp_usage (usage_date);

alter table public.anonymous_mcp_usage enable row level security;
revoke all on public.anonymous_mcp_usage from public, anon, authenticated;
grant all on public.anonymous_mcp_usage to service_role;

create or replace function public.reserve_anonymous_mcp_request(p_ip_hash text)
returns jsonb
language plpgsql
security definer
set search_path to 'pg_catalog', 'public'
as $function$
declare
  v_row public.anonymous_mcp_usage%rowtype;
  v_today date := (now() at time zone 'utc')::date;
  v_next_day timestamptz := (date_trunc('day', now() at time zone 'utc') + interval '1 day') at time zone 'utc';
  v_retry integer;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[a-f0-9]{64}$' then
    return jsonb_build_object('allowed', false, 'status', 400, 'error', 'Invalid anonymous quota identity.');
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_ip_hash, 20261130));

  -- Remove up to 100 rows older than 14 days per successful reservation. This is opportunistic cleanup, not a strict retention guarantee; add scheduled cleanup if strict deletion timing is required.
  with stale_rows as (
    select ctid from public.anonymous_mcp_usage
    where usage_date < v_today - 14
    order by usage_date
    limit 100
  )
  delete from public.anonymous_mcp_usage u using stale_rows s where u.ctid = s.ctid;

  select * into v_row
    from public.anonymous_mcp_usage
    where ip_hash = p_ip_hash and usage_date = v_today
    for update;

  if not found then
    insert into public.anonymous_mcp_usage
      (ip_hash, usage_date, daily_count, minute_window_started_at, minute_count)
    values (p_ip_hash, v_today, 1, now(), 1);

    return jsonb_build_object(
      'allowed', true, 'plan', 'anonymous_free', 'quota', 10,
      'used', 1, 'remaining', 9, 'rate_limit_per_minute', 5
    );
  end if;

  if v_row.daily_count >= 10 then
    v_retry := greatest(1, ceil(extract(epoch from (v_next_day - now())))::integer);
    return jsonb_build_object(
      'allowed', false, 'status', 429, 'error', 'Daily anonymous free quota exceeded.',
      'quota', 10, 'used', v_row.daily_count, 'remaining', 0,
      'retry_after_seconds', v_retry
    );
  end if;

  if v_row.minute_window_started_at > now() - interval '1 minute'
     and v_row.minute_count >= 5 then
    v_retry := greatest(1, ceil(extract(epoch from (v_row.minute_window_started_at + interval '1 minute' - now())))::integer);
    return jsonb_build_object(
      'allowed', false, 'status', 429, 'error', 'Anonymous rate limit exceeded. Try again shortly.',
      'quota', 10, 'used', v_row.daily_count,
      'remaining', greatest(0, 10 - v_row.daily_count),
      'rate_limit_per_minute', 5, 'retry_after_seconds', v_retry
    );
  end if;

  update public.anonymous_mcp_usage
    set daily_count = daily_count + 1,
        minute_count = case
          when minute_window_started_at <= now() - interval '1 minute' then 1
          else minute_count + 1
        end,
        minute_window_started_at = case
          when minute_window_started_at <= now() - interval '1 minute' then now()
          else minute_window_started_at
        end,
        updated_at = now()
    where ip_hash = p_ip_hash and usage_date = v_today
    returning * into v_row;

  return jsonb_build_object(
    'allowed', true, 'plan', 'anonymous_free', 'quota', 10,
    'used', v_row.daily_count, 'remaining', greatest(0, 10 - v_row.daily_count),
    'rate_limit_per_minute', 5
  );
end;
$function$;

revoke all on function public.reserve_anonymous_mcp_request(text) from public, anon, authenticated;
grant execute on function public.reserve_anonymous_mcp_request(text) to service_role;
