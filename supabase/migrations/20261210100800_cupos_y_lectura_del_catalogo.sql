-- 1) Cupos diarios por usuario, para que un script no llene la base de datos
--    (el plan gratis tiene 500 MB). Son muy generosos para un uso normal:
--    200 sesiones al día (cada una con 200 respuestas como mucho) y
--    20 incidencias al día.
-- 2) get_catalog(): todo el catálogo publicado en una sola respuesta.

create function private.enforce_daily_quota()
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

revoke all on function private.enforce_daily_quota() from public, anon, authenticated;

create trigger practice_sessions_daily_quota
  before insert on public.practice_sessions
  for each row execute function private.enforce_daily_quota('200');

create trigger reports_daily_quota
  before insert on public.reports
  for each row execute function private.enforce_daily_quota('20');

-- Todo el catálogo que puede ver quien llama (sin cuenta: lo publicado), en
-- un único jsonb con la forma de CatalogRows (app/src/core/dbCatalog.ts).
-- Una sola consulta = una sola foto del catálogo, aunque se esté publicando
-- a la vez, y sin el límite de filas por respuesta de la API.
create function public.get_catalog()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'version',        (select max(version) from public.catalog_releases),
    'schemaVersion',  coalesce((select schema_version from public.catalog_releases
                                order by version desc limit 1), 1),
    'regions',        coalesce((select jsonb_agg(to_jsonb(r)) from public.regions r), '[]'),
    'topics',         coalesce((select jsonb_agg(to_jsonb(t)) from public.topics t), '[]'),
    'items',          coalesce((select jsonb_agg(to_jsonb(i) - 'updated_at') from public.items i), '[]'),
    'itemTopics',     coalesce((select jsonb_agg(to_jsonb(x)) from public.item_topics x), '[]'),
    'itemRegions',    coalesce((select jsonb_agg(to_jsonb(x)) from public.item_regions x), '[]'),
    'images',         coalesce((select jsonb_agg(to_jsonb(m) - 'updated_at') from public.images m), '[]'),
    'confusions',     coalesce((select jsonb_agg(to_jsonb(c)) from public.confusions c), '[]'),
    'confusionItems', coalesce((select jsonb_agg(to_jsonb(x)) from public.confusion_items x), '[]')
  );
$$;

revoke all on function public.get_catalog() from public;
grant execute on function public.get_catalog() to anon, authenticated;
