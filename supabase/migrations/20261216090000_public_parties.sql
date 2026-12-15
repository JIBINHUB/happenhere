-- Public parties: hosts can choose to list their party so people nearby see it, and anyone can
-- love it. Only the area is listed, never the exact spot (the public invite link has no address).
-- New tables and functions only; nothing existing changes.

create table if not exists public.public_parties (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  kind text not null default '' check (char_length(kind) <= 30),
  area text not null check (char_length(area) between 2 and 80),
  party_date date not null,
  party_time text not null default '' check (char_length(party_time) <= 5),
  cover text not null check (cover ~ '^/photos/[a-z0-9-]+\.jpg$'),
  theme text not null default 'flame' check (theme in ('flame', 'teal', 'blue', 'violet', 'amber')),
  invite_hash text not null check (char_length(invite_hash) between 10 and 4000),
  host_token uuid not null,
  loves int not null default 0,
  hidden boolean not null default false, -- Brittix can hide a listing
  created_at timestamptz not null default now()
);
create index if not exists public_parties_date on public.public_parties (party_date) where not hidden;

create table if not exists public.party_loves (
  party_id uuid not null references public.public_parties (id) on delete cascade,
  voter text not null check (char_length(voter) between 16 and 64),
  created_at timestamptz not null default now(),
  primary key (party_id, voter)
);

-- No direct access; everything goes through the functions below.
alter table public.public_parties enable row level security;
alter table public.party_loves enable row level security;
revoke all on public.public_parties, public.party_loves from anon, authenticated;

-- Upcoming listed parties, newest first. p_city narrows to areas that mention it (null = all UK).
-- p_voter marks which ones this visitor already loves.
create or replace function public.list_parties(p_city text, p_voter text)
returns table (id uuid, title text, kind text, area text, party_date date, party_time text, cover text, theme text, invite_hash text, loves int, loved boolean, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, p.title, p.kind, p.area, p.party_date, p.party_time, p.cover, p.theme, p.invite_hash, p.loves,
         exists (select 1 from public.party_loves l where l.party_id = p.id and l.voter = p_voter),
         p.created_at
  from public.public_parties p
  where not p.hidden and p.party_date >= current_date
    and (p_city is null or p.area ilike '%' || replace(replace(p_city, '%', ''), '_', '') || '%')
  order by p.created_at desc
  limit 30;
$$;

-- List a party. A host (one device) can list at most 3 in a day, and there's a site-wide cap per minute.
create or replace function public.add_party(p_title text, p_kind text, p_area text, p_date date, p_time text, p_cover text, p_theme text, p_hash text, p_host uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if p_host is null then raise exception 'Missing host'; end if;
  if p_date < current_date or p_date > current_date + 366 then raise exception 'Pick a date in the next year'; end if;
  if (select count(*) from public.public_parties where host_token = p_host and created_at > now() - interval '1 day') >= 3 then
    raise exception 'You can list up to 3 parties a day';
  end if;
  if (select count(*) from public.public_parties where created_at > now() - interval '1 minute') >= 30 then
    raise exception 'Busy right now, try again in a minute';
  end if;
  insert into public.public_parties (title, kind, area, party_date, party_time, cover, theme, invite_hash, host_token)
  values (btrim(p_title), coalesce(btrim(p_kind), ''), btrim(p_area), p_date, coalesce(p_time, ''), p_cover, coalesce(p_theme, 'flame'), p_hash, p_host)
  returning public_parties.id into v_id;
  return v_id;
end $$;

-- The host takes their listing down.
create or replace function public.remove_party(p_id uuid, p_host uuid)
returns boolean language sql security definer set search_path = '' as $$
  with d as (delete from public.public_parties where id = p_id and host_token = p_host returning 1)
  select exists (select 1 from d);
$$;

-- Love or un-love a party (one love per device). Returns the new count.
create or replace function public.love_party(p_id uuid, p_voter text, p_love boolean)
returns int language plpgsql security definer set search_path = '' as $$
declare v_n int;
begin
  if p_love then
    insert into public.party_loves (party_id, voter) values (p_id, p_voter) on conflict do nothing;
  else
    delete from public.party_loves where party_id = p_id and voter = p_voter;
  end if;
  update public.public_parties p set loves = (select count(*) from public.party_loves l where l.party_id = p_id)
  where p.id = p_id and not p.hidden returning p.loves into v_n;
  return coalesce(v_n, 0);
end $$;

revoke all on function public.list_parties(text, text), public.add_party(text, text, text, date, text, text, text, text, uuid),
  public.remove_party(uuid, uuid), public.love_party(uuid, text, boolean) from public;
grant execute on function public.list_parties(text, text), public.add_party(text, text, text, date, text, text, text, text, uuid),
  public.remove_party(uuid, uuid), public.love_party(uuid, text, boolean) to anon, authenticated;
