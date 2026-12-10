-- Atomic Directory moderation transitions: state changes and audit events commit together.
create or replace function public.directory_moderate_listing(
  p_listing_id uuid, p_status text, p_actor uuid, p_reason text default ''
) returns text
language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare v_id uuid;
begin
  if p_status not in ('approved','rejected','suspended') or p_actor is null then
    raise exception 'Invalid moderation request' using errcode = '22023';
  end if;
  update public.directory_listings
     set status = p_status,
         published_at = case when p_status = 'approved' then now() else null end,
         updated_at = now()
   where id = p_listing_id and status = 'pending_review'
   returning id into v_id;
  if v_id is null then
    raise exception 'Listing is no longer pending review' using errcode = 'P0002';
  end if;
  insert into public.directory_listing_events(listing_id, actor_user_id, event_type, metadata)
  values (v_id, p_actor, p_status, jsonb_build_object('reason', left(coalesce(p_reason,''),500)));
  return p_status;
end;
$$;

create or replace function public.directory_review_owner_request(
  p_request_id uuid, p_decision text, p_actor uuid, p_reason text default ''
) returns text
language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare
  r public.directory_listing_requests%rowtype;
  v_event text;
  v_key text;
  v_value text;
  v_patch jsonb;
begin
  if p_decision not in ('approve','reject') or p_actor is null then
    raise exception 'Invalid owner request review' using errcode = '22023';
  end if;
  select * into r from public.directory_listing_requests
   where id = p_request_id and status = 'pending_review' for update;
  if not found then
    raise exception 'Request is no longer pending' using errcode = 'P0002';
  end if;

  if p_decision = 'approve' and r.request_type = 'claim' then
    update public.directory_listings set owner_user_id = r.requester_user_id, updated_at = now()
     where id = r.listing_id and owner_user_id is null;
    if not found then raise exception 'Listing has already been claimed' using errcode = '40001'; end if;
    v_event := 'owner_assigned';
  elsif p_decision = 'approve' and r.request_type = 'remove' then
    update public.directory_listings set status = 'suspended', published_at = null, updated_at = now()
     where id = r.listing_id;
    v_event := 'suspended';
  elsif p_decision = 'approve' and r.request_type = 'edit' then
    v_patch := r.proposed_changes;
    if jsonb_typeof(v_patch) <> 'object' or v_patch = '{}'::jsonb then
      raise exception 'Empty or invalid edit payload' using errcode = '22023';
    end if;
    for v_key, v_value in select key, value #>> '{}' from jsonb_each(v_patch) as e(key,value) loop
      if v_key not in ('title','description','website_url','city','region','country_code','public_phone','public_email')
         or jsonb_typeof(v_patch->v_key) <> 'string' then
        raise exception 'Unsupported edit field or value' using errcode = '22023';
      end if;
      if v_key = 'title' and char_length(btrim(v_value)) not between 3 and 120 then raise exception 'Invalid title' using errcode='22023'; end if;
      if v_key = 'description' and char_length(btrim(v_value)) not between 20 and 2000 then raise exception 'Invalid description' using errcode='22023'; end if;
      if v_key = 'city' and char_length(btrim(v_value)) not between 2 and 80 then raise exception 'Invalid city' using errcode='22023'; end if;
      if v_key = 'country_code' and upper(btrim(v_value)) !~ '^[A-Z]{2}$' then raise exception 'Invalid country code' using errcode='22023'; end if;
      if v_key = 'website_url' and v_value <> '' and (v_value !~* '^https://[^/[:space:]]+([/?#].*)?$' or v_value ~* '^https://(localhost|[0-9.]+)([:/?#]|$)') then raise exception 'Invalid public HTTPS URL' using errcode='22023'; end if;
      if v_key = 'public_email' and v_value <> '' and v_value !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Invalid email' using errcode='22023'; end if;
      if v_key = 'public_phone' and v_value <> '' and (v_value !~ '^[+()0-9. -]+$' or length(regexp_replace(v_value,'[^0-9]','','g')) not between 7 and 20) then raise exception 'Invalid phone' using errcode='22023'; end if;
      if char_length(v_value) > case v_key when 'description' then 2000 when 'website_url' then 500 when 'public_email' then 254 when 'public_phone' then 40 when 'city' then 80 when 'region' then 80 else 120 end then
        raise exception 'Edit field too long' using errcode='22023';
      end if;
    end loop;
    update public.directory_listings set
      title = case when v_patch ? 'title' then btrim(v_patch->>'title') else title end,
      description = case when v_patch ? 'description' then btrim(v_patch->>'description') else description end,
      website_url = case when v_patch ? 'website_url' then nullif(btrim(v_patch->>'website_url'),'') else website_url end,
      city = case when v_patch ? 'city' then btrim(v_patch->>'city') else city end,
      region = case when v_patch ? 'region' then nullif(btrim(v_patch->>'region'),'') else region end,
      country_code = case when v_patch ? 'country_code' then upper(btrim(v_patch->>'country_code')) else country_code end,
      public_phone = case when v_patch ? 'public_phone' then nullif(btrim(v_patch->>'public_phone'),'') else public_phone end,
      public_email = case when v_patch ? 'public_email' then nullif(lower(btrim(v_patch->>'public_email')),'') else public_email end,
      updated_at = now()
    where id = r.listing_id;
    v_event := 'edit_requested';
  else
    v_event := case r.request_type when 'claim' then 'claim_requested' when 'edit' then 'edit_requested' else 'remove_requested' end;
  end if;

  update public.directory_listing_requests
     set status = case when p_decision = 'approve' then 'approved' else 'rejected' end,
         reviewed_at = now(), reviewed_by = p_actor
   where id = r.id and status = 'pending_review';
  if not found then raise exception 'Request review raced with another moderator' using errcode='40001'; end if;
  insert into public.directory_listing_events(listing_id, actor_user_id, event_type, metadata)
  values (r.listing_id, p_actor, v_event,
    jsonb_build_object('request_type',r.request_type,'decision',p_decision,'reason',left(coalesce(p_reason,''),500)));
  return case when p_decision = 'approve' then 'approved' else 'rejected' end;
