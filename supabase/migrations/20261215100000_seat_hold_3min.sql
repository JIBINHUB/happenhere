-- Seat holds, version 2: 3 minutes, timed by the database clock, one hold per visitor.
-- New functions only; the older hold_seats / seat_overrides stay as they were so the site
-- that is live while this ships keeps working.

-- Hold seats for this visitor (p_token stays the same for the whole visit). Any earlier hold of
-- theirs and every expired hold is released first. Returns {"taken": [...], "seconds": n}:
-- "taken" lists seats someone else already has (empty = all held), "seconds" is how long the hold lasts.
create or replace function public.hold_seats_v2(p_slug text, p_perf timestamptz, p_seats text[], p_token uuid)
returns json language plpgsql security definer set search_path = '' as $$
declare v_taken text[]; v_n int; v_until timestamptz := now() + interval '3 minutes';
begin
  if p_token is null or coalesce(array_length(p_seats, 1), 0) not between 1 and 10 then
    raise exception 'Choose between 1 and 10 seats';
  end if;
  delete from public.seat_status
  where status = 'held' and (held_until <= now() or hold_token = p_token) and not owner_open;
  update public.seat_status set status = null, hold_token = null, held_until = null
  where status = 'held' and (held_until <= now() or hold_token = p_token) and owner_open;

  select array_agg(seat_id) into v_taken from public.seat_status
  where event_slug = p_slug and performance = p_perf and seat_id = any(p_seats) and status is not null;
  if v_taken is not null then return json_build_object('taken', v_taken, 'seconds', 0); end if;

  insert into public.seat_status (event_slug, performance, seat_id, status, hold_token, held_until)
  select p_slug, p_perf, s, 'held', p_token, v_until from unnest(p_seats) s
  on conflict (event_slug, performance, seat_id) do update
    set status = 'held', hold_token = excluded.hold_token, held_until = excluded.held_until
    where public.seat_status.status is null;
  get diagnostics v_n = row_count;
  if v_n <> array_length(p_seats, 1) then raise exception using errcode = 'BX001'; end if;
  return json_build_object('taken', '{}'::text[], 'seconds', extract(epoch from v_until - now())::int);
exception when unique_violation or sqlstate 'BX001' then
  return json_build_object('taken', p_seats, 'seconds', 0);
end $$;

-- Let go of this visitor's hold straight away (time ran out, or they left checkout).
create or replace function public.release_hold(p_token uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.seat_status where status = 'held' and hold_token = p_token and not owner_open;
  update public.seat_status set status = null, hold_token = null, held_until = null
  where status = 'held' and hold_token = p_token and owner_open;
$$;

-- Live seat changes for the seat map, as seen by this visitor: their own held seats stay open to them.
create or replace function public.seat_states(p_slug text, p_perf timestamptz, p_token uuid)
returns table(seat_id text, state text) language sql stable security definer set search_path = '' as $$
  select s.seat_id,
    case when s.status = 'sold' or (s.status = 'held' and s.held_until > now() and s.hold_token is distinct from p_token)
      then 'sold' else 'open' end
  from public.seat_status s
  where s.event_slug = p_slug and s.performance = p_perf
    and (s.status = 'sold' or (s.status = 'held' and s.held_until > now() and s.hold_token is distinct from p_token) or s.owner_open);
$$;

revoke all on function public.hold_seats_v2(text, timestamptz, text[], uuid), public.release_hold(uuid),
  public.seat_states(text, timestamptz, uuid) from public;
grant execute on function public.hold_seats_v2(text, timestamptz, text[], uuid), public.release_hold(uuid),
  public.seat_states(text, timestamptz, uuid) to anon, authenticated;
