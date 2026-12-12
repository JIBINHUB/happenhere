-- Seat builder: layouts in format v2 (every row spelled out, so any seat names are kept), checked on the server.

-- Every seat in a v2 layout, with its section's price group
create or replace function public._map_seat_ids(m jsonb) returns table (id text, zone text)
language sql immutable set search_path = '' as $$
  select (r->>'name') || (case when b->>'dir' = 'rtl' then (b->>'start')::int - g else (b->>'start')::int + g end)::text || coalesce(b->>'suffix', ''),
         s->>'zone'
  from jsonb_array_elements(m->'sections') s
  cross join jsonb_array_elements(s->'rows') r
  cross join jsonb_array_elements(r->'blocks') b
  cross join generate_series(0, case when b ? 'label' then -1 else coalesce((b->>'seats')::int, 0) - 1 end) g
$$;

-- null when the layout is fine, otherwise a message for the dashboard
create or replace function public._check_seat_map(p_slug text, m jsonb) returns text
language plpgsql stable security definer set search_path = '' as $$
declare v_total int; v_distinct int; v_lost text;
begin
  if m->>'v' <> '2' or jsonb_typeof(m->'sections') <> 'array' or jsonb_typeof(m->'zones') <> 'array'
     or jsonb_typeof(m->'removed') <> 'array' or jsonb_typeof(m->'accessible') <> 'array' then
    return 'please refresh the page and try again';
  end if;
  if jsonb_array_length(m->'sections') = 0 or jsonb_array_length(m->'sections') > 30 or jsonb_array_length(m->'zones') > 30 then
    return 'use between 1 and 30 sections';
  end if;
  if exists (select 1 from jsonb_array_elements(m->'sections') s where jsonb_typeof(s->'rows') <> 'array' or jsonb_array_length(s->'rows') > 80
             or length(coalesce(s->>'name', '')) not between 1 and 60
             or not exists (select 1 from jsonb_array_elements(m->'zones') z where z->>'id' = s->>'zone')) then
    return 'check the sections';
  end if;
  if exists (select 1 from jsonb_array_elements(m->'sections') s, jsonb_array_elements(s->'rows') r
             where length(coalesce(r->>'name', '')) not between 1 and 6 or jsonb_typeof(r->'blocks') <> 'array' or jsonb_array_length(r->'blocks') > 12) then
    return 'check the row names';
  end if;
  if exists (select 1 from jsonb_array_elements(m->'sections') s, jsonb_array_elements(s->'rows') r, jsonb_array_elements(r->'blocks') b
             where (b->>'seats')::int not between 0 and 120 or abs((b->>'start')::int) > 9999 or length(coalesce(b->>'suffix', '')) > 12
                or coalesce(b->>'dir', 'ltr') not in ('ltr', 'rtl')) then
    return 'check the seats in each row';
  end if;
  select count(*), count(distinct id) into v_total, v_distinct from public._map_seat_ids(m);
  if v_total = 0 then return 'add at least one seat'; end if;
  if v_total > 5000 then return 'the most is 5000 seats'; end if;
  if v_distinct <> v_total then return 'two seats have the same name; rename one of the rows'; end if;
  -- seats customers bought or are paying for must stay in the plan
  select string_agg(distinct ss.seat_id, ', ') into v_lost from public.seat_status ss
  where ss.event_slug = p_slug
    and ((ss.booking_ref is not null and ss.booking_ref <> 'OWNER') or (ss.status = 'held' and ss.held_until > now()))
    and (ss.seat_id not in (select id from public._map_seat_ids(m)) or (m->'removed') ? ss.seat_id);
  if v_lost is not null then return 'booked seats must stay in the plan: ' || v_lost; end if;
  return null;
exception when others then
  return 'please refresh the page and try again';
end $$;

