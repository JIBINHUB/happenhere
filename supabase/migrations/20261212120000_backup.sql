-- A full copy of the Brittix data for backups in Leaf Storage (owner PIN only). Passwords and the PIN are never included.

create or replace function public.admin_backup(p_pin text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  return json_build_object(
    'made_at', now(),
    'events', coalesce((select json_agg(e) from public.events e), '[]'),
    'bookings', coalesce((select json_agg(b) from public.bookings b), '[]'),
    'seats', coalesce((select json_agg(json_build_object('event_slug', s.event_slug, 'performance', s.performance, 'seat_id', s.seat_id,
                        'status', s.status, 'booking_ref', s.booking_ref, 'owner_open', s.owner_open)) from public.seat_status s), '[]'),
    'organisers', coalesce((select json_agg(public._org_public(o)) from public.organisers o), '[]')
  );
end $$;

revoke all on function public.admin_backup(text) from public;
grant execute on function public.admin_backup(text) to anon, authenticated;
