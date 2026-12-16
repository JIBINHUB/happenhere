-- One login for organisers: an organiser who logs in (on Profile or the dashboard) gets a profile account linked
-- to their organiser account, made the first time. Their tickets, saved things and profile then sync like any
-- customer's. The linked profile account has no password of its own: it is only reached through the organiser login.

alter table public.members add column if not exists organiser_id uuid unique references public.organisers(id) on delete cascade;

create or replace function public.member_via_org(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare o public.organisers; m public.members; v_user text; v_email text; n int := 0;
begin
  select org.* into o from public.org_sessions s join public.organisers org on org.id = s.organiser_id
  where s.token_hash = public._token_hash(p_token) and s.expires_at > now();
  if o.id is null or o.status = 'blocked' then return json_build_object('error', 'session'); end if;

  select * into m from public.members where organiser_id = o.id;
  if m.id is null then
    -- username from the login (letters, numbers, dots, underscores), at least 3 characters, made unique
    v_user := left(regexp_replace(split_part(o.email, '@', 1), '[^a-z0-9._]', '', 'g'), 24);
    if length(v_user) < 3 then v_user := v_user || 'org'; end if;
    while exists (select 1 from public.members where username = case when n = 0 then v_user else v_user || n::text end) loop
      n := n + 1;
    end loop;
    if n > 0 then v_user := v_user || n::text; end if;
    v_email := case when o.email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and not exists (select 1 from public.members where email = o.email)
                    then o.email else 'org-' || o.id::text || '@organisers.brittix' end;
    insert into public.members (email, username, name, pw_hash, organiser_id)
    values (v_email, v_user, o.name, extensions.crypt(encode(extensions.gen_random_bytes(24), 'hex'), extensions.gen_salt('bf', 10)), o.id)
    returning * into m;
  end if;
  return json_build_object('token', public._member_session(m.id), 'member', public._member_public(m));
end $$;

revoke all on function public.member_via_org(text) from public;
grant execute on function public.member_via_org(text) to anon, authenticated;
create or replace function public._member_public(m public.members) returns json
language sql stable set search_path = '' as $$
  select json_build_object('id', m.id, 'name', m.name, 'username', m.username, 'email', case when m.organiser_id is null then m.email else '' end,
    'created_at', m.created_at, 'organiser', m.organiser_id is not null);
$$;
revoke all on function public._member_public(public.members) from public, anon, authenticated;