revoke all on function public._map_seat_ids(jsonb), public._check_seat_map(text, jsonb) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public._upsert_event(p_event json, p_org uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_owner uuid; v_exists boolean; v_has_map boolean := (p_event::jsonb ? 'seat_map'); v_before jsonb;
begin
  select true, organiser_id, to_jsonb(e) - 'details' - 'seat_map' into v_exists, v_owner, v_before from public.events e where slug = p_event->>'slug';
  if v_exists and p_org is not null and v_owner is distinct from p_org then
    return json_build_object('error', 'invalid', 'message', 'that event name is already taken, please change the title');
  end if;
  -- A seat layout must be valid and keep every seat a customer has booked
  if v_has_map and json_typeof(p_event->'seat_map') = 'object' then
    declare v_err text := public._check_seat_map(p_event->>'slug', (p_event->'seat_map')::jsonb);
    begin
      if v_err is not null then return json_build_object('error', 'invalid', 'message', v_err); end if;
    end;
  end if;
  insert into public.events (slug, title, subtitle, category, city, venue, address, starts_at, seating, price_pence, vip_price_pence, capacity, organiser, description, image, on_sale, organiser_id, seat_map)
  values (
    p_event->>'slug', p_event->>'title', coalesce(p_event->>'subtitle', ''), coalesce(p_event->>'category', 'Music'),
    p_event->>'city', p_event->>'venue', coalesce(p_event->>'address', ''), (p_event->>'starts_at')::timestamptz,
    coalesce(p_event->>'seating', 'reserved'), (p_event->>'price_pence')::int, nullif(p_event->>'vip_price_pence', '')::int,
    coalesce((p_event->>'capacity')::int, 100), coalesce(nullif(p_event->>'organiser', ''), 'Brittix'),
    coalesce(p_event->>'description', ''), coalesce(p_event->>'image', ''), coalesce((p_event->>'on_sale')::boolean, false), p_org,
    case when v_has_map and json_typeof(p_event->'seat_map') = 'object' then (p_event->'seat_map')::jsonb end
  )
  on conflict (slug) do update set
    title = excluded.title, subtitle = excluded.subtitle, category = excluded.category, city = excluded.city,
    venue = excluded.venue, address = excluded.address, starts_at = excluded.starts_at,
    seating = case when public.events.builtin then public.events.seating else excluded.seating end,
    price_pence = case when public.events.builtin then public.events.price_pence else excluded.price_pence end,
    vip_price_pence = case when public.events.builtin then public.events.vip_price_pence else excluded.vip_price_pence end,
    capacity = case when public.events.builtin then public.events.capacity else excluded.capacity end,
    organiser = excluded.organiser, description = excluded.description, image = excluded.image, on_sale = excluded.on_sale,
    seat_map = case when v_has_map and not public.events.builtin then excluded.seat_map else public.events.seat_map end;
  perform public._log(p_org, p_event->>'slug', case when v_exists then 'event.edit' else 'event.create' end, v_before,
    (select to_jsonb(e) - 'details' - 'seat_map' from public.events e where slug = p_event->>'slug'));
  return json_build_object('ok', true);
exception when others then
  return json_build_object('error', 'invalid', 'message', sqlerrm);
end $function$;

-- Built-in events: the seat builder saves the whole plan (key seat_map); prices of new sections need "change prices"
create or replace function public._patch_programme(p_slug text, p_patch jsonb, p_prices boolean, p_actor uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare d jsonb; v_before jsonb; k text; v jsonb; i int; t jsonb; ok_pic text := '^/[A-Za-z0-9._/-]{1,250}$';
  z jsonb; v_t jsonb; v_cnt int; v_tiers jsonb; v_err text;
begin
  select details into d from public.events where slug = p_slug and builtin;
  if d is null then return json_build_object('error', 'invalid', 'message', 'not a built-in event'); end if;
  v_before := jsonb_build_object('layout', d->'layoutEdits', 'seat_plan', d->'seatPlan', 'thumb', d->'thumb', 'poster', d->'poster', 'image', (select image from public.events where slug = p_slug),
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
    elsif k = 'layout' then
      if jsonb_typeof(v->'removed') <> 'array' or jsonb_typeof(v->'accessible') <> 'array'
         or jsonb_array_length(v->'removed') > 2000 or jsonb_array_length(v->'accessible') > 2000
         or exists (select 1 from jsonb_array_elements(v->'removed') x where jsonb_typeof(x) <> 'string' or length(x #>> '{}') > 20)
         or exists (select 1 from jsonb_array_elements(v->'accessible') x where jsonb_typeof(x) <> 'string' or length(x #>> '{}') > 20) then
        return json_build_object('error', 'invalid', 'message', 'check the seats');
      end if;
      if exists (select 1 from public.seat_status ss where ss.event_slug = p_slug
                 and ss.seat_id in (select x from jsonb_array_elements_text(v->'removed') x)
                 and ((ss.booking_ref is not null and ss.booking_ref <> 'OWNER') or (ss.status = 'held' and ss.held_until > now()))) then
        return json_build_object('error', 'invalid', 'message', 'a seat you chose is booked by a customer, so it can''t be taken out');
      end if;
      d := jsonb_set(d, '{layoutEdits}', jsonb_build_object('removed', v->'removed', 'accessible', v->'accessible'));
    elsif k = 'seat_map' then
      v_err := public._check_seat_map(p_slug, v);
      if v_err is not null then return json_build_object('error', 'invalid', 'message', v_err); end if;
      -- Ticket types follow the price groups: existing ones keep their price and numbers, new ones are added
      v_tiers := '[]'::jsonb;
      for z in select value from jsonb_array_elements(v->'zones') loop
        if length(coalesce(z->>'name', '')) not between 1 and 60 or jsonb_typeof(z->'price_pence') <> 'number' or (z->>'price_pence')::numeric not between 0 and 1000000 then
          return json_build_object('error', 'invalid', 'message', 'check the section prices');
        end if;
        select count(*) into v_cnt from public._map_seat_ids(v) s where s.zone = z->>'id' and not ((v->'removed') ? s.id);
        v_t := null;
        select x into v_t from jsonb_array_elements(d->'tiers') x where x->>'id' = z->>'id';
        if v_t is null then
          if not p_prices then return json_build_object('error', 'invalid', 'message', 'you don''t have permission to set prices for new sections'); end if;
          v_t := jsonb_build_object('id', z->>'id', 'name', z->>'name', 'pricePence', round((z->>'price_pence')::numeric)::int, 'remaining', v_cnt);
        end if;
        v_tiers := v_tiers || jsonb_build_array(v_t);
        if coalesce((z->>'ages')::boolean, false) then
          select x into v_t from jsonb_array_elements(d->'tiers') x where x->>'id' = 'child';
          if v_t is not null then v_tiers := v_tiers || jsonb_build_array(v_t); end if;
        end if;
      end loop;
      d := (d - 'layoutEdits') || jsonb_build_object('seatPlan', 'custom', 'seatMap', v, 'tiers', v_tiers);
    else
      return json_build_object('error', 'invalid', 'message', 'unknown change: ' || k);
    end if;
  end loop;
  update public.events set details = d, price_pence = (select min((x->>'pricePence')::int) from jsonb_array_elements(d->'tiers') x) where slug = p_slug;
  perform public._log(p_actor, p_slug, case when p_patch ? 'seat_map' then 'event.seatplan' else 'event.programme' end, v_before, p_patch - 'seat_map');
  return json_build_object('ok', true);
end $$;

create or replace function public.org_update_programme(p_token text, p_slug text, p_patch jsonb) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token);
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  if (p_patch ? 'layout' or p_patch ? 'seat_map') and not public._org_has(v_org, p_slug, 'manage_layout') then
    return json_build_object('error', 'invalid', 'message', 'you don''t have permission to change the seat layout');
  end if;
  if (p_patch - 'layout' - 'seat_map') <> '{}'::jsonb and not public._org_has(v_org, p_slug, 'edit_details') then
    return json_build_object('error', 'invalid', 'message', 'you don''t have permission to edit this event');
  end if;
  return public._patch_programme(p_slug, p_patch, public._org_has(v_org, p_slug, 'change_prices'), v_org);
end $$;

revoke all on function public._patch_programme(text, jsonb, boolean, uuid) from public, anon, authenticated;
