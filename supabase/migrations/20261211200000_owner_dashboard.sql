-- Owner dashboard (/jibin): PIN-protected functions for events, seats and customers.
-- The PIN itself is set separately (hashed with bcrypt) and is never stored in the code.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.admin_settings (id int primary key default 1 check (id = 1), pin_hash text not null);
create table if not exists public.admin_attempts (at timestamptz not null default now(), ok boolean not null);
alter table public.admin_settings enable row level security;
alter table public.admin_attempts enable row level security;
revoke all on public.admin_settings, public.admin_attempts from anon, authenticated;

-- Events made in the dashboard
create table if not exists public.events (
  slug            text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title           text not null,
  subtitle        text not null default '',
  category        text not null default 'Music',
  city            text not null,
  venue           text not null,
  address         text not null default '',
  starts_at       timestamptz not null,
  seating         text not null default 'reserved' check (seating in ('reserved', 'general')),
  price_pence     int  not null check (price_pence >= 0),
  vip_price_pence int  check (vip_price_pence >= 0),
  capacity        int  not null default 100 check (capacity between 1 and 100000),
  organiser       text not null default 'Brittix',
  description     text not null default '',
  image           text not null default '',
  on_sale         boolean not null default false,
  created_at      timestamptz not null default now()
);
alter table public.events enable row level security;
revoke all on public.events from anon, authenticated;

-- Seats the owner opened up: a row with owner_open and no status is bookable even if the venue plan says sold
alter table public.seat_status add column if not exists owner_open boolean not null default false;
alter table public.seat_status alter column status drop not null;
alter table public.seat_status drop constraint if exists seat_status_status_check;
alter table public.seat_status add constraint seat_status_status_check check (status is null or status in ('held', 'sold'));

