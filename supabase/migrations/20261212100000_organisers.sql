-- Organiser accounts: each organiser signs up with email + password, the owner approves them in /jibin,
-- and then they manage only their own events, seats and customers at /organise/dashboard.
-- Passwords are stored as bcrypt hashes; login tokens are stored only as SHA-256 hashes.

create table if not exists public.organisers (
  id         uuid primary key default gen_random_uuid(),
  email      text not null unique check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  name       text not null check (length(trim(name)) between 1 and 120),
  company    text not null default '',
  phone      text not null default '',
  pw_hash    text not null,
  status     text not null default 'pending' check (status in ('pending', 'approved', 'blocked')),
  created_at timestamptz not null default now()
);
create table if not exists public.org_sessions (
  token_hash   text primary key,
  organiser_id uuid not null references public.organisers(id) on delete cascade,
  expires_at   timestamptz not null
);
create table if not exists public.org_attempts (email text not null, at timestamptz not null default now(), ok boolean not null);
alter table public.organisers enable row level security;
alter table public.org_sessions enable row level security;
alter table public.org_attempts enable row level security;
revoke all on public.organisers, public.org_sessions, public.org_attempts from anon, authenticated;

alter table public.events add column if not exists organiser_id uuid references public.organisers(id) on delete set null;
create index if not exists events_organiser_idx on public.events (organiser_id);

/* ---------- shared internals (not callable from the website) ---------- */

create or replace function public._token_hash(p_token text) returns text
language sql immutable set search_path = '' as $$
  select encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex');
$$;

-- The organiser behind a login token, only if their account is approved
create or replace function public._org_id(p_token text) returns uuid
language sql stable security definer set search_path = '' as $$
  select s.organiser_id from public.org_sessions s join public.organisers o on o.id = s.organiser_id
  where s.token_hash = public._token_hash(p_token) and s.expires_at > now() and o.status = 'approved';
$$;

