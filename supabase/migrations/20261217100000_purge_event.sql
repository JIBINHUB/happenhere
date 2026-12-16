-- Owner dashboard: delete an event completely (the event, its bookings, seats, scans, organiser access and its history).
-- Built-in events also have a copy in the website code; a removed note (slug only) stops that copy coming back.
create table if not exists public.removed_events (slug text primary key, removed_at timestamptz not null default now());
alter table public.removed_events enable row level security;
revoke all on public.removed_events from anon, authenticated;

create or replace function public.admin_purge_event(p_pin text, p_slug text, p_confirm text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin); n_book int; n_seat int; n_scan int; n_log int; v_title text;
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  if p_slug is null or p_slug = '' or p_confirm is distinct from p_slug then
    return json_build_object('error', 'invalid', 'message', 'confirmation did not match');
  end if;
  select title into v_title from public.events where slug = p_slug;
  delete from public.ticket_scans where event_slug = p_slug;  get diagnostics n_scan = row_count;
  delete from public.seat_status where event_slug = p_slug;   get diagnostics n_seat = row_count;
  delete from public.bookings where event_slug = p_slug;      get diagnostics n_book = row_count;
  delete from public.organiser_events where slug = p_slug;
  delete from public.events where slug = p_slug;
  delete from public.activity_log where event_slug = p_slug;  get diagnostics n_log = row_count;
  insert into public.removed_events (slug) values (p_slug) on conflict (slug) do update set removed_at = now();
  -- one line saying it happened (no event data kept)
  perform public._log(null, null, 'event.purge', null, jsonb_build_object('title', v_title, 'bookings', n_book, 'seats', n_seat, 'scans', n_scan));
  return json_build_object('ok', true, 'bookings', n_book, 'seats', n_seat, 'scans', n_scan, 'history', n_log);
end $$;
revoke all on function public.admin_purge_event(text, text, text) from public;
grant execute on function public.admin_purge_event(text, text, text) to anon, authenticated;

-- Events list: removed built-in events are sent as {slug, removed: true} so the website drops its code copy
create or replace function public.public_events() returns json
language sql stable security definer set search_path = '' as $$
  select (coalesce((select jsonb_agg(jsonb_build_object(
    'slug', e.slug, 'title', e.title, 'subtitle', e.subtitle, 'category', e.category, 'city', e.city, 'venue', e.venue,
    'address', e.address, 'starts_at', e.starts_at, 'seating', e.seating, 'price_pence', e.price_pence,
    'vip_price_pence', e.vip_price_pence, 'capacity', e.capacity, 'organiser', e.organiser,
    'description', e.description, 'image', e.image, 'seat_map', e.seat_map,
    'on_sale', e.on_sale, 'builtin', e.builtin, 'details', e.details) order by e.starts_at)
  from public.events e left join public.organisers o on o.id = e.organiser_id
  where (e.on_sale or e.builtin) and (e.organiser_id is null or o.status = 'approved')), '[]'::jsonb)
  || coalesce((select jsonb_agg(jsonb_build_object('slug', r.slug, 'removed', true))
  from public.removed_events r where not exists (select 1 from public.events e where e.slug = r.slug)), '[]'::jsonb))::json
$$;

create or replace function public.admin_overview(p_pin text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  return json_build_object(
    'events', coalesce((select json_agg(e order by e.starts_at) from public.events e), '[]'),
    'bookings', coalesce((select json_agg(b order by b.created_at desc) from public.bookings b), '[]'),
    'organisers', coalesce((select json_agg(public._org_public(o) order by o.created_at desc) from public.organisers o), '[]'),
    'grants', coalesce((select json_agg(json_build_object('organiser_id', organiser_id, 'slug', slug, 'perms', perms)) from public.organiser_events), '[]'),
    'removed', coalesce((select json_agg(r.slug) from public.removed_events r where not exists (select 1 from public.events e where e.slug = r.slug)), '[]')
  );
end $$;
