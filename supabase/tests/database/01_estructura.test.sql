-- Estructura: tablas, seguridad por fila activada en todas y catálogo cargado.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

select tables_are('public', array[
  'reviewers', 'regions', 'topics', 'items', 'item_topics', 'item_regions',
  'images', 'confusions', 'confusion_items', 'catalog_releases',
  'profiles', 'user_regions', 'practice_sessions', 'answers', 'reports'
], 'están todas las tablas (y ninguna más)');

select is_empty($$
  select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
$$, 'todas las tablas tienen la seguridad por fila (RLS) activada');

select is_empty($$
  select p.polname from pg_policy p
  join pg_class c on c.oid = p.polrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and 0 = any (p.polroles)
$$, 'ninguna política se aplica a "public": todas dicen a qué rol (anon/authenticated)');

select is_empty($$
  select table_name, privilege_type from information_schema.role_table_grants
  where table_schema = 'public' and grantee = 'anon' and privilege_type <> 'SELECT'
$$, 'sin cuenta (anon) solo se puede leer, nunca escribir');

select is_empty($$
  select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public', 'private') and p.prosecdef
    and not coalesce('search_path=""' = any (p.proconfig), false)
$$, 'las funciones security definer fijan search_path vacío');

select is_empty($$
  select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')
    and p.proname <> 'get_catalog'
$$, 'sin cuenta solo se puede llamar a get_catalog');

select ok(not has_column_privilege('anon', 'public.catalog_releases', 'published_by', 'select')
      and not has_column_privilege('authenticated', 'public.catalog_releases', 'published_by', 'select'),
  'nadie ve desde la app quién publicó (dato personal)');

select is_empty($$
  select polname from pg_policy where polrelid = 'storage.objects'::regclass
$$, 'nadie puede subir archivos a Storage desde la app');

select ok((select count(*) from public.items) > 0, 'el catálogo de catalog/ se ha cargado');

select is_empty($$
  select i.id from public.items i
  where not exists (select 1 from public.images m where m.item_id = i.id)
$$, 'cada especie tiene al menos una foto');

select is_empty($$
  select i.id from public.items i
  where not exists (select 1 from public.item_regions r where r.item_id = i.id)
$$, 'cada especie entra en al menos una comunidad');

select ok((select count(*) from public.catalog_releases) >= 1, 'hay al menos una versión publicada');

select * from finish();
rollback;
