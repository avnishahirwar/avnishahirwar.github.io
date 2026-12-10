-- Atomic Directory intake: each accepted write and its audit event commit together.
-- Review against the connected project's complete migration history before deployment.

create or replace function public.directory_create_submission(
  p_category text,
  p_title text,
  p_description text,
  p_website_url text,
  p_public_phone text,
  p_public_email text,
  p_country_code text,
  p_region text,
  p_city text,
  p_submitter uuid,
  p_duplicate_domain_signal boolean default false
) returns jsonb
language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare
  v_id uuid;
  v_slug text;
begin
  if p_submitter is null
     or coalesce(p_category,'') not in ('business','service')
     or char_length(btrim(coalesce(p_title,''))) not between 3 and 120
     or char_length(btrim(coalesce(p_description,''))) not between 20 and 2000
     or char_length(btrim(coalesce(p_city,''))) not between 2 and 80
     or upper(coalesce(p_country_code,'')) !~ '^[A-Z]{2}$'
     or char_length(coalesce(p_region,'')) > 80
     or char_length(coalesce(p_website_url,'')) > 500
     or (coalesce(p_website_url,'') <> '' and p_website_url !~* '^https://[^/[:space:]]+([/?#].*)?$')
     or (coalesce(p_public_email,'') <> '' and p_public_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
     or (coalesce(p_public_phone,'') <> '' and (p_public_phone !~ '^[+()0-9. -]+$' or length(regexp_replace(p_public_phone,'[^0-9]','','g')) not between 7 and 20)) then
    raise exception 'Invalid Directory submission' using errcode = '22023';
  end if;

  v_slug := left(trim(both '-' from regexp_replace(lower(btrim(p_title)), '[^a-z0-9]+', '-', 'g')),54);
  if v_slug = '' then v_slug := 'listing'; end if;
  v_slug := v_slug || '-' || left(replace(gen_random_uuid()::text,'-',''),8);

  insert into public.directory_listings(
    slug, category, title, description, website_url, public_phone, public_email,
    country_code, region, city, submitted_by_user_id, status
  ) values (
    v_slug, p_category, btrim(p_title), btrim(p_description), nullif(btrim(coalesce(p_website_url,'')),''),
    nullif(btrim(coalesce(p_public_phone,'')),''), nullif(lower(btrim(coalesce(p_public_email,''))),''),
    upper(p_country_code), nullif(btrim(coalesce(p_region,'')),''), btrim(p_city), p_submitter, 'pending_review'
  ) returning id into v_id;

  insert into public.directory_listing_events(listing_id, actor_user_id, event_type, metadata)
  values (v_id, p_submitter, 'submitted',
    jsonb_build_object('duplicate_domain_signal',coalesce(p_duplicate_domain_signal,false),
                       'submission_consent',true,'consent_policy_version','2026-12-10'));

  return jsonb_build_object('id',v_id,'slug',v_slug,'status','pending_review');
end;
$$;

create or replace function public.directory_create_report(
  p_listing_id uuid,
  p_reason_code text,
  p_details text default ''
) returns boolean
language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare
  v_report_id uuid;
  v_listing_id uuid;
begin
  if coalesce(p_reason_code,'') not in ('spam','incorrect','duplicate','fraud','unsafe','other')
     or char_length(coalesce(p_details,'')) > 1000 then
    raise exception 'Invalid Directory report' using errcode = '22023';
  end if;

  insert into public.directory_listing_reports(listing_id, reason_code, details)
  select l.id, p_reason_code, nullif(btrim(coalesce(p_details,'')),'')
    from public.directory_listings l
   where l.id = p_listing_id and l.status = 'approved'
     and (l.expires_at is null or l.expires_at > now())
  returning id, listing_id into v_report_id, v_listing_id;

  if v_report_id is null then return false; end if;

  insert into public.directory_listing_events(listing_id, event_type, metadata)
  values (v_listing_id, 'report_received', jsonb_build_object('reason_code',p_reason_code));
  return true;
end;
$$;

create or replace function public.directory_create_owner_request(
  p_listing_id uuid,
  p_requester uuid,
  p_request_type text,
  p_proposed_changes jsonb default '{}'::jsonb
) returns boolean
language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare
  v_owner uuid;
  v_request_id uuid;
  v_event text;
begin
  if p_requester is null or coalesce(p_request_type,'') not in ('claim','edit','remove')
     or jsonb_typeof(coalesce(p_proposed_changes,'{}'::jsonb)) <> 'object'
     or pg_column_size(coalesce(p_proposed_changes,'{}'::jsonb)) > 8192
     or (p_request_type = 'edit' and coalesce(p_proposed_changes,'{}'::jsonb) = '{}'::jsonb)
     or (p_request_type <> 'edit' and coalesce(p_proposed_changes,'{}'::jsonb) <> '{}'::jsonb) then
    raise exception 'Invalid Directory owner request' using errcode = '22023';
  end if;

  select owner_user_id into v_owner
    from public.directory_listings
   where id = p_listing_id and status = 'approved'
     and (expires_at is null or expires_at > now())
   for update;
  if not found then return false; end if;
  if p_request_type = 'claim' and v_owner is not null then return false; end if;
  if p_request_type <> 'claim' and v_owner is distinct from p_requester then return false; end if;

  insert into public.directory_listing_requests(listing_id, requester_user_id, request_type, proposed_changes)
  values (p_listing_id, p_requester, p_request_type, coalesce(p_proposed_changes,'{}'::jsonb))
  returning id into v_request_id;

  v_event := case p_request_type when 'claim' then 'claim_requested'
                when 'edit' then 'edit_requested' else 'remove_requested' end;
  insert into public.directory_listing_events(listing_id, actor_user_id, event_type)
  values (p_listing_id, p_requester, v_event);
  return true;
end;
$$;

revoke all on function public.directory_create_submission(text,text,text,text,text,text,text,text,text,uuid,boolean) from public, anon, authenticated;
revoke all on function public.directory_create_report(uuid,text,text) from public, anon, authenticated;
revoke all on function public.directory_create_owner_request(uuid,uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.directory_create_submission(text,text,text,text,text,text,text,text,text,uuid,boolean) to service_role;
grant execute on function public.directory_create_report(uuid,text,text) to service_role;
grant execute on function public.directory_create_owner_request(uuid,uuid,text,jsonb) to service_role;
