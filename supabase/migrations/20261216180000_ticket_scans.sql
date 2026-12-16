-- Door scanning: one check-in per ticket (order ref + ticket number). The QR on each pass holds
-- "hh:t:<ref>:<n>". Organisers scan only events they have "scan_tickets" on; the owner scans any.
create table if not exists public.ticket_scans (
  ref         text        not null references public.bookings (ref) on delete cascade,
  ticket_no   int         not null check (ticket_no between 1 and 20),
  event_slug  text        not null,
  scanned_at  timestamptz not null default now(),
  scanned_by  text        not null,
  primary key (ref, ticket_no)
);
create index if not exists ticket_scans_event_idx on public.ticket_scans (event_slug, scanned_at desc);
alter table public.ticket_scans enable row level security;
revoke all on public.ticket_scans from anon, authenticated;

-- Reads a scanned code or a typed one: "hh:t:REF:2", "REF:2", "REF-2" or just "REF" (ticket 1)
create or replace function public._scan_code(p_code text) returns table (ref text, ticket_no int)
language plpgsql immutable set search_path = '' as $$
declare c text := upper(btrim(coalesce(p_code, ''))); m text[];
begin
  if c like 'HH:T:%' then c := substr(c, 6); end if;
  m := regexp_match(c, '^(.+)[:](\d{1,2})$');
  if m is not null then ref := m[1]; ticket_no := m[2]::int; return next; return; end if;
  ref := c; ticket_no := 1; return next;
end $$;
revoke all on function public._scan_code(text) from public, anon, authenticated;

create or replace function public._scan(p_slug text, p_code text, p_by text, p_names boolean) returns json
language plpgsql security definer set search_path = '' as $$
declare v_ref text; v_no int; b public.bookings; s public.ticket_scans; v_seat text;
begin
  select x.ref, x.ticket_no into v_ref, v_no from public._scan_code(p_code) x;
  if v_ref is null or v_ref = '' then return json_build_object('result', 'unknown'); end if;
  select * into b from public.bookings where upper(ref) = v_ref;
  -- typed as "REF-2": try the part before the last dash as the order
  if b.ref is null and v_ref ~ '-\d{1,2}$' then
    select * into b from public.bookings where upper(ref) = regexp_replace(v_ref, '-\d{1,2}$', '');
    if b.ref is not null then v_no := (regexp_match(v_ref, '-(\d{1,2})$'))[1]::int; end if;
  end if;
  if b.ref is null or v_no < 1 or v_no > b.quantity then return json_build_object('result', 'unknown'); end if;
  if b.event_slug <> p_slug then
    return json_build_object('result', 'other_event', 'event', (select title from public.events where slug = b.event_slug));
  end if;
  v_seat := coalesce(b.seats[v_no], '');
  if b.status = 'cancelled' then
    return json_build_object('result', 'cancelled', 'ref', b.ref, 'ticket_no', v_no, 'quantity', b.quantity, 'seat', v_seat);
  end if;
  insert into public.ticket_scans (ref, ticket_no, event_slug, scanned_by) values (b.ref, v_no, b.event_slug, p_by)
  on conflict do nothing returning * into s;
  if s.ref is null then
    select * into s from public.ticket_scans where ref = b.ref and ticket_no = v_no;
    return json_build_object('result', 'already', 'ref', b.ref, 'ticket_no', v_no, 'quantity', b.quantity, 'seat', v_seat,
      'label', b.label, 'name', case when p_names then b.name else split_part(b.name, ' ', 1) end, 'at', s.scanned_at);
  end if;
  return json_build_object('result', 'ok', 'ref', b.ref, 'ticket_no', v_no, 'quantity', b.quantity, 'seat', v_seat,
    'label', b.label, 'name', case when p_names then b.name else split_part(b.name, ' ', 1) end, 'at', s.scanned_at);
end $$;
revoke all on function public._scan(text, text, text, boolean) from public, anon, authenticated;

-- How the door is doing for one event: tickets sold, tickets in, the latest scans
create or replace function public._scan_stats(p_slug text, p_names boolean) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'sold', coalesce((select sum(quantity) from public.bookings where event_slug = p_slug and status = 'confirmed'), 0),
    'in', (select count(*) from public.ticket_scans t join public.bookings b on b.ref = t.ref where t.event_slug = p_slug and b.status = 'confirmed'),
    'recent', coalesce((select json_agg(r) from (
      select t.ref, t.ticket_no, t.scanned_at as at, coalesce(b.seats[t.ticket_no], '') as seat,
             case when p_names then b.name else split_part(b.name, ' ', 1) end as name
      from public.ticket_scans t join public.bookings b on b.ref = t.ref
      where t.event_slug = p_slug order by t.scanned_at desc limit 8) r), '[]'::json));
$$;
revoke all on function public._scan_stats(text, boolean) from public, anon, authenticated;

create or replace function public.org_scan(p_token text, p_slug text, p_code text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token);
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  if not public._org_has(v_org, p_slug, 'scan_tickets') then return json_build_object('error', 'invalid', 'message', 'you can''t scan tickets for this event'); end if;
  return public._scan(p_slug, p_code, 'org:' || v_org, public._org_has(v_org, p_slug, 'view_customers'));
end $$;

create or replace function public.org_scan_stats(p_token text, p_slug text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_org uuid := public._org_id(p_token);
begin
  if v_org is null then return json_build_object('error', 'session'); end if;
  if not public._org_has(v_org, p_slug, 'scan_tickets') then return json_build_object('error', 'invalid', 'message', 'you can''t scan tickets for this event'); end if;
  return public._scan_stats(p_slug, public._org_has(v_org, p_slug, 'view_customers'));
end $$;

create or replace function public.admin_scan(p_pin text, p_slug text, p_code text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  return public._scan(p_slug, p_code, 'owner', true);
end $$;

create or replace function public.admin_scan_stats(p_pin text, p_slug text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin);
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  return public._scan_stats(p_slug, true);
end $$;

grant execute on function public.org_scan(text, text, text), public.org_scan_stats(text, text),
  public.admin_scan(text, text, text), public.admin_scan_stats(text, text) to anon;
