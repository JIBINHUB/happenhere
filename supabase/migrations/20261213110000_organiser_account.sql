-- Organisers manage their own login: change password (current password needed) and log out on every device.

create or replace function public.org_change_password(p_token text, p_old text, p_new text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token); o public.organisers;
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  select * into o from public.organisers where id = v_org;
  if (select count(*) from public.org_attempts where email = o.email and not ok and at > now() - interval '15 minutes') >= 10 then
    return json_build_object('error', 'locked');
  end if;
  if extensions.crypt(coalesce(p_old, ''), o.pw_hash) <> o.pw_hash then
    insert into public.org_attempts (email, ok) values (o.email, false);
    return json_build_object('error', 'password');
  end if;
  if length(coalesce(p_new, '')) < 8 then return json_build_object('error', 'invalid', 'message', 'the new password needs at least 8 characters'); end if;
  update public.organisers set pw_hash = extensions.crypt(p_new, extensions.gen_salt('bf', 10)) where id = v_org;
  -- keep this device logged in, log out the rest
  delete from public.org_sessions where organiser_id = v_org and token_hash <> public._token_hash(p_token);
  perform public._log(v_org, null, 'account.password', null, null);
  return json_build_object('ok', true);
end $$;

create or replace function public.org_logout_all(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token);
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  delete from public.org_sessions where organiser_id = v_org;
  return json_build_object('ok', true);
end $$;

revoke all on function public.org_change_password(text, text, text), public.org_logout_all(text) from public;
grant execute on function public.org_change_password(text, text, text), public.org_logout_all(text) to anon, authenticated;
