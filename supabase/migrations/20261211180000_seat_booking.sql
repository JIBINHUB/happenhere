-- Brittix seat booking: live seat holds, bookings and organiser sales figures.
-- The browser never reads these tables directly; it calls the functions below.

create table if not exists public.seat_status (
  event_slug  text        not null,
  performance timestamptz not null,
  seat_id     text        not null,
  status      text        not null check (status in ('held', 'sold')),
  hold_token  uuid,
  held_until  timestamptz,
  booking_ref text,
  created_at  timestamptz not null default now(),
  primary key (event_slug, performance, seat_id)
);

create table if not exists public.bookings (
  ref         text        primary key,
  event_slug  text        not null,
  performance timestamptz not null,
  seats       text[]      not null default '{}',
  quantity    int         not null check (quantity between 1 and 20),
  label       text        not null default '',
  total_pence int         not null check (total_pence >= 0),
  name        text        not null check (length(name) between 1 and 120),
  email       text        not null check (length(email) between 3 and 254 and email like '%@%'),
  created_at  timestamptz not null default now()
);
create index if not exists bookings_event_idx on public.bookings (event_slug, created_at);

alter table public.seat_status enable row level security;
alter table public.bookings    enable row level security;
revoke all on public.seat_status, public.bookings from anon, authenticated;

-- Seats nobody else can pick right now: sold, or held and the hold hasn't run out.
create or replace function public.taken_seats(p_slug text, p_perf timestamptz)
returns setof text language sql stable security definer set search_path = '' as $$
  select seat_id from public.seat_status
  where event_slug = p_slug and performance = p_perf
    and (status = 'sold' or held_until > now());
$$;

-- Hold seats for 8 minutes. Returns the seats that were already taken (empty = all held).
create or replace function public.hold_seats(p_slug text, p_perf timestamptz, p_seats text[], p_token uuid)
returns text[] language plpgsql security definer set search_path = '' as $$
declare v_taken text[];
begin
  if p_token is null or coalesce(array_length(p_seats, 1), 0) not between 1 and 10 then
    raise exception 'Choose between 1 and 10 seats';
  end if;
  delete from public.seat_status
  where status = 'held' and (held_until <= now() or hold_token = p_token);
  select array_agg(seat_id) into v_taken from public.seat_status
  where event_slug = p_slug and performance = p_perf and seat_id = any(p_seats);
  if v_taken is not null then return v_taken; end if;
  insert into public.seat_status (event_slug, performance, seat_id, status, hold_token, held_until)
  select p_slug, p_perf, s, 'held', p_token, now() + interval '8 minutes' from unnest(p_seats) s;
  return '{}';
exception when unique_violation then
  return p_seats;
end $$;

-- Turn a hold into a booking. For seated events every seat must still be held by this token.
create or replace function public.confirm_booking(
  p_ref text, p_slug text, p_perf timestamptz, p_seats text[], p_quantity int,
  p_label text, p_total_pence int, p_name text, p_email text, p_token uuid
) returns boolean language plpgsql security definer set search_path = '' as $$
declare v_n int := coalesce(array_length(p_seats, 1), 0);
begin
  if v_n > 0 then
    update public.seat_status
      set status = 'sold', booking_ref = p_ref, held_until = null
    where event_slug = p_slug and performance = p_perf and seat_id = any(p_seats)
      and status = 'held' and hold_token = p_token and held_until > now();
    if (select count(*) from public.seat_status
        where event_slug = p_slug and performance = p_perf and seat_id = any(p_seats) and booking_ref = p_ref) <> v_n then
      raise exception 'Your seat hold has expired';
    end if;
  end if;
  insert into public.bookings (ref, event_slug, performance, seats, quantity, label, total_pence, name, email)
  values (p_ref, p_slug, p_perf, coalesce(p_seats, '{}'), greatest(v_n, p_quantity), coalesce(p_label, ''), p_total_pence, trim(p_name), trim(p_email));
  return true;
end $$;

-- Organiser figures for one event: no names or emails leave the database.
create or replace function public.event_sales(p_slug text)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'tickets',  coalesce(sum(quantity), 0),
    'revenue',  coalesce(sum(total_pence), 0),
    'orders',   count(*),
    'sold_seats', coalesce((select count(*) from public.seat_status where event_slug = p_slug and status = 'sold'), 0),
    'daily', (
      select json_agg(coalesce(d.rev, 0) order by g.day)
      from generate_series(current_date - 9, current_date, interval '1 day') g(day)
      left join (
        select created_at::date as day, sum(total_pence) as rev from public.bookings
        where event_slug = p_slug group by 1
      ) d on d.day = g.day::date
    )
  ) from public.bookings where event_slug = p_slug;
$$;

revoke all on function public.taken_seats(text, timestamptz), public.hold_seats(text, timestamptz, text[], uuid),
  public.confirm_booking(text, text, timestamptz, text[], int, text, int, text, text, uuid), public.event_sales(text) from public;
grant execute on function public.taken_seats(text, timestamptz), public.hold_seats(text, timestamptz, text[], uuid),
  public.confirm_booking(text, text, timestamptz, text[], int, text, int, text, text, uuid), public.event_sales(text) to anon, authenticated;
