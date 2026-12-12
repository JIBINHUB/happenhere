-- Seat layouts designed in the dashboards: price zones, sections, blocks of seats, removed seats and wheelchair spaces.
-- Stored as JSON with the event. Saving an event without a seat_map key keeps the layout it already has.

alter table public.events add column if not exists seat_map jsonb check (seat_map is null or length(seat_map::text) < 200000);

create or replace function public._upsert_event(p_event json, p_org uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare v_owner uuid; v_exists boolean; v_has_map boolean := (p_event::jsonb ? 'seat_map');
begin
  select true, organiser_id into v_exists, v_owner from public.events where slug = p_event->>'slug';
  if v_exists and p_org is not null and v_owner is distinct from p_org then
    return json_build_object('error', 'invalid', 'message', 'that event name is already taken, please change the title');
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
    venue = excluded.venue, address = excluded.address, starts_at = excluded.starts_at, seating = excluded.seating,
    price_pence = excluded.price_pence, vip_price_pence = excluded.vip_price_pence, capacity = excluded.capacity,
    organiser = excluded.organiser, description = excluded.description, image = excluded.image, on_sale = excluded.on_sale,
    seat_map = case when v_has_map then excluded.seat_map else public.events.seat_map end;
  return json_build_object('ok', true);
exception when others then
  return json_build_object('error', 'invalid', 'message', sqlerrm);
end $$;

create or replace function public.public_events() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object(
    'slug', e.slug, 'title', e.title, 'subtitle', e.subtitle, 'category', e.category, 'city', e.city, 'venue', e.venue,
    'address', e.address, 'starts_at', e.starts_at, 'seating', e.seating, 'price_pence', e.price_pence,
    'vip_price_pence', e.vip_price_pence, 'capacity', e.capacity, 'organiser', e.organiser,
    'description', e.description, 'image', e.image, 'seat_map', e.seat_map) order by e.starts_at), '[]')
  from public.events e left join public.organisers o on o.id = e.organiser_id
  where e.on_sale and (e.organiser_id is null or o.status = 'approved');
$$;

revoke all on function public._upsert_event(json, uuid) from public, anon, authenticated;
