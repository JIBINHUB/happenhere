-- Customer accounts for the Profile page: sign up with email, name, username and password, then log in
-- with email or username. Same safety as organiser accounts: bcrypt password hashes, login tokens stored
-- only as SHA-256 hashes, lock after repeated wrong passwords, and a cap on sign-ups per hour.

create table if not exists public.members (
  id         uuid primary key default gen_random_uuid(),
  email      text not null unique check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  username   text not null unique check (username ~ '^[a-z0-9._]{3,30}$'),
  name       text not null check (length(trim(name)) between 1 and 80),
  pw_hash    text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.member_sessions (
  token_hash text primary key,
  member_id  uuid not null references public.members(id) on delete cascade,
  expires_at timestamptz not null
);
create table if not exists public.member_attempts (login text not null, at timestamptz not null default now(), ok boolean not null);
alter table public.members enable row level security;
alter table public.member_sessions enable row level security;
alter table public.member_attempts enable row level security;
revoke all on public.members, public.member_sessions, public.member_attempts from anon, authenticated;

create or replace function public._member_public(m public.members) returns json
language sql stable set search_path = '' as $$
  select json_build_object('id', m.id, 'name', m.name, 'username', m.username, 'email', m.email, 'created_at', m.created_at);
$$;

create or replace function public._member_session(p_member uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v_token text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  delete from public.member_sessions where expires_at < now();
  insert into public.member_sessions (token_hash, member_id, expires_at) values (public._token_hash(v_token), p_member, now() + interval '90 days');
  return v_token;
end $$;

create or replace function public.member_signup(p_name text, p_username text, p_email text, p_password text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_email text := lower(trim(coalesce(p_email, ''))); v_user text := lower(trim(coalesce(p_username, ''))); v_id uuid;
begin
  if length(coalesce(p_password, '')) < 8 then return json_build_object('error', 'invalid', 'message', 'the password needs at least 8 characters'); end if;
  if length(trim(coalesce(p_name, ''))) = 0 then return json_build_object('error', 'invalid', 'message', 'add your name'); end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return json_build_object('error', 'invalid', 'message', 'that email address doesn''t look right'); end if;
  if v_user !~ '^[a-z0-9._]{3,30}$' then return json_build_object('error', 'invalid', 'message', 'usernames are 3 to 30 letters, numbers, dots or underscores'); end if;
  if (select count(*) from public.members where created_at > now() - interval '1 hour') >= 60 then return json_build_object('error', 'locked'); end if;
  if exists (select 1 from public.members where email = v_email) then return json_build_object('error', 'taken', 'message', 'that email already has an account'); end if;
  if exists (select 1 from public.members where username = v_user) then return json_build_object('error', 'taken', 'message', 'that username is taken'); end if;
  insert into public.members (email, username, name, pw_hash)
  values (v_email, v_user, trim(p_name), extensions.crypt(p_password, extensions.gen_salt('bf', 10)))
  returning id into v_id;
  return json_build_object('token', public._member_session(v_id), 'member', (select public._member_public(m) from public.members m where m.id = v_id));
end $$;

-- Log in with email or username. Locked after 10 wrong passwords for one login in 15 minutes.
create or replace function public.member_login(p_login text, p_password text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_login text := lower(trim(coalesce(p_login, ''))); m public.members;
begin
  if (select count(*) from public.member_attempts where login = v_login and not ok and at > now() - interval '15 minutes') >= 10 then
    return json_build_object('error', 'locked');
  end if;
  select * into m from public.members where email = v_login or username = v_login;
  if m.id is null or extensions.crypt(coalesce(p_password, ''), m.pw_hash) <> m.pw_hash then
    insert into public.member_attempts (login, ok) values (v_login, false);
    return json_build_object('error', 'password');
  end if;
  delete from public.member_attempts where login = v_login or at < now() - interval '1 day';
  return json_build_object('token', public._member_session(m.id), 'member', public._member_public(m));
end $$;

create or replace function public.member_logout(p_token text) returns json
language sql security definer set search_path = '' as $$
  delete from public.member_sessions where token_hash = public._token_hash(p_token);
  select json_build_object('ok', true);
$$;

create or replace function public.member_me(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare m public.members;
begin
  select mm.* into m from public.member_sessions s join public.members mm on mm.id = s.member_id
  where s.token_hash = public._token_hash(p_token) and s.expires_at > now();
  if m.id is null then return json_build_object('error', 'session'); end if;
  return json_build_object('member', public._member_public(m));
end $$;

revoke all on function public._member_public(public.members), public._member_session(uuid) from public, anon, authenticated;
revoke all on function public.member_signup(text, text, text, text), public.member_login(text, text),
  public.member_logout(text), public.member_me(text) from public;
grant execute on function public.member_signup(text, text, text, text), public.member_login(text, text),
  public.member_logout(text), public.member_me(text) to anon, authenticated;
