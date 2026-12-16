-- Customers can cancel their own booking from their pass.
-- They prove it's theirs with the booking reference (on the pass) plus the email they booked with.
-- The seats go straight back on sale. Paid bookings aren't cancelled here: the organiser refunds those.
create or replace function public.customer_cancel_booking(p_ref text, p_email text) returns json
language plpgsql security definer set search_path = '' as $$
declare b public.bookings;
begin
  select * into b from public.bookings
   where ref = upper(trim(coalesce(p_ref, '')))
     and lower(trim(email)) = lower(trim(coalesce(p_email, '')));
  if b.ref is null then
    return json_build_object('error', 'invalid', 'message', 'That email doesn''t match this booking.');
  end if;
  if b.status <> 'confirmed' then
    return json_build_object('error', 'invalid', 'message', 'This booking is already cancelled.');
  end if;
  if b.payment_status in ('paid', 'refunded') then
    return json_build_object('error', 'invalid', 'message', 'Paid bookings are refunded by the organiser. Please contact them to cancel.');
  end if;
  if b.performance <= now() then
    return json_build_object('error', 'invalid', 'message', 'This event has already started, so it can''t be cancelled.');
  end if;
  if exists (select 1 from public.ticket_scans where ref = b.ref) then
    return json_build_object('error', 'invalid', 'message', 'A ticket from this booking has already been used at the door.');
  end if;

  update public.bookings set status = 'cancelled', cancelled_at = now() where ref = b.ref;
  delete from public.seat_status where booking_ref = b.ref;
  perform public._log(null, b.event_slug, 'booking.cancel.customer',
    jsonb_build_object('ref', b.ref, 'seats', b.seats, 'name', b.name, 'total_pence', b.total_pence), null);
  return json_build_object('ok', true);
end $$;

revoke all on function public.customer_cancel_booking(text, text) from public;
grant execute on function public.customer_cancel_booking(text, text) to anon, authenticated;
