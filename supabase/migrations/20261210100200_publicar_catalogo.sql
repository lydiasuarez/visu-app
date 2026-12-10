-- publish_catalog(catálogo): copia en la base de datos el catálogo completo,
-- con la misma forma que catalog/*.json juntos (tipo Catalog de la app).
--
-- * Se puede repetir: lo que ya está se actualiza y lo nuevo se añade.
-- * Las especies y fotos que ya no vienen se retiran (published = false).
-- * Las confusiones que ya no vienen se borran (nada apunta a ellas).
-- * Todo o nada: si algo falla, no cambia nada.
-- * Devuelve el número de versión nuevo (tabla catalog_releases).
--
-- security invoker: se ejecuta con los permisos de quien la llama, así que las
-- políticas del catálogo deciden (solo revisores, o el administrador al
-- cargar seed.sql).

create function public.publish_catalog(catalog jsonb)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_version integer;
begin
  if (select auth.uid()) is not null and not private.is_reviewer() then
    raise exception 'Solo los revisores pueden publicar el catálogo'
      using errcode = '42501';
  end if;
  if coalesce((catalog ->> 'schema_version')::integer, 0) <> 1 then
    raise exception 'Versión de esquema no admitida: %', catalog ->> 'schema_version';
  end if;
  -- Sin id no se puede saber qué retirar: mejor parar que retirar mal.
  if exists (
    select 1 from jsonb_array_elements(
      coalesce(catalog -> 'regions', '[]') || coalesce(catalog -> 'topics', '[]') ||
      coalesce(catalog -> 'items', '[]') || coalesce(catalog -> 'images', '[]') ||
      coalesce(catalog -> 'confusions', '[]')) as e
    where coalesce(e ->> 'id', '') = ''
  ) then
    raise exception 'Hay elementos del catálogo sin id';
  end if;

  -- Comunidades y temas (no se borran: se cambian a mano si hiciera falta).
  insert into public.regions (id, name)
  select r.id, r.name
  from jsonb_to_recordset(catalog -> 'regions') as r (id text, name text)
  on conflict (id) do update set name = excluded.name;

  insert into public.topics (id, name, block, parent_id, sort_order)
  select t.id, t.name, t.block, t.parent_id, coalesce(t."order", 0)
  from jsonb_to_recordset(catalog -> 'topics')
    as t (id text, name text, block text, parent_id text, "order" integer)
  on conflict (id) do update set
    name = excluded.name, block = excluded.block,
    parent_id = excluded.parent_id, sort_order = excluded.sort_order;

  -- Especies.
  insert into public.items (
    id, kind, status, answer_name, answer_genus, answer_epithet, name_in_source,
    common_names_es, taxonomy, taxonomy_es, gbif_key, sources, problems, notes,
    published, updated_at)
  select
    i ->> 'id', coalesce(i ->> 'kind', 'species'), i ->> 'status',
    i -> 'answer' ->> 'name', i -> 'answer' ->> 'genus', i -> 'answer' ->> 'epithet',
    i ->> 'name_in_source',
    array(select jsonb_array_elements_text(coalesce(i -> 'common_names_es', '[]'))),
    nullif(i -> 'taxonomy', 'null'), nullif(i -> 'taxonomy_es', 'null'),
    (i ->> 'gbif_key')::bigint,
    coalesce(i -> 'sources', '[]'), coalesce(i -> 'problems', '[]'),
    array(select jsonb_array_elements_text(coalesce(i -> 'notes', '[]'))),
    true, now()
  from jsonb_array_elements(catalog -> 'items') as i
  on conflict (id) do update set
    kind = excluded.kind, status = excluded.status,
    answer_name = excluded.answer_name, answer_genus = excluded.answer_genus,
    answer_epithet = excluded.answer_epithet, name_in_source = excluded.name_in_source,
    common_names_es = excluded.common_names_es, taxonomy = excluded.taxonomy,
    taxonomy_es = excluded.taxonomy_es, gbif_key = excluded.gbif_key,
    sources = excluded.sources, problems = excluded.problems, notes = excluded.notes,
    published = true, updated_at = now();

  update public.items it set published = false, updated_at = now()
  where it.published and not exists (
    select 1 from jsonb_array_elements(catalog -> 'items') as i where i ->> 'id' = it.id);

  -- Temas y comunidades de cada especie: se rehacen.
  delete from public.item_topics
  where item_id in (select i ->> 'id' from jsonb_array_elements(catalog -> 'items') as i);
  insert into public.item_topics (item_id, topic_id, position)
  select i ->> 'id', t.topic_id, t.n - 1
  from jsonb_array_elements(catalog -> 'items') as i,
       jsonb_array_elements_text(coalesce(i -> 'topic_ids', '[]'))
         with ordinality as t (topic_id, n);

  delete from public.item_regions
  where item_id in (select i ->> 'id' from jsonb_array_elements(catalog -> 'items') as i);
  insert into public.item_regions (item_id, region_id, position)
  select i ->> 'id', r.region_id, r.n - 1
  from jsonb_array_elements(catalog -> 'items') as i,
       jsonb_array_elements_text(coalesce(i -> 'regions', '[]'))
         with ordinality as r (region_id, n);

  -- Fotos (position = su orden en image_ids de la especie).
  insert into public.images (
    id, item_id, file, width, height, sha256, phash, source, position,
    published, updated_at)
  select
    m ->> 'id', m ->> 'item_id', m ->> 'file',
    (m ->> 'width')::integer, (m ->> 'height')::integer,
    m ->> 'sha256', m ->> 'phash', m -> 'source',
    coalesce((
      select p.n - 1
      from jsonb_array_elements(catalog -> 'items') as i,
           jsonb_array_elements_text(i -> 'image_ids') with ordinality as p (image_id, n)
      where i ->> 'id' = m ->> 'item_id' and p.image_id = m ->> 'id'
    ), 0),
    true, now()
  from jsonb_array_elements(catalog -> 'images') as m
  on conflict (id) do update set
    item_id = excluded.item_id, file = excluded.file,
    width = excluded.width, height = excluded.height,
    sha256 = excluded.sha256, phash = excluded.phash, source = excluded.source,
    position = excluded.position, published = true, updated_at = now();

  update public.images im set published = false, updated_at = now()
  where im.published and not exists (
    select 1 from jsonb_array_elements(catalog -> 'images') as m where m ->> 'id' = im.id);

  -- Confusiones: se rehacen enteras.
  delete from public.confusions co
  where not exists (
    select 1 from jsonb_array_elements(coalesce(catalog -> 'confusions', '[]')) as c
    where c ->> 'id' = co.id);

  insert into public.confusions (id, differences, tips, origin)
  select
    c ->> 'id', coalesce(c ->> 'differences', ''),
    array(select jsonb_array_elements_text(coalesce(c -> 'tips', '[]'))),
    coalesce(c ->> 'origin', 'manual')
  from jsonb_array_elements(coalesce(catalog -> 'confusions', '[]')) as c
  on conflict (id) do update set
    differences = excluded.differences, tips = excluded.tips, origin = excluded.origin;

  delete from public.confusion_items where true;  -- (con where: lo exige pg_safeupdate)
  insert into public.confusion_items (confusion_id, item_id, position)
  select c ->> 'id', ci.item_id, ci.n - 1
  from jsonb_array_elements(coalesce(catalog -> 'confusions', '[]')) as c,
       jsonb_array_elements_text(c -> 'items') with ordinality as ci (item_id, n);

  -- published_by lo pone la base de datos (auth.uid()).
  insert into public.catalog_releases (schema_version, item_count, image_count)
  values (1, jsonb_array_length(catalog -> 'items'), jsonb_array_length(catalog -> 'images'))
  returning version into new_version;

  return new_version;
end;
$$;

revoke all on function public.publish_catalog(jsonb) from public, anon;
grant execute on function public.publish_catalog(jsonb) to authenticated;
