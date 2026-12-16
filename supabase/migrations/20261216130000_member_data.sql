-- Everything a logged-in customer keeps (tickets, saved events, follows, their party, profile, city) is stored
-- against their account, so it follows them to any device. Only reachable through these two functions, which
-- check the login token; only known keys are accepted and each value is capped at 256 KB.

create table if not exists public.member_data (
  member_id  uuid not null references public.members(id) on delete cascade,
  key        text not null,
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (member_id, key)
);
alter table public.member_data enable row level security;
revoke all on public.member_data from anon, authenticated;

create or replace function public._member_id(p_token text) returns uuid
language sql stable security definer set search_path = '' as $$
  select s.member_id from public.member_sessions s
  where s.token_hash = public._token_hash(p_token) and s.expires_at > now();
$$;

create or replace function public.member_data_get(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public._member_id(p_token);
begin
  if v_id is null then return json_build_object('error', 'session'); end if;
  return json_build_object('data', coalesce((select json_object_agg(key, value) from public.member_data where member_id = v_id), '{}'::json));
end $$;

-- p_value null removes the key
create or replace function public.member_data_put(p_token text, p_key text, p_value jsonb) returns json
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public._member_id(p_token);
begin
  if v_id is null then return json_build_object('error', 'session'); end if;
  if p_key !~ '^(bx\.(tickets|saved|follow|artists|profile|myParty|savedParties|hostId)|hh\.(story\.choices|city)|bx\.listed\.[A-Za-z0-9_-]+)$' or length(p_key) > 700 then
    return json_build_object('error', 'invalid', 'message', 'unknown key');
  end if;
  if p_value is null then
    delete from public.member_data where member_id = v_id and key = p_key;
    return json_build_object('ok', true);
  end if;
  if length(p_value::text) > 262144 then return json_build_object('error', 'invalid', 'message', 'too large'); end if;
  if (select count(*) from public.member_data where member_id = v_id) >= 200 and not exists (select 1 from public.member_data where member_id = v_id and key = p_key) then
    return json_build_object('error', 'invalid', 'message', 'too many keys');
  end if;
  insert into public.member_data (member_id, key, value, updated_at) values (v_id, p_key, p_value, now())
  on conflict (member_id, key) do update set value = excluded.value, updated_at = now();
  return json_build_object('ok', true);
end $$;

revoke all on function public._member_id(text) from public, anon, authenticated;
revoke all on function public.member_data_get(text), public.member_data_put(text, text, jsonb) from public;
grant execute on function public.member_data_get(text), public.member_data_put(text, text, jsonb) to anon, authenticated;
