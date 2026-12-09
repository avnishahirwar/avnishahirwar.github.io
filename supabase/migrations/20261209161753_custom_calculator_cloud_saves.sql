create table if not exists public.custom_calculator_saves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null
    check (char_length(btrim(name)) between 1 and 80),
  config jsonb not null
    check (
      jsonb_typeof(config) = 'object'
      and config ->> 'version' = '1'
      and pg_column_size(config) <= 100000
    ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists custom_calculator_saves_owner_updated_idx
  on public.custom_calculator_saves (user_id, updated_at desc);

alter table public.custom_calculator_saves enable row level security;

revoke all on table public.custom_calculator_saves from anon;
grant select, insert, update, delete on table public.custom_calculator_saves to authenticated;

drop policy if exists "Users can read their own custom calculator saves"
  on public.custom_calculator_saves;
create policy "Users can read their own custom calculator saves"
  on public.custom_calculator_saves
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own custom calculator saves"
  on public.custom_calculator_saves;
create policy "Users can create their own custom calculator saves"
  on public.custom_calculator_saves
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own custom calculator saves"
  on public.custom_calculator_saves;
create policy "Users can update their own custom calculator saves"
  on public.custom_calculator_saves
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own custom calculator saves"
  on public.custom_calculator_saves;
create policy "Users can delete their own custom calculator saves"
  on public.custom_calculator_saves
  for delete to authenticated
  using ((select auth.uid()) = user_id);

comment on table public.custom_calculator_saves is
  'Private cloud-saved Friendly Calculator Studio configurations. Each authenticated user can access only their own rows.';
