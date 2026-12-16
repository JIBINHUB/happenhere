-- Owner Storage tab: how much database space each event takes (its own row, its bookings, its seat records).
create or replace function public.admin_storage_events(p_pin text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  return json_build_object('events', coalesce((
    select json_agg(x order by x.slug) from (
      select s.slug,
        coalesce((select sum(pg_column_size(e.*)) from public.events e where e.slug = s.slug), 0) as event_bytes,
        (select count(*) from public.bookings b where b.event_slug = s.slug) as booking_rows,
        coalesce((select sum(pg_column_size(b.*)) from public.bookings b where b.event_slug = s.slug), 0) as booking_bytes,
        (select count(*) from public.seat_status t where t.event_slug = s.slug) as seat_rows,
        coalesce((select sum(pg_column_size(t.*)) from public.seat_status t where t.event_slug = s.slug), 0) as seat_bytes
      from (select slug from public.events union select event_slug from public.bookings union select event_slug from public.seat_status) s
    ) x), '[]'::json));
end $$;
revoke all on function public.admin_storage_events(text) from public;
grant execute on function public.admin_storage_events(text) to anon, authenticated;