create or replace function public._new_session(p_org uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v_token text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  delete from public.org_sessions where expires_at < now();
  insert into public.org_sessions (token_hash, organiser_id, expires_at) values (public._token_hash(v_token), p_org, now() + interval '30 days');
  return v_token;
end $$;

create or replace function public._org_public(o public.organisers) returns json
language sql stable set search_path = '' as $$
  select json_build_object('id', o.id, 'name', o.name, 'company', o.company, 'email', o.email, 'phone', o.phone, 'status', o.status, 'created_at', o.created_at);
$$;

-- Insert or update an event. p_org null = the owner (who may edit any event and keeps its organiser);
-- otherwise the organiser may only create new slugs or edit events they own.
create or replace function public._upsert_event(p_event json, p_org uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare v_owner uuid; v_exists boolean;
begin
  select true, organiser_id into v_exists, v_owner from public.events where slug = p_event->>'slug';
  if v_exists and p_org is not null and v_owner is distinct from p_org then
    return json_build_object('error', 'invalid', 'message', 'that event name is already taken, please change the title');
  end if;
  insert into public.events (slug, title, subtitle, category, city, venue, address, starts_at, seating, price_pence, vip_price_pence, capacity, organiser, description, image, on_sale, organiser_id)
  values (
    p_event->>'slug', p_event->>'title', coalesce(p_event->>'subtitle', ''), coalesce(p_event->>'category', 'Music'),
    p_event->>'city', p_event->>'venue', coalesce(p_event->>'address', ''), (p_event->>'starts_at')::timestamptz,
    coalesce(p_event->>'seating', 'reserved'), (p_event->>'price_pence')::int, nullif(p_event->>'vip_price_pence', '')::int,
    coalesce((p_event->>'capacity')::int, 100), coalesce(nullif(p_event->>'organiser', ''), 'Brittix'),
    coalesce(p_event->>'description', ''), coalesce(p_event->>'image', ''), coalesce((p_event->>'on_sale')::boolean, false), p_org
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

create or replace function public._seat_rows(p_slug text, p_perf timestamptz) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('seats', coalesce((
    select json_agg(json_build_object(
      'seat_id', s.seat_id, 'status', s.status, 'owner_open', s.owner_open, 'booking_ref', s.booking_ref,
      'held_until', s.held_until, 'name', b.name, 'email', b.email))
    from public.seat_status s left join public.bookings b on b.ref = s.booking_ref
    where s.event_slug = p_slug and s.performance = p_perf), '[]'));
$$;

-- p_state: 'sold' (marked sold by hand), 'open' (bookable, overrides the venue plan) or 'reset' (back to the plan)
create or replace function public._set_seats(p_slug text, p_perf timestamptz, p_seats text[], p_state text) returns json
language plpgsql security definer set search_path = '' as $$
begin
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

/* ---------- owner functions, now sharing the internals ---------- */

create or replace function public.admin_overview(p_pin text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  return json_build_object(
    'events', coalesce((select json_agg(e order by e.starts_at) from public.events e), '[]'),
    'bookings', coalesce((select json_agg(b order by b.created_at desc) from public.bookings b), '[]'),
    'organisers', coalesce((select json_agg(public._org_public(o) order by o.created_at desc) from public.organisers o), '[]')
  );
end $$;

create or replace function public.admin_save_event(p_pin text, p_event json) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  return public._upsert_event(p_event, null);
end $$;

create or replace function public.admin_seats(p_pin text, p_slug text, p_perf timestamptz) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  return public._seat_rows(p_slug, p_perf);
end $$;

create or replace function public.admin_set_seats(p_pin text, p_slug text, p_perf timestamptz, p_seats text[], p_state text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  return public._set_seats(p_slug, p_perf, p_seats, p_state);
end $$;

-- Approve, block or unblock an organiser. Blocking also signs them out.
create or replace function public.admin_set_organiser(p_pin text, p_id uuid, p_status text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  if p_status not in ('pending', 'approved', 'blocked') then return json_build_object('error', 'invalid'); end if;
  update public.organisers set status = p_status where id = p_id;
  if p_status = 'blocked' then delete from public.org_sessions where organiser_id = p_id; end if;
  return json_build_object('ok', true);
end $$;

-- For organisers who forgot their password (there is no email reset yet)
create or replace function public.admin_reset_password(p_pin text, p_id uuid, p_password text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  if length(coalesce(p_password, '')) < 8 then return json_build_object('error', 'invalid', 'message', 'the password needs at least 8 characters'); end if;
  update public.organisers set pw_hash = extensions.crypt(p_password, extensions.gen_salt('bf', 10)) where id = p_id;
  delete from public.org_sessions where organiser_id = p_id;
  return json_build_object('ok', true);
end $$;

/* ---------- organiser sign-up and login ---------- */

create or replace function public.org_signup(p_name text, p_company text, p_email text, p_phone text, p_password text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_email text := lower(trim(coalesce(p_email, ''))); v_id uuid;
begin
  if length(coalesce(p_password, '')) < 8 then return json_build_object('error', 'invalid', 'message', 'the password needs at least 8 characters'); end if;
  if length(trim(coalesce(p_name, ''))) = 0 then return json_build_object('error', 'invalid', 'message', 'add your name'); end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return json_build_object('error', 'invalid', 'message', 'that email address doesn''t look right'); end if;
  -- Slow down mass sign-ups: at most 20 new accounts an hour across the site
  if (select count(*) from public.organisers where created_at > now() - interval '1 hour') >= 20 then
    return json_build_object('error', 'locked');
  end if;
  if exists (select 1 from public.organisers where email = v_email) then return json_build_object('error', 'taken'); end if;
  insert into public.organisers (email, name, company, phone, pw_hash)
  values (v_email, trim(p_name), trim(coalesce(p_company, '')), trim(coalesce(p_phone, '')), extensions.crypt(p_password, extensions.gen_salt('bf', 10)))
  returning id into v_id;
  return json_build_object('token', public._new_session(v_id), 'organiser', (select public._org_public(o) from public.organisers o where o.id = v_id));
end $$;

-- Locked after 10 wrong passwords for one email in 15 minutes. Never raises, so failed tries are recorded.
create or replace function public.org_login(p_email text, p_password text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_email text := lower(trim(coalesce(p_email, ''))); o public.organisers;
begin
  if (select count(*) from public.org_attempts where email = v_email and not ok and at > now() - interval '15 minutes') >= 10 then
    return json_build_object('error', 'locked');
  end if;
  select * into o from public.organisers where email = v_email;
  if o.id is null or extensions.crypt(coalesce(p_password, ''), o.pw_hash) <> o.pw_hash then
    insert into public.org_attempts (email, ok) values (v_email, false);
    return json_build_object('error', 'password');
  end if;
  delete from public.org_attempts where email = v_email or at < now() - interval '1 day';
  if o.status = 'blocked' then return json_build_object('error', 'blocked'); end if;
  return json_build_object('token', public._new_session(o.id), 'organiser', public._org_public(o));
end $$;

create or replace function public.org_logout(p_token text) returns json
language sql security definer set search_path = '' as $$
  delete from public.org_sessions where token_hash = public._token_hash(p_token);
  select json_build_object('ok', true);
$$;

-- Who is logged in (works while the account is still waiting for approval)
create or replace function public.org_me(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare o public.organisers;
begin
  select org.* into o from public.org_sessions s join public.organisers org on org.id = s.organiser_id
  where s.token_hash = public._token_hash(p_token) and s.expires_at > now();
  if o.id is null or o.status = 'blocked' then return json_build_object('error', 'session'); end if;
  return json_build_object('organiser', public._org_public(o));
end $$;

/* ---------- organiser dashboard: only their own events ---------- */

create or replace function public.org_overview(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token);
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  return json_build_object(
    'events', coalesce((select json_agg(e order by e.starts_at) from public.events e where e.organiser_id = v_org), '[]'),
    'bookings', coalesce((select json_agg(b order by b.created_at desc) from public.bookings b
                          where b.event_slug in (select slug from public.events where organiser_id = v_org)), '[]')
  );
end $$;

create or replace function public.org_save_event(p_token text, p_event json) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token);
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  return public._upsert_event(p_event, v_org);
end $$;

create or replace function public.org_delete_event(p_token text, p_slug text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token);
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  delete from public.events where slug = p_slug and organiser_id = v_org;
  return json_build_object('ok', true);
end $$;

create or replace function public.org_seats(p_token text, p_slug text, p_perf timestamptz) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token);
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  if not exists (select 1 from public.events where slug = p_slug and organiser_id = v_org) then return json_build_object('error', 'invalid'); end if;
  return public._seat_rows(p_slug, p_perf);
end $$;

create or replace function public.org_set_seats(p_token text, p_slug text, p_perf timestamptz, p_seats text[], p_state text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token);
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  if not exists (select 1 from public.events where slug = p_slug and organiser_id = v_org) then return json_build_object('error', 'invalid'); end if;
  return public._set_seats(p_slug, p_perf, p_seats, p_state);
end $$;

/* ---------- public: hide events of organisers who aren't approved ---------- */

create or replace function public.public_events() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object(
    'slug', e.slug, 'title', e.title, 'subtitle', e.subtitle, 'category', e.category, 'city', e.city, 'venue', e.venue,
    'address', e.address, 'starts_at', e.starts_at, 'seating', e.seating, 'price_pence', e.price_pence,
    'vip_price_pence', e.vip_price_pence, 'capacity', e.capacity, 'organiser', e.organiser,
    'description', e.description, 'image', e.image) order by e.starts_at), '[]')
  from public.events e left join public.organisers o on o.id = e.organiser_id
  where e.on_sale and (e.organiser_id is null or o.status = 'approved');
$$;

/* ---------- permissions ---------- */

revoke all on function public._token_hash(text), public._org_id(text), public._new_session(uuid), public._org_public(public.organisers),
  public._upsert_event(json, uuid), public._seat_rows(text, timestamptz), public._set_seats(text, timestamptz, text[], text)
  from public, anon, authenticated;

revoke all on function public.admin_set_organiser(text, uuid, text), public.admin_reset_password(text, uuid, text),
  public.org_signup(text, text, text, text, text), public.org_login(text, text), public.org_logout(text), public.org_me(text),
  public.org_overview(text), public.org_save_event(text, json), public.org_delete_event(text, text),
  public.org_seats(text, text, timestamptz), public.org_set_seats(text, text, timestamptz, text[], text) from public;
grant execute on function public.admin_set_organiser(text, uuid, text), public.admin_reset_password(text, uuid, text),
  public.org_signup(text, text, text, text, text), public.org_login(text, text), public.org_logout(text), public.org_me(text),
  public.org_overview(text), public.org_save_event(text, json), public.org_delete_event(text, text),
  public.org_seats(text, text, timestamptz), public.org_set_seats(text, text, timestamptz, text[], text) to anon, authenticated;
