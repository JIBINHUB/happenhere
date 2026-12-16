-- Which of these booking references are cancelled? Lets a customer's profile drop bookings that were
-- cancelled anywhere (by them on another device, by the organiser or by the owner).
-- Returns only the references that are cancelled; nothing else about a booking is shown.
create or replace function public.cancelled_refs(p_refs text[]) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(ref), '{}') from public.bookings
   where ref = any((coalesce(p_refs, '{}'::text[]))[1:50]) and status = 'cancelled';
$$;
revoke all on function public.cancelled_refs(text[]) from public;
grant execute on function public.cancelled_refs(text[]) to anon, authenticated;
