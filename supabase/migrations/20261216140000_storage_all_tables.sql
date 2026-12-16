-- Owner dashboard Storage: every table in the live database with its exact row count and size on disk
-- (data + indexes), so the dashboard can show the whole database, grouped like accounts / saved things / events.

create or replace function public.admin_storage(p_pin text) returns json
language plpgsql security definer set search_path = '' as $$
declare g text := public._admin_gate(p_pin); r record; v_rows bigint; v_list json[] := '{}';
begin
  if g <> 'ok' then return json_build_object('error', g); end if;
  for r in
    select c.relname, pg_total_relation_size(c.oid) as bytes
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
    order by c.relname
  loop
    execute format('select count(*) from public.%I', r.relname) into v_rows;
    v_list := v_list || json_build_object('name', r.relname, 'bytes', r.bytes, 'rows', v_rows);
  end loop;
  return json_build_object(
    'db_bytes', pg_database_size(current_database()),
    'tables', array_to_json(v_list)
  );
end $$;

revoke all on function public.admin_storage(text) from public;
grant execute on function public.admin_storage(text) to anon, authenticated;
