-- Step 1 of the multi-level dashboard: built-in events copied into the database, per-event permissions for
-- organisers, booking and payment status, seat protection for customer bookings, and an activity log.

/* ---------- built-in events live in the database too ---------- */
-- details holds the full design of a built-in event (poster, line-up, tiers, venue plan). The website code keeps
-- a copy that is only used if the database can't be reached.
alter table public.events add column if not exists builtin boolean not null default false;
alter table public.events add column if not exists details jsonb;

/* ---------- permissions ---------- */
create or replace function public._all_perms() returns text[] language sql immutable set search_path = '' as $$
  select array['view_details','edit_details','view_bookings','view_customers','download_attendees','view_revenue',
               'manage_layout','edit_seats','block_seats','seat_categories','change_prices','publish_layout',
               'manage_staff','scan_tickets'];
$$;
create or replace function public._preset(p_name text) returns text[] language sql immutable set search_path = '' as $$
  select case p_name
    when 'view' then array['view_details','view_bookings','view_revenue']
    when 'manager' then array['view_details','view_bookings','view_customers','download_attendees','view_revenue',
                              'manage_layout','edit_seats','block_seats','scan_tickets']
    when 'full' then public._all_perms()
  end;
$$;

alter table public.organiser_events add column if not exists perms text[] not null default public._preset('manager');
alter table public.organiser_events drop constraint if exists organiser_events_perms_check;
alter table public.organiser_events add constraint organiser_events_perms_check check (perms <@ public._all_perms());
alter table public.organiser_events add column if not exists granted_at timestamptz not null default now();

-- What an organiser may do on one event: everything on events they made, the granted list on others, nothing otherwise
create or replace function public._org_perms(p_org uuid, p_slug text) returns text[]
language sql stable security definer set search_path = '' as $$
  select case
    when exists (select 1 from public.events where slug = p_slug and organiser_id = p_org) then public._all_perms()
    else coalesce((select perms from public.organiser_events where organiser_id = p_org and slug = p_slug), '{}')
  end;
