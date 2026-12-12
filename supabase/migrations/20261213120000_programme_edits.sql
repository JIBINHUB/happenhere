-- Built-in events (like Magic Star Night) can now have their pictures, ticket prices and sale state changed
-- from a dashboard: by the owner, or by an organiser with "edit details" (pictures, sale) and "change prices".

-- Applies allowed changes to a built-in event. Pictures must be site addresses (uploaded to Leaf Storage), not raw data.
create or replace function public._patch_programme(p_slug text, p_patch jsonb, p_prices boolean, p_actor uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare d jsonb; v_before jsonb; k text; v jsonb; i int; t jsonb; ok_pic text := '^/[A-Za-z0-9._/-]{1,250}$';
begin
  select details into d from public.events where slug = p_slug and builtin;
  if d is null then return json_build_object('error', 'invalid', 'message', 'not a built-in event'); end if;
  v_before := jsonb_build_object('layout', d->'layoutEdits', 'thumb', d->'thumb', 'poster', d->'poster', 'image', (select image from public.events where slug = p_slug),
    'lineup', (select jsonb_agg(l->'photo') from jsonb_array_elements(coalesce(d->'lineup', '[]')) l),
    'prices', (select jsonb_object_agg(x->>'id', x->'pricePence') from jsonb_array_elements(d->'tiers') x));
  for k, v in select * from jsonb_each(p_patch) loop
    if k in ('cover', 'thumb', 'poster') then
      if jsonb_typeof(v) <> 'string' or v #>> '{}' !~ ok_pic then return json_build_object('error', 'invalid', 'message', 'upload the picture again'); end if;
      if k = 'cover' then update public.events set image = v #>> '{}' where slug = p_slug;
      else d := jsonb_set(d, array[k], v); end if;
    elsif k = 'lineup_photos' then
      for i in 0 .. coalesce(jsonb_array_length(d->'lineup'), 0) - 1 loop
        if v ? i::text and jsonb_typeof(v->i::text) = 'string' then
          if v->>i::text !~ ok_pic then return json_build_object('error', 'invalid', 'message', 'upload the picture again'); end if;
          d := jsonb_set(d, array['lineup', i::text, 'photo'], v->i::text);
        end if;
      end loop;
    elsif k = 'prices' then
      if not p_prices then return json_build_object('error', 'invalid', 'message', 'you don''t have permission to change prices'); end if;
      for i in 0 .. jsonb_array_length(d->'tiers') - 1 loop
        t := d->'tiers'->i;
        if v ? (t->>'id') then
          if jsonb_typeof(v->(t->>'id')) <> 'number' or (v->>(t->>'id'))::numeric not between 0 and 1000000 then
            return json_build_object('error', 'invalid', 'message', 'check the prices');
          end if;
          d := jsonb_set(d, array['tiers', i::text, 'pricePence'], to_jsonb(round((v->>(t->>'id'))::numeric)::int));
        end if;
      end loop;
      update public.events set price_pence = (select min((x->>'pricePence')::int) from jsonb_array_elements(d->'tiers') x) where slug = p_slug;
    elsif k = 'layout' then
      -- Seats taken out of the plan (a gap) and wheelchair spaces. Seat ids stay the same, so bookings are safe.
      if jsonb_typeof(v->'removed') <> 'array' or jsonb_typeof(v->'accessible') <> 'array'
         or jsonb_array_length(v->'removed') > 2000 or jsonb_array_length(v->'accessible') > 2000
         or exists (select 1 from jsonb_array_elements(v->'removed') x where jsonb_typeof(x) <> 'string' or length(x #>> '{}') > 20)
         or exists (select 1 from jsonb_array_elements(v->'accessible') x where jsonb_typeof(x) <> 'string' or length(x #>> '{}') > 20) then
        return json_build_object('error', 'invalid', 'message', 'check the seats');
      end if;
      -- never take out a seat a customer has bought or is paying for
      if exists (select 1 from public.seat_status ss where ss.event_slug = p_slug
                 and ss.seat_id in (select x from jsonb_array_elements_text(v->'removed') x)
                 and ((ss.booking_ref is not null and ss.booking_ref <> 'OWNER') or (ss.status = 'held' and ss.held_until > now()))) then
        return json_build_object('error', 'invalid', 'message', 'a seat you chose is booked by a customer, so it can''t be taken out');
      end if;
      d := jsonb_set(d, '{layoutEdits}', jsonb_build_object('removed', v->'removed', 'accessible', v->'accessible'));
    else
      return json_build_object('error', 'invalid', 'message', 'unknown change: ' || k);
    end if;
  end loop;
  update public.events set details = d where slug = p_slug;
  perform public._log(p_actor, p_slug, 'event.programme', v_before, p_patch);
  return json_build_object('ok', true);
end $$;

create or replace function public.admin_update_programme(p_pin text, p_slug text, p_patch jsonb) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  return public._patch_programme(p_slug, p_patch, true, null);
end $$;

create or replace function public.org_update_programme(p_token text, p_slug text, p_patch jsonb) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token);
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  if p_patch ? 'layout' and not public._org_has(v_org, p_slug, 'manage_layout') then
    return json_build_object('error', 'invalid', 'message', 'you don''t have permission to change the seat layout');
  end if;
  if (p_patch - 'layout') <> '{}'::jsonb and not public._org_has(v_org, p_slug, 'edit_details') then
    return json_build_object('error', 'invalid', 'message', 'you don''t have permission to edit this event');
  end if;
  return public._patch_programme(p_slug, p_patch, public._org_has(v_org, p_slug, 'change_prices'), v_org);
end $$;

-- Organisers with "edit details" on an event Brittix gave them may also put it on sale or take it off
create or replace function public.org_save_event(p_token text, p_event json) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token); v_slug text := p_event->>'slug'; v_before jsonb;
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  if not exists (select 1 from public.events where slug = v_slug) or exists (select 1 from public.events where slug = v_slug and organiser_id = v_org) then
    return public._upsert_event(p_event, v_org);
  end if;
  if not public._org_has(v_org, v_slug, 'edit_details') then
    return json_build_object('error', 'invalid', 'message', 'you don''t have permission to edit this event');
  end if;
  select to_jsonb(e) - 'details' - 'seat_map' into v_before from public.events e where slug = v_slug;
  update public.events set
    title = coalesce(nullif(trim(p_event->>'title'), ''), title), subtitle = coalesce(p_event->>'subtitle', subtitle),
    description = coalesce(p_event->>'description', description), venue = coalesce(nullif(trim(p_event->>'venue'), ''), venue),
    city = coalesce(nullif(trim(p_event->>'city'), ''), city), address = coalesce(p_event->>'address', address),
    starts_at = coalesce((p_event->>'starts_at')::timestamptz, starts_at), image = coalesce(nullif(p_event->>'image', ''), image),
    on_sale = coalesce((p_event->>'on_sale')::boolean, on_sale)
  where slug = v_slug;
  perform public._log(v_org, v_slug, 'event.edit', v_before, (select to_jsonb(e) - 'details' - 'seat_map' from public.events e where slug = v_slug));
  return json_build_object('ok', true);
exception when others then
  return json_build_object('error', 'invalid', 'message', sqlerrm);
end $$;

revoke all on function public._patch_programme(text, jsonb, boolean, uuid) from public, anon, authenticated;
revoke all on function public.admin_update_programme(text, text, jsonb), public.org_update_programme(text, text, jsonb) from public;
grant execute on function public.admin_update_programme(text, text, jsonb), public.org_update_programme(text, text, jsonb) to anon, authenticated;
