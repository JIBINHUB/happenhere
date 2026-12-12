-- Storage figures for the owner dashboard, and the check used before an image is uploaded to R2.

create or replace function public.admin_storage(p_pin text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  return json_build_object(
    'db_bytes', pg_database_size(current_database()),
    'tables', (select json_agg(json_build_object('name', t.name, 'bytes', pg_total_relation_size(t.rel), 'rows', t.n) order by t.name) from (values
      ('Events', 'public.events'::regclass, (select count(*) from public.events)),
      ('Bookings', 'public.bookings'::regclass, (select count(*) from public.bookings)),
      ('Seats', 'public.seat_status'::regclass, (select count(*) from public.seat_status)),
      ('Organisers', 'public.organisers'::regclass, (select count(*) from public.organisers))
    ) as t(name, rel, n))
  );
end $$;

-- True when the PIN is the owner's or the token belongs to an approved organiser
create or replace function public.can_upload(p_pin text, p_token text) returns json
language plpgsql security definer set search_path = '' as $$
begin
  if p_token is not null and public._org_id(p_token) is not null then return json_build_object('ok', true); end if;
  if p_pin is not null then
    if public._admin_gate(p_pin) = 'ok' then return json_build_object('ok', true); end if;
    return json_build_object('error', 'pin');
  end if;
  return json_build_object('error', 'session');
end $$;

revoke all on function public.admin_storage(text), public.can_upload(text, text) from public;
grant execute on function public.admin_storage(text), public.can_upload(text, text) to anon, authenticated;
