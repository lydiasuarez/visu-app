-- set_my_regions(ids): deja en la cuenta exactamente esas comunidades, en una
-- sola operación (antes eran dos peticiones —borrar y añadir— que podían
-- mezclarse si se cambiaba dos veces seguidas).
-- security invoker: se aplican las políticas de user_regions (solo lo suyo).

create function public.set_my_regions(region_ids text[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Hay que iniciar sesión' using errcode = '42501';
  end if;
  if cardinality(region_ids) > 20 then
    raise exception 'Demasiadas comunidades' using errcode = '22023';
  end if;
  delete from public.user_regions
  where user_id = (select auth.uid()) and region_id <> all (region_ids);
  insert into public.user_regions (region_id)
  select distinct unnest(region_ids)
  on conflict (user_id, region_id) do nothing;
end;
$$;

revoke all on function public.set_my_regions(text[]) from public, anon;
grant execute on function public.set_my_regions(text[]) to authenticated;

-- El cupo diario no cuenta una sesión que ya estaba subida (reintento): si no,
-- con el cupo lleno, un reintento frenaría la cola hasta el día siguiente.
create or replace function private.enforce_daily_quota()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  used integer;
  quota integer := tg_argv[0]::integer;
begin
  if tg_table_name = 'practice_sessions' then
    if exists (select 1 from public.practice_sessions where id = new.id) then
      return new;  -- ya existe: "on conflict do nothing" la ignorará
    end if;
    select count(*) into used from public.practice_sessions
    where user_id = new.user_id and uploaded_at > now() - interval '1 day';
  else
    select count(*) into used from public.reports
    where user_id = new.user_id and created_at > now() - interval '1 day';
  end if;
  if used >= quota then
    raise exception 'Cupo diario superado (% al día)', quota using errcode = '54000';
  end if;
  return new;
end;
$$;