end;
$$;

create or replace function public.directory_review_report(
  p_report_id uuid, p_decision text, p_suspend_listing boolean, p_actor uuid, p_reason text default ''
) returns text
language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare r public.directory_listing_reports%rowtype;
begin
  if p_decision not in ('reviewed','dismissed','actioned') or p_actor is null then
    raise exception 'Invalid report review' using errcode = '22023';
  end if;
  select * into r from public.directory_listing_reports
   where id = p_report_id and status = 'open' for update;
  if not found then raise exception 'Report is no longer open' using errcode = 'P0002'; end if;
  update public.directory_listing_reports set status = p_decision, reviewed_at = now(), reviewed_by = p_actor
   where id = r.id;
  if p_decision = 'actioned' and p_suspend_listing then
    update public.directory_listings set status = 'suspended', published_at = null, updated_at = now()
     where id = r.listing_id;
    insert into public.directory_listing_events(listing_id, actor_user_id, event_type, metadata)
    values (r.listing_id, p_actor, 'suspended',
      jsonb_build_object('source','moderated_report','report_id',r.id,'reason',left(coalesce(p_reason,''),500)));
  end if;
  return p_decision;
end;
$$;

revoke all on function public.directory_moderate_listing(uuid,text,uuid,text) from public, anon, authenticated;
revoke all on function public.directory_review_owner_request(uuid,text,uuid,text) from public, anon, authenticated;
revoke all on function public.directory_review_report(uuid,text,boolean,uuid,text) from public, anon, authenticated;
grant execute on function public.directory_moderate_listing(uuid,text,uuid,text) to service_role;
grant execute on function public.directory_review_owner_request(uuid,text,uuid,text) to service_role;
grant execute on function public.directory_review_report(uuid,text,boolean,uuid,text) to service_role;
