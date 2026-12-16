-- Profile pictures: the picture file lives in Brittix storage (avatars/<id>.<ext>); the member row keeps its address.
alter table public.members add column if not exists avatar text;

create or replace function public._member_public(m public.members) returns json
language sql stable set search_path = '' as $$
  select json_build_object('id', m.id, 'name', m.name, 'username', m.username, 'email', case when m.organiser_id is null then m.email else '' end,
    'created_at', m.created_at, 'organiser', m.organiser_id is not null, 'avatar', m.avatar);
$$;
revoke all on function public._member_public(public.members) from public, anon, authenticated;

-- Set or clear (null) the logged-in member's picture. Returns the old address so its file can be removed.
create or replace function public.member_set_avatar(p_token text, p_url text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public._member_id(p_token); v_old text;
begin
  if v_id is null then return json_build_object('error', 'session'); end if;
  if p_url is not null and p_url !~ '^/img/avatars/[0-9a-f-]{36}\.(jpg|png|webp)$' then return json_build_object('error', 'invalid'); end if;
  select avatar into v_old from public.members where id = v_id;
  update public.members set avatar = p_url where id = v_id;
  return json_build_object('ok', true, 'old', v_old);
end $$;
revoke all on function public.member_set_avatar(text, text) from public;
grant execute on function public.member_set_avatar(text, text) to anon, authenticated;
