-- Logins the owner creates (a login ID instead of an email is allowed for these), and access for an
-- organiser to events built into the website (such as Magic Star Night) so they can manage its seats and customers.

alter table public.organisers drop constraint if exists organisers_email_check;
alter table public.organisers add constraint organisers_email_check
  check (email = lower(email) and (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or email ~ '^[a-z0-9._-]{3,40}$'));

create table if not exists public.organiser_events (
  organiser_id uuid not null references public.organisers(id) on delete cascade,
  slug         text not null,
  primary key (organiser_id, slug)
);
alter table public.organiser_events enable row level security;
revoke all on public.organiser_events from anon, authenticated;

-- An organiser may manage an event they made, or a built-in event the owner gave them
create or replace function public._org_can(p_org uuid, p_slug text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.events where slug = p_slug and organiser_id = p_org)
      or exists (select 1 from public.organiser_events where slug = p_slug and organiser_id = p_org);
$$;

create or replace function public.org_overview(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token);
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  return json_build_object(
    'events', coalesce((select json_agg(e order by e.starts_at) from public.events e where e.organiser_id = v_org), '[]'),
    'granted', coalesce((select json_agg(g.slug order by g.slug) from public.organiser_events g where g.organiser_id = v_org), '[]'),
    'bookings', coalesce((select json_agg(b order by b.created_at desc) from public.bookings b where public._org_can(v_org, b.event_slug)), '[]')
  );
end $$;

create or replace function public.org_seats(p_token text, p_slug text, p_perf timestamptz) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token);
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  if not public._org_can(v_org, p_slug) then return json_build_object('error', 'invalid'); end if;
  return public._seat_rows(p_slug, p_perf);
end $$;

create or replace function public.org_set_seats(p_token text, p_slug text, p_perf timestamptz, p_seats text[], p_state text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token);
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  if not public._org_can(v_org, p_slug) then return json_build_object('error', 'invalid'); end if;
  return public._set_seats(p_slug, p_perf, p_seats, p_state);
end $$;

create or replace function public.admin_overview(p_pin text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  return json_build_object(
    'events', coalesce((select json_agg(e order by e.starts_at) from public.events e), '[]'),
    'bookings', coalesce((select json_agg(b order by b.created_at desc) from public.bookings b), '[]'),
    'organisers', coalesce((select json_agg(public._org_public(o) order by o.created_at desc) from public.organisers o), '[]'),
    'grants', coalesce((select json_agg(json_build_object('organiser_id', organiser_id, 'slug', slug)) from public.organiser_events), '[]')
  );
end $$;

-- The owner makes a ready-to-use login (approved straight away). p_login is an email or a login ID.
create or replace function public.admin_create_organiser(p_pin text, p_login text, p_name text, p_company text, p_password text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin); v_login text := lower(trim(coalesce(p_login, ''))); v_id uuid;
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  if length(coalesce(p_password, '')) < 4 then return json_build_object('error', 'invalid', 'message', 'the password needs at least 4 characters'); end if;
  if length(trim(coalesce(p_name, ''))) = 0 then return json_build_object('error', 'invalid', 'message', 'add a name'); end if;
  if v_login !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and v_login !~ '^[a-z0-9._-]{3,40}$' then
    return json_build_object('error', 'invalid', 'message', 'the login must be an email or at least 3 letters or numbers');
  end if;
  if exists (select 1 from public.organisers where email = v_login) then return json_build_object('error', 'taken'); end if;
  insert into public.organisers (email, name, company, pw_hash, status)
  values (v_login, trim(p_name), trim(coalesce(p_company, '')), extensions.crypt(p_password, extensions.gen_salt('bf', 10)), 'approved')
  returning id into v_id;
  return json_build_object('ok', true, 'id', v_id);
end $$;

create or replace function public.admin_grant_event(p_pin text, p_id uuid, p_slug text, p_on boolean) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  if p_on then
    insert into public.organiser_events (organiser_id, slug) values (p_id, p_slug) on conflict do nothing;
  else
    delete from public.organiser_events where organiser_id = p_id and slug = p_slug;
  end if;
  return json_build_object('ok', true);
end $$;

-- Owner-set passwords may be short (the owner chooses); organisers' own sign-up still needs 8
create or replace function public.admin_reset_password(p_pin text, p_id uuid, p_password text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  if length(coalesce(p_password, '')) < 4 then return json_build_object('error', 'invalid', 'message', 'the password needs at least 4 characters'); end if;
  update public.organisers set pw_hash = extensions.crypt(p_password, extensions.gen_salt('bf', 10)) where id = p_id;
  delete from public.org_sessions where organiser_id = p_id;
  return json_build_object('ok', true);
end $$;

revoke all on function public._org_can(uuid, text) from public, anon, authenticated;
revoke all on function public.admin_create_organiser(text, text, text, text, text), public.admin_grant_event(text, uuid, text, boolean) from public;
grant execute on function public.admin_create_organiser(text, text, text, text, text), public.admin_grant_event(text, uuid, text, boolean) to anon, authenticated;

-- Delete an organiser account. Their own events are hidden from the website and kept (with their bookings) for the owner.
create or replace function public.admin_delete_organiser(p_pin text, p_id uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  update public.events set on_sale = false where organiser_id = p_id;
  delete from public.organisers where id = p_id; -- sessions and event access go with it
  return json_build_object('ok', true);
end $$;
revoke all on function public.admin_delete_organiser(text, uuid) from public;
grant execute on function public.admin_delete_organiser(text, uuid) to anon, authenticated;