-- 'ok', 'pin' (wrong) or 'locked' (10 wrong tries in 15 minutes). Never raises, so failed tries are recorded.
create or replace function public._admin_gate(p_pin text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_hash text;
begin
  if (select count(*) from public.admin_attempts where not ok and at > now() - interval '15 minutes') >= 10 then
    return 'locked';
  end if;
  select pin_hash into v_hash from public.admin_settings where id = 1;
  if v_hash is null or p_pin is null or extensions.crypt(p_pin, v_hash) <> v_hash then
    insert into public.admin_attempts (ok) values (false);
    return 'pin';
  end if;
  return 'ok';
end $$;
revoke all on function public._admin_gate(text) from public, anon, authenticated;

create or replace function public.admin_login(p_pin text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  delete from public.admin_attempts where at < now() - interval '1 day';
  return json_build_object('ok', true);
end $$;

-- Everything the dashboard shows: events, customers and seat changes
create or replace function public.admin_overview(p_pin text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  return json_build_object(
    'events', coalesce((select json_agg(e order by e.starts_at) from public.events e), '[]'),
    'bookings', coalesce((select json_agg(b order by b.created_at desc) from public.bookings b), '[]')
  );
end $$;

create or replace function public.admin_save_event(p_pin text, p_event json) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  insert into public.events (slug, title, subtitle, category, city, venue, address, starts_at, seating, price_pence, vip_price_pence, capacity, organiser, description, image, on_sale)
  values (
    p_event->>'slug', p_event->>'title', coalesce(p_event->>'subtitle', ''), coalesce(p_event->>'category', 'Music'),
    p_event->>'city', p_event->>'venue', coalesce(p_event->>'address', ''), (p_event->>'starts_at')::timestamptz,
    coalesce(p_event->>'seating', 'reserved'), (p_event->>'price_pence')::int, nullif(p_event->>'vip_price_pence', '')::int,
    coalesce((p_event->>'capacity')::int, 100), coalesce(nullif(p_event->>'organiser', ''), 'Brittix'),
    coalesce(p_event->>'description', ''), coalesce(p_event->>'image', ''), coalesce((p_event->>'on_sale')::boolean, false)
  )
  on conflict (slug) do update set
    title = excluded.title, subtitle = excluded.subtitle, category = excluded.category, city = excluded.city,
    venue = excluded.venue, address = excluded.address, starts_at = excluded.starts_at, seating = excluded.seating,
    price_pence = excluded.price_pence, vip_price_pence = excluded.vip_price_pence, capacity = excluded.capacity,
    organiser = excluded.organiser, description = excluded.description, image = excluded.image, on_sale = excluded.on_sale;
  return json_build_object('ok', true);
exception when others then
  return json_build_object('error', 'invalid', 'message', sqlerrm);
end $$;

create or replace function public.admin_delete_event(p_pin text, p_slug text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  delete from public.events where slug = p_slug;
  return json_build_object('ok', true);
end $$;

-- Seat changes for one performance, with who booked each seat
create or replace function public.admin_seats(p_pin text, p_slug text, p_perf timestamptz) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  return json_build_object('seats', coalesce((
    select json_agg(json_build_object(
      'seat_id', s.seat_id, 'status', s.status, 'owner_open', s.owner_open, 'booking_ref', s.booking_ref,
      'held_until', s.held_until, 'name', b.name, 'email', b.email))
    from public.seat_status s left join public.bookings b on b.ref = s.booking_ref
    where s.event_slug = p_slug and s.performance = p_perf), '[]'));
end $$;

-- p_state: 'sold' (owner marks sold), 'open' (bookable, overrides the venue plan) or 'reset' (back to the plan)
create or replace function public.admin_set_seats(p_pin text, p_slug text, p_perf timestamptz, p_seats text[], p_state text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  if p_state = 'sold' then
    insert into public.seat_status (event_slug, performance, seat_id, status, booking_ref, owner_open)
    select p_slug, p_perf, s, 'sold', 'OWNER', false from unnest(p_seats) s
    on conflict (event_slug, performance, seat_id) do update set status = 'sold', booking_ref = 'OWNER', hold_token = null, held_until = null, owner_open = false;
  elsif p_state = 'open' then
    insert into public.seat_status (event_slug, performance, seat_id, status, owner_open)
    select p_slug, p_perf, s, null, true from unnest(p_seats) s
    on conflict (event_slug, performance, seat_id) do update set status = null, booking_ref = null, hold_token = null, held_until = null, owner_open = true;
  elsif p_state = 'reset' then
    delete from public.seat_status where event_slug = p_slug and performance = p_perf and seat_id = any(p_seats);
  else
    return json_build_object('error', 'invalid');
  end if;
  return json_build_object('ok', true);
end $$;

-- Public: events the owner has put on sale (no private fields)
create or replace function public.public_events() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object(
    'slug', slug, 'title', title, 'subtitle', subtitle, 'category', category, 'city', city, 'venue', venue,
    'address', address, 'starts_at', starts_at, 'seating', seating, 'price_pence', price_pence,
    'vip_price_pence', vip_price_pence, 'capacity', capacity, 'organiser', organiser,
    'description', description, 'image', image) order by starts_at), '[]')
  from public.events where on_sale;
$$;

-- Public: seat changes for the seat map. 'sold' = sold or held by someone, 'open' = opened by the owner.
create or replace function public.seat_overrides(p_slug text, p_perf timestamptz)
returns table (seat_id text, state text) language sql stable security definer set search_path = '' as $$
  select s.seat_id,
    case when s.status = 'sold' or (s.status = 'held' and s.held_until > now()) then 'sold' else 'open' end
  from public.seat_status s
  where s.event_slug = p_slug and s.performance = p_perf
    and (s.status = 'sold' or (s.status = 'held' and s.held_until > now()) or s.owner_open);
$$;

create or replace function public.taken_seats(p_slug text, p_perf timestamptz)
returns setof text language sql stable security definer set search_path = '' as $$
  select seat_id from public.seat_status
  where event_slug = p_slug and performance = p_perf
    and (status = 'sold' or (status = 'held' and held_until > now()));
$$;

create or replace function public.hold_seats(p_slug text, p_perf timestamptz, p_seats text[], p_token uuid)
returns text[] language plpgsql security definer set search_path = '' as $$
declare v_taken text[]; v_n int;
begin
  if p_token is null or coalesce(array_length(p_seats, 1), 0) not between 1 and 10 then
    raise exception 'Choose between 1 and 10 seats';
  end if;
  -- Release expired holds and this visitor's earlier hold (owner-opened seats stay open)
  delete from public.seat_status
  where status = 'held' and (held_until <= now() or hold_token = p_token) and not owner_open;
  update public.seat_status set status = null, hold_token = null, held_until = null
  where status = 'held' and (held_until <= now() or hold_token = p_token) and owner_open;

  select array_agg(seat_id) into v_taken from public.seat_status
  where event_slug = p_slug and performance = p_perf and seat_id = any(p_seats) and status is not null;
  if v_taken is not null then return v_taken; end if;

  insert into public.seat_status (event_slug, performance, seat_id, status, hold_token, held_until)
  select p_slug, p_perf, s, 'held', p_token, now() + interval '8 minutes' from unnest(p_seats) s
  on conflict (event_slug, performance, seat_id) do update
    set status = 'held', hold_token = excluded.hold_token, held_until = excluded.held_until
    where public.seat_status.status is null;
  get diagnostics v_n = row_count;
  if v_n <> array_length(p_seats, 1) then raise exception using errcode = 'BX001'; end if;
  return '{}';
exception when unique_violation or sqlstate 'BX001' then
  return p_seats;
end $$;

revoke all on function public.admin_login(text), public.admin_overview(text), public.admin_save_event(text, json),
  public.admin_delete_event(text, text), public.admin_seats(text, text, timestamptz),
  public.admin_set_seats(text, text, timestamptz, text[], text), public.public_events(),
  public.seat_overrides(text, timestamptz) from public;
grant execute on function public.admin_login(text), public.admin_overview(text), public.admin_save_event(text, json),
  public.admin_delete_event(text, text), public.admin_seats(text, text, timestamptz),
  public.admin_set_seats(text, text, timestamptz, text[], text), public.public_events(),
  public.seat_overrides(text, timestamptz) to anon, authenticated;