$$;
create or replace function public._org_has(p_org uuid, p_slug text, p_perm text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_perm = any(public._org_perms(p_org, p_slug));
$$;

/* ---------- bookings: status and payment ---------- */
-- payment_status 'none' = booked through the demo checkout, no money taken. Real values arrive with card payments.
alter table public.bookings add column if not exists status text not null default 'confirmed';
alter table public.bookings add column if not exists payment_status text not null default 'none';
alter table public.bookings add column if not exists cancelled_at timestamptz;
alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings add constraint bookings_status_check check (status in ('confirmed', 'cancelled'));
alter table public.bookings drop constraint if exists bookings_payment_status_check;
alter table public.bookings add constraint bookings_payment_status_check check (payment_status in ('none', 'pending', 'paid', 'refunded'));

/* ---------- activity log ---------- */
create table if not exists public.activity_log (
  id         bigint generated always as identity primary key,
  at         timestamptz not null default now(),
  actor      text not null,          -- 'Owner' or the organiser's login
  actor_id   uuid,                   -- organiser id, null for the owner
  event_slug text,
  action     text not null,
  before     jsonb,
  after      jsonb
);
create index if not exists activity_log_at_idx on public.activity_log (at desc);
create index if not exists activity_log_event_idx on public.activity_log (event_slug, at desc);
alter table public.activity_log enable row level security;
revoke all on public.activity_log from anon, authenticated;

create or replace function public._log(p_actor_id uuid, p_slug text, p_action text, p_before jsonb, p_after jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.activity_log (actor, actor_id, event_slug, action, before, after)
  values (coalesce((select email from public.organisers where id = p_actor_id), case when p_actor_id is null then 'Owner' else 'deleted login' end),
          p_actor_id, p_slug, p_action, p_before, p_after);
$$;

/* ---------- events: saving keeps built-in designs safe ---------- */
-- Built-in events keep their seating, prices, capacity and seat plan: only text, date, place, picture and sale state change.
create or replace function public._upsert_event(p_event json, p_org uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare v_owner uuid; v_exists boolean; v_has_map boolean := (p_event::jsonb ? 'seat_map'); v_before jsonb;
begin
  select true, organiser_id, to_jsonb(e) - 'details' - 'seat_map' into v_exists, v_owner, v_before from public.events e where slug = p_event->>'slug';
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
end $$;

-- What the public website sees: built-in events always (not on sale = "coming soon"), others only when on sale
create or replace function public.public_events() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object(
    'slug', e.slug, 'title', e.title, 'subtitle', e.subtitle, 'category', e.category, 'city', e.city, 'venue', e.venue,
    'address', e.address, 'starts_at', e.starts_at, 'seating', e.seating, 'price_pence', e.price_pence,
    'vip_price_pence', e.vip_price_pence, 'capacity', e.capacity, 'organiser', e.organiser,
    'description', e.description, 'image', e.image, 'seat_map', e.seat_map,
    'on_sale', e.on_sale, 'builtin', e.builtin, 'details', e.details) order by e.starts_at), '[]')
  from public.events e left join public.organisers o on o.id = e.organiser_id
  where (e.on_sale or e.builtin) and (e.organiser_id is null or o.status = 'approved');
$$;

/* ---------- seats: customers' seats and live holds are never changed by hand ---------- */
create or replace function public._set_seats(p_slug text, p_perf timestamptz, p_seats text[], p_state text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_skip text[]; v_ok text[];
begin
  if p_state not in ('sold', 'open', 'reset') then return json_build_object('error', 'invalid'); end if;
  select coalesce(array_agg(seat_id), '{}') into v_skip from public.seat_status
  where event_slug = p_slug and performance = p_perf and seat_id = any(p_seats)
    and ((booking_ref is not null and booking_ref <> 'OWNER') or (status = 'held' and held_until > now()));
  select coalesce(array_agg(s), '{}') into v_ok from unnest(p_seats) s where not (s = any(v_skip));
  if p_state = 'sold' then
    insert into public.seat_status (event_slug, performance, seat_id, status, booking_ref, owner_open)
    select p_slug, p_perf, s, 'sold', 'OWNER', false from unnest(v_ok) s
    on conflict (event_slug, performance, seat_id) do update set status = 'sold', booking_ref = 'OWNER', hold_token = null, held_until = null, owner_open = false;
  elsif p_state = 'open' then
    insert into public.seat_status (event_slug, performance, seat_id, status, owner_open)
    select p_slug, p_perf, s, null, true from unnest(v_ok) s
    on conflict (event_slug, performance, seat_id) do update set status = null, booking_ref = null, hold_token = null, held_until = null, owner_open = true;
  else
    delete from public.seat_status where event_slug = p_slug and performance = p_perf and seat_id = any(v_ok);
  end if;
  return json_build_object('ok', true, 'changed', v_ok, 'skipped', v_skip);
end $$;

-- Seat list for a dashboard; customer names only when p_names
create or replace function public._seat_rows(p_slug text, p_perf timestamptz, p_names boolean) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('seats', coalesce((
    select json_agg(json_build_object(
      'seat_id', s.seat_id, 'status', s.status, 'owner_open', s.owner_open, 'booking_ref', s.booking_ref,
      'held_until', s.held_until, 'name', case when p_names then b.name end, 'email', case when p_names then b.email end))
    from public.seat_status s left join public.bookings b on b.ref = s.booking_ref
    where s.event_slug = p_slug and s.performance = p_perf), '[]'));
$$;

/* ---------- owner functions ---------- */
create or replace function public.admin_overview(p_pin text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  return json_build_object(
    'events', coalesce((select json_agg(e order by e.starts_at) from public.events e), '[]'),
    'bookings', coalesce((select json_agg(b order by b.created_at desc) from public.bookings b), '[]'),
    'organisers', coalesce((select json_agg(public._org_public(o) order by o.created_at desc) from public.organisers o), '[]'),
    'grants', coalesce((select json_agg(json_build_object('organiser_id', organiser_id, 'slug', slug, 'perms', perms)) from public.organiser_events), '[]')
  );
end $$;

create or replace function public.admin_seats(p_pin text, p_slug text, p_perf timestamptz) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  return public._seat_rows(p_slug, p_perf, true);
end $$;

create or replace function public.admin_set_seats(p_pin text, p_slug text, p_perf timestamptz, p_seats text[], p_state text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin); r json;
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  r := public._set_seats(p_slug, p_perf, p_seats, p_state);
  if r->>'ok' is not null then perform public._log(null, p_slug, 'seats.' || p_state, null, jsonb_build_object('performance', p_perf, 'seats', r->'changed', 'skipped', r->'skipped')); end if;
  return r;
end $$;

-- Built-in events and events with live bookings can't be deleted
create or replace function public.admin_delete_event(p_pin text, p_slug text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin); v_before jsonb;
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  if exists (select 1 from public.events where slug = p_slug and builtin) then
    return json_build_object('error', 'invalid', 'message', 'built-in events can''t be deleted. Set them to Hidden instead');
  end if;
  if exists (select 1 from public.bookings where event_slug = p_slug and status = 'confirmed') then
    return json_build_object('error', 'invalid', 'message', 'this event has bookings. Cancel them first, or set it to Hidden');
  end if;
  select to_jsonb(e) - 'details' - 'seat_map' into v_before from public.events e where slug = p_slug;
  delete from public.events where slug = p_slug;
  delete from public.organiser_events where slug = p_slug;
  perform public._log(null, p_slug, 'event.delete', v_before, null);
  return json_build_object('ok', true);
end $$;

-- Cancel a booking: its seats go back on sale straight away
create or replace function public.admin_cancel_booking(p_pin text, p_ref text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin); b public.bookings;
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  update public.bookings set status = 'cancelled', cancelled_at = now() where ref = p_ref and status = 'confirmed' returning * into b;
  if b.ref is null then return json_build_object('error', 'invalid', 'message', 'booking not found or already cancelled'); end if;
  delete from public.seat_status where booking_ref = p_ref;
  perform public._log(null, b.event_slug, 'booking.cancel', jsonb_build_object('ref', b.ref, 'seats', b.seats, 'name', b.name, 'total_pence', b.total_pence), null);
  return json_build_object('ok', true);
end $$;

-- Give an organiser access to an event with a list of permissions (empty list = remove access)
create or replace function public.admin_set_access(p_pin text, p_id uuid, p_slug text, p_perms text[]) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin); v_before text[];
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  if not exists (select 1 from public.organisers where id = p_id) or not exists (select 1 from public.events where slug = p_slug) then
    return json_build_object('error', 'invalid');
  end if;
  if not (coalesce(p_perms, '{}') <@ public._all_perms()) then return json_build_object('error', 'invalid', 'message', 'unknown permission'); end if;
  select perms into v_before from public.organiser_events where organiser_id = p_id and slug = p_slug;
  if coalesce(array_length(p_perms, 1), 0) = 0 then
    delete from public.organiser_events where organiser_id = p_id and slug = p_slug;
  else
    insert into public.organiser_events (organiser_id, slug, perms) values (p_id, p_slug, p_perms)
    on conflict (organiser_id, slug) do update set perms = excluded.perms;
  end if;
  perform public._log(null, p_slug, 'access.set', jsonb_build_object('organiser', (select email from public.organisers where id = p_id), 'perms', v_before),
                      jsonb_build_object('organiser', (select email from public.organisers where id = p_id), 'perms', p_perms));
  return json_build_object('ok', true);
end $$;

-- Older on/off switch, kept so nothing breaks: on = Event Manager
create or replace function public.admin_grant_event(p_pin text, p_id uuid, p_slug text, p_on boolean) returns json
language sql security definer set search_path = '' as $$
  select public.admin_set_access(p_pin, p_id, p_slug, case when p_on then public._preset('manager') else '{}'::text[] end);
$$;

create or replace function public.admin_activity(p_pin text, p_slug text default null) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  return json_build_object('log', coalesce((select json_agg(l) from (
    select * from public.activity_log where p_slug is null or event_slug = p_slug order by at desc limit 500) l), '[]'));
end $$;

/* ---------- organiser functions: every one checks the permission for that event ---------- */
create or replace function public.org_overview(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token);
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  return json_build_object(
    'events', coalesce((select json_agg(e order by e.starts_at) from public.events e
                        where e.organiser_id = v_org or e.slug in (select slug from public.organiser_events where organiser_id = v_org)), '[]'),
    'access', coalesce((select json_object_agg(e.slug, public._org_perms(v_org, e.slug)) from public.events e
                        where e.organiser_id = v_org or e.slug in (select slug from public.organiser_events where organiser_id = v_org)), '{}'),
    'granted', coalesce((select json_agg(g.slug order by g.slug) from public.organiser_events g where g.organiser_id = v_org), '[]'),
    'bookings', coalesce((select json_agg(json_build_object(
        'ref', b.ref, 'event_slug', b.event_slug, 'performance', b.performance, 'seats', b.seats, 'quantity', b.quantity,
        'label', b.label, 'created_at', b.created_at, 'status', b.status, 'payment_status', b.payment_status,
        'total_pence', case when public._org_has(v_org, b.event_slug, 'view_revenue') then b.total_pence end,
        'name', case when public._org_has(v_org, b.event_slug, 'view_customers') then b.name else 'Customer' end,
        'email', case when public._org_has(v_org, b.event_slug, 'view_customers') then b.email else '' end)
      order by b.created_at desc) from public.bookings b where public._org_has(v_org, b.event_slug, 'view_bookings')), '[]')
  );
end $$;

create or replace function public.org_seats(p_token text, p_slug text, p_perf timestamptz) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token); v_perms text[];
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  v_perms := public._org_perms(v_org, p_slug);
  if not ('view_details' = any(v_perms)) then return json_build_object('error', 'invalid'); end if;
  return public._seat_rows(p_slug, p_perf, 'view_customers' = any(v_perms));
end $$;

create or replace function public.org_set_seats(p_token text, p_slug text, p_perf timestamptz, p_seats text[], p_state text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token); r json;
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  if not public._org_has(v_org, p_slug, 'block_seats') then return json_build_object('error', 'invalid', 'message', 'you don''t have permission to change seats on this event'); end if;
  r := public._set_seats(p_slug, p_perf, p_seats, p_state);
  if r->>'ok' is not null then perform public._log(v_org, p_slug, 'seats.' || p_state, null, jsonb_build_object('performance', p_perf, 'seats', r->'changed', 'skipped', r->'skipped')); end if;
  return r;
end $$;

-- New events and their own events go through the normal save. On an event Brittix gave them, organisers with
-- "edit details" may change the text, date, place and picture only (never prices, seats or sale state).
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
    starts_at = coalesce((p_event->>'starts_at')::timestamptz, starts_at), image = coalesce(nullif(p_event->>'image', ''), image)
  where slug = v_slug;
  perform public._log(v_org, v_slug, 'event.edit', v_before, (select to_jsonb(e) - 'details' - 'seat_map' from public.events e where slug = v_slug));
  return json_build_object('ok', true);
exception when others then
  return json_build_object('error', 'invalid', 'message', sqlerrm);
end $$;

create or replace function public.org_delete_event(p_token text, p_slug text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token); v_before jsonb;
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  select to_jsonb(e) - 'details' - 'seat_map' into v_before from public.events e where slug = p_slug and organiser_id = v_org;
  if v_before is null then return json_build_object('error', 'invalid', 'message', 'only Brittix can delete this event'); end if;
  if exists (select 1 from public.bookings where event_slug = p_slug and status = 'confirmed') then
    return json_build_object('error', 'invalid', 'message', 'this event has bookings, so it can''t be deleted. Set it to Hidden instead');
  end if;
  delete from public.events where slug = p_slug and organiser_id = v_org;
  perform public._log(v_org, p_slug, 'event.delete', v_before, null);
  return json_build_object('ok', true);
end $$;

/* ---------- log account changes too ---------- */
create or replace function public.admin_set_organiser(p_pin text, p_id uuid, p_status text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin); v_before text;
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  if p_status not in ('pending', 'approved', 'blocked') then return json_build_object('error', 'invalid'); end if;
  select status into v_before from public.organisers where id = p_id;
  update public.organisers set status = p_status where id = p_id;
  if p_status <> 'approved' then delete from public.org_sessions where organiser_id = p_id; end if;
  perform public._log(null, null, 'account.' || p_status, jsonb_build_object('login', (select email from public.organisers where id = p_id), 'status', v_before), jsonb_build_object('status', p_status));
  return json_build_object('ok', true);
end $$;

create or replace function public.admin_delete_organiser(p_pin text, p_id uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin); v_login text;
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  select email into v_login from public.organisers where id = p_id;
  update public.events set on_sale = false where organiser_id = p_id;
  delete from public.organisers where id = p_id; -- sessions and event access go with it
  perform public._log(null, null, 'account.delete', jsonb_build_object('login', v_login), null);
  return json_build_object('ok', true);
end $$;

/* ---------- grants ---------- */
revoke all on function public._all_perms(), public._preset(text), public._org_perms(uuid, text), public._org_has(uuid, text, text),
  public._log(uuid, text, text, jsonb, jsonb), public._seat_rows(text, timestamptz, boolean) from public, anon, authenticated;
revoke all on function public.admin_cancel_booking(text, text), public.admin_set_access(text, uuid, text, text[]), public.admin_activity(text, text) from public;
grant execute on function public.admin_cancel_booking(text, text), public.admin_set_access(text, uuid, text, text[]), public.admin_activity(text, text) to anon, authenticated;
insert into public.events (slug, title, subtitle, category, city, venue, address, starts_at, seating, price_pence, capacity, organiser, description, image, on_sale, builtin, details) values
('magic-star-night-2027', 'Magic Star Night', 'Family Entertainment Show', 'Concerts', 'Plymouth', 'Plymouth Marjon University Hall', 'Plymouth Marjon University, Plymouth PL6 8BH', '2027-01-10T16:00:00Z', 'reserved', 1500, 187, 'Devon Star Limited', 'Devon Star Limited, in association with Mallu S Wheels UK, presents a family entertainment show: the magic of Magician Samraj, playback singer Anwar Sadath and Idea Star Singer winner Soniya, with music, dance and magic on one stage.', '/events/magic-star-night/poster-sky.jpg', true, true, '{"slug":"magic-star-night-2027","title":"Magic Star Night","subtitle":"Family Entertainment Show","category":"Concerts","city":"Plymouth","venue":"Plymouth Marjon University Hall","address":"Plymouth Marjon University, Plymouth PL6 8BH","startsAt":"2027-01-10T16:00:00Z","cover":"/events/magic-star-night/poster-sky.jpg","thumb":"/events/magic-star-night/cover.jpg","coverAspect":0.75,"gallery":[],"host":{"name":"Devon Star Limited","avatar":"/events/magic-star-night/samraj.jpg","verified":true},"description":"Devon Star Limited, in association with Mallu S Wheels UK, presents a family entertainment show: the magic of Magician Samraj, playback singer Anwar Sadath and Idea Star Singer winner Soniya, with music, dance and magic on one stage.","about":[{"p":"One night. Endless wonders. Unforgettable memories."},{"p":"Plymouth, get ready for an extraordinary night of magic, music and entertainment. Devon Star Limited, in association with Mallu S Wheels UK, presents Magic Star Night 2027, a celebration bringing together spectacular magic, live music, dance and entertainment under one roof."},{"p":"Get ready for an unforgettable evening where imagination meets entertainment, with an exciting line-up of talented performers and spectacular experiences for the whole family."},{"h":"The line-up"},{"li":["Samraj, the master of illusions","Anwar Sadath, playback singer","Soniya, Idea Star Singer winner"]}],"tags":["Family","Magic","Live Music","Dance","Malayali"],"lineup":[{"name":"Magician Samraj","role":"Magician","photo":"/events/magic-star-night/lineup-samraj.jpg"},{"name":"Anwar Sadath","role":"Playback singer","photo":"/events/magic-star-night/lineup-anwar.jpg"},{"name":"Soniya","role":"Idea Star Singer winner","photo":"/events/magic-star-night/lineup-soniya.jpg"}],"joined":320,"ageRule":"All ages · Child tickets 5 to 12","accessibility":[],"seating":"reserved","featured":true,"onSale":true,"singleShow":true,"seatPlan":"quad","agePricing":true,"tiers":[{"id":"vip","name":"VIP","pricePence":3000,"note":"Front row AA, by the stage","remaining":7},{"id":"adult","name":"Adults","pricePence":2000,"note":"13 years and above","remaining":90},{"id":"child","name":"Child","pricePence":1500,"note":"5 to 12 years","remaining":90}],"contact":["07458 320740","07770 647101"],"offers":[{"title":"Child tickets £15","note":"Ages 5 to 12 · £5 less than an adult ticket"},{"title":"No booking fees","note":"The price you see is the price you pay"},{"title":"VIP row for £30","note":"Row AA, right in front of the stage"}],"terms":"Each ticket admits one. Child tickets are for ages 5 to 12; adult tickets for 13 and above."}'::jsonb),
('winter-music-festival-2026', 'Winter Music Festival', '2026 Edition', 'Festivals', 'London', 'Roundhouse', 'Chalk Farm Rd, London NW1 8EH', '2026-12-19T18:00:00Z', 'reserved', 4200, 172, 'Celiarn', 'A cozy, pressure-free night with great music and easygoing vibes. Meet new people, enjoy genuine moments 🤘 and let conversations flow naturally 🌿 A bright city hangout made for connection, comfort, and good energy ⚡', '/photos/party-festival.jpg', false, true, '{"slug":"winter-music-festival-2026","title":"Winter Music Festival","subtitle":"2026 Edition","category":"Festivals","city":"London","venue":"Roundhouse","address":"Chalk Farm Rd, London NW1 8EH","startsAt":"2026-12-19T18:00:00Z","doors":"17:30","cover":"/photos/party-festival.jpg","gallery":["/photos/party-daytime.jpg","/photos/party-club.jpg","/photos/party-balloons.jpg","/photos/party-warehouse.jpg"],"host":{"name":"Celiarn","avatar":"/people/person-4.jpg","verified":true},"description":"A cozy, pressure-free night with great music and easygoing vibes. Meet new people, enjoy genuine moments 🤘 and let conversations flow naturally 🌿 A bright city hangout made for connection, comfort, and good energy ⚡","tags":["Gathering","Social","Night Out","Live Music"],"lineup":[{"name":"DJ Kalo","photo":"/people/person-7.jpg"},{"name":"Rafi Sax","photo":"/people/person-8.jpg"},{"name":"Nova b2b Iri","photo":"/people/person-6.jpg"}],"joined":150,"ageRule":"18+ · ID required","accessibility":["Step-free access","Accessible toilets","Companion seats"],"seating":"reserved","tiers":[{"id":"royal","name":"Royal Circle","pricePence":9900,"remaining":24},{"id":"stalls","name":"Stalls","pricePence":6500,"remaining":88},{"id":"balcony","name":"Balcony","pricePence":4200,"remaining":60}],"terms":"Tickets are non-transferable. Full refund if the event is cancelled or postponed and you can''t attend the new date."}'::jsonb),
('malayalam-nights-manchester', 'Malayalam Nights', 'Live in Manchester', 'Concerts', 'Manchester', 'Albert Hall', '27 Peter St, Manchester M2 5QR', '2027-01-23T19:00:00Z', 'reserved', 2200, 210, 'Kerala Arts UK', 'An evening of Malayalam film classics and new indie sounds, made happen by 200+ community requests. Families welcome in the stalls.', '/photos/party-warehouse.jpg', false, true, '{"slug":"malayalam-nights-manchester","title":"Malayalam Nights","subtitle":"Live in Manchester","category":"Concerts","city":"Manchester","venue":"Albert Hall","address":"27 Peter St, Manchester M2 5QR","startsAt":"2027-01-23T19:00:00Z","doors":"18:15","cover":"/photos/party-warehouse.jpg","gallery":["/photos/party-kitchen.jpg","/photos/party-arena.jpg","/photos/party-club.jpg"],"host":{"name":"Kerala Arts UK","avatar":"/people/person-3.jpg","verified":true},"description":"An evening of Malayalam film classics and new indie sounds, made happen by 200+ community requests. Families welcome in the stalls.","tags":["Community","Malayali","Live Music"],"joined":212,"ageRule":"All ages · Under 14s with an adult","accessibility":["Step-free access","Hearing loop"],"seating":"reserved","tiers":[{"id":"royal","name":"Premium","pricePence":5500,"remaining":30},{"id":"stalls","name":"Stalls","pricePence":3500,"remaining":110},{"id":"balcony","name":"Balcony","pricePence":2200,"remaining":70}],"terms":"Refunds available up to 7 days before the event."}'::jsonb),
('after-dark-dj-sessions', 'After Dark', 'DJ Sessions', 'Nightlife', 'Bristol', 'Motion', '74-78 Avon St, Bristol BS2 0PX', '2026-12-12T22:00:00Z', 'general', 1200, 220, 'Low Frequency', 'Six hours of house and garage across two rooms. No phones on the dancefloor, just the music.', '/photos/real-dj.jpg', false, true, '{"slug":"after-dark-dj-sessions","title":"After Dark","subtitle":"DJ Sessions","category":"Nightlife","city":"Bristol","venue":"Motion","address":"74-78 Avon St, Bristol BS2 0PX","startsAt":"2026-12-12T22:00:00Z","cover":"/photos/real-dj.jpg","gallery":["/photos/party-club.jpg","/photos/party-rooftop.jpg"],"host":{"name":"Low Frequency","avatar":"/people/person-5.jpg","verified":true},"description":"Six hours of house and garage across two rooms. No phones on the dancefloor, just the music.","tags":["Nightlife","House","Garage"],"lineup":[{"name":"Low Freq","photo":"/people/person-4.jpg"},{"name":"Mira K","photo":"/people/person-1.jpg"}],"joined":480,"ageRule":"18+ · ID required","accessibility":["Step-free access"],"seating":"general","tiers":[{"id":"early","name":"Early bird","pricePence":1500,"remaining":0,"note":"Sold out"},{"id":"ga","name":"General admission","pricePence":2200,"remaining":140},{"id":"late","name":"After 1am","pricePence":1200,"remaining":80}],"terms":"No re-entry. Refunds only if the event is cancelled."}'::jsonb),
('laugh-lines-comedy', 'Laugh Lines', 'Stand-up Showcase', 'Comedy', 'Edinburgh', 'The Stand', '5 York Pl, Edinburgh EH1 3EB', '2026-12-05T20:00:00Z', 'general', 1400, 36, 'Stand Up North', 'Five fresh comics, one host, zero heckling (okay, maybe a bit).', '/photos/party-livingroom.jpg', false, true, '{"slug":"laugh-lines-comedy","title":"Laugh Lines","subtitle":"Stand-up Showcase","category":"Comedy","city":"Edinburgh","venue":"The Stand","address":"5 York Pl, Edinburgh EH1 3EB","startsAt":"2026-12-05T20:00:00Z","cover":"/photos/party-livingroom.jpg","gallery":["/photos/party-getready.jpg"],"host":{"name":"Stand Up North","avatar":"/people/person-1.jpg","verified":true},"description":"Five fresh comics, one host, zero heckling (okay, maybe a bit).","tags":["Comedy","Night Out"],"joined":64,"ageRule":"16+","accessibility":["Accessible toilets"],"seating":"general","tiers":[{"id":"ga","name":"General admission","pricePence":1400,"remaining":36}],"terms":"Refunds up to 48 hours before showtime."}'::jsonb),
('midnight-screening-classics', 'Midnight Classics', 'Cult Cinema Night', 'Cinema', 'Leeds', 'Hyde Park Picture House', '73 Brudenell Rd, Leeds LS6 1JD', '2026-12-13T23:30:00Z', 'reserved', 800, 90, 'Reel North', 'A double bill of cult classics on 35mm, with popcorn and a pre-show quiz.', '/photos/party-staircase.jpg', false, true, '{"slug":"midnight-screening-classics","title":"Midnight Classics","subtitle":"Cult Cinema Night","category":"Cinema","city":"Leeds","venue":"Hyde Park Picture House","address":"73 Brudenell Rd, Leeds LS6 1JD","startsAt":"2026-12-13T23:30:00Z","cover":"/photos/party-staircase.jpg","gallery":["/photos/party-staircase.jpg"],"host":{"name":"Reel North","avatar":"/people/person-6.jpg","verified":false},"description":"A double bill of cult classics on 35mm, with popcorn and a pre-show quiz.","tags":["Cinema","Late Night"],"joined":38,"ageRule":"15+","accessibility":["Wheelchair spaces","Subtitled"],"seating":"reserved","tiers":[{"id":"royal","name":"Recliner","pricePence":1800,"remaining":10},{"id":"stalls","name":"Classic","pricePence":1100,"remaining":60},{"id":"balcony","name":"Front rows","pricePence":800,"remaining":20}],"terms":"Refunds up to 24 hours before showtime."}'::jsonb),
('street-food-social', 'Street Food Social', 'Winter Market', 'Food', 'Birmingham', 'Digbeth Dining Club', 'Lower Trinity St, Birmingham B9 4AG', '2026-12-06T17:00:00Z', 'general', 0, 400, 'Digbeth Eats', 'Twelve traders, two DJs and heaters everywhere. Free entry. Pay as you eat.', '/photos/real-market.jpg', false, true, '{"slug":"street-food-social","title":"Street Food Social","subtitle":"Winter Market","category":"Food","city":"Birmingham","venue":"Digbeth Dining Club","address":"Lower Trinity St, Birmingham B9 4AG","startsAt":"2026-12-06T17:00:00Z","cover":"/photos/real-market.jpg","gallery":["/photos/party-kitchen.jpg"],"host":{"name":"Digbeth Eats","avatar":"/people/person-2.jpg","verified":true},"description":"Twelve traders, two DJs and heaters everywhere. Free entry. Pay as you eat.","tags":["Food","Free","Social"],"joined":900,"ageRule":"All ages","accessibility":["Step-free access"],"seating":"general","tiers":[{"id":"free","name":"Free entry","pricePence":0,"remaining":400}],"terms":"Free registration. Entry subject to capacity."}'::jsonb)
on conflict (slug) do nothing;

-- The Magic Star Night login was made to run that whole programme
update public.organiser_events set perms = public._preset('full') where slug = 'magic-star-night-2027'
  and organiser_id = (select id from public.organisers where email = '1122');
