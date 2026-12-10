-- Catálogo: lo mismo que hay en catalog/*.json (esquema en
-- catalog/schema/catalog.schema.json). Los ids son los mismos ids estables
-- y legibles ('cestum-veneris', 'andalucia', 'img-2f3930e1a8a0').
--
-- * Lo lee cualquiera, también sin cuenta (es el contenido de estudio).
-- * Solo lo escriben los revisores (normalmente con publish_catalog).
-- * Especies y fotos no se borran nunca: se retiran (published = false), para
--   que las respuestas antiguas de los usuarios sigan apuntando a algo.

create table public.regions (
  id   text primary key,
  name text not null
);

create table public.topics (
  id         text primary key,
  name       text not null,
  block      text not null,
  parent_id  text references public.topics (id),
  sort_order integer not null default 0   -- "order" en el JSON
);
create index topics_parent_id_idx on public.topics (parent_id);

create table public.items (
  id              text primary key,
  kind            text not null default 'species'
                  check (kind in ('species', 'mineral', 'rock', 'fossil')),
  status          text not null check (status in ('exam', 'problem')),
  answer_name     text not null,
  answer_genus    text,
  answer_epithet  text,
  name_in_source  text not null,
  common_names_es text[] not null default '{}',
  taxonomy        jsonb check (taxonomy is null or jsonb_typeof(taxonomy) = 'object'),
  taxonomy_es     jsonb check (taxonomy_es is null or jsonb_typeof(taxonomy_es) = 'object'),
  gbif_key        bigint,
  sources         jsonb not null default '[]' check (jsonb_typeof(sources) = 'array'),
  problems        jsonb not null default '[]' check (jsonb_typeof(problems) = 'array'),
  notes           text[] not null default '{}',
  published       boolean not null default true,
  updated_at      timestamptz not null default now()
);

-- Temas y comunidades de cada especie (topic_ids y regions en el JSON).
create table public.item_topics (
  item_id  text not null references public.items (id) on delete cascade,
  topic_id text not null references public.topics (id),
  position smallint not null default 0,
  primary key (item_id, topic_id)
);
create index item_topics_topic_id_idx on public.item_topics (topic_id);

create table public.item_regions (
  item_id   text not null references public.items (id) on delete cascade,
  region_id text not null references public.regions (id),
  position  smallint not null default 0,
  primary key (item_id, region_id)
);
create index item_regions_region_id_idx on public.item_regions (region_id);

create table public.images (
  id          text primary key,
  item_id     text not null references public.items (id),
  file        text not null,           -- misma ruta que en catalog/ y en Storage
  width       integer not null check (width > 0),
  height      integer not null check (height > 0),
  sha256      text not null,
  phash       text not null,
  source      jsonb not null check (jsonb_typeof(source) = 'object'),
  position    smallint not null default 0,   -- orden dentro de image_ids
  published   boolean not null default true,
  updated_at  timestamptz not null default now()
);
create index images_item_id_idx on public.images (item_id, position);

create table public.confusions (
  id          text primary key,
  differences text not null default '',
  tips        text[] not null default '{}',
  origin      text not null default 'manual' check (origin in ('manual', 'detected'))
);

create table public.confusion_items (
  confusion_id text not null references public.confusions (id) on delete cascade,
  item_id      text not null references public.items (id),
  position     smallint not null default 0,
  primary key (confusion_id, item_id)
);
create index confusion_items_item_id_idx on public.confusion_items (item_id);

-- Cada publicación deja una fila: la app compara `version` con la suya para
-- saber si tiene que descargar el catálogo nuevo.
create table public.catalog_releases (
  version        integer generated always as identity primary key,
  schema_version integer not null,
  item_count     integer not null,
  image_count    integer not null,
  published_at   timestamptz not null default now(),
  published_by   uuid references auth.users (id) on delete set null
                 default auth.uid()   -- privado: solo lo ve el administrador
);

-- ------------------------------------------------------------- permisos
-- Primero se quita todo y luego se da solo lo necesario:
-- * leer: todos (anon = sin cuenta; authenticated = con cuenta);
-- * insertar y modificar: solo revisores;
-- * borrar: solo revisores y solo en las tablas que se rehacen al publicar
--   (especies, fotos, temas, comunidades y versiones no se borran nunca).
do $$
declare
  t text;
begin
  foreach t in array array[
    'regions', 'topics', 'items', 'item_topics', 'item_regions',
    'images', 'confusions', 'confusion_items', 'catalog_releases'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select on table public.%I to anon, authenticated', t);
    execute format('grant insert, update on table public.%I to authenticated', t);

    -- items e images tienen su propia política de lectura (abajo).
    if t not in ('items', 'images') then
      execute format(
        'create policy "%s: lectura pública" on public.%I for select to anon, authenticated using (true)',
        t, t);
    end if;

    execute format(
      'create policy "%s: revisores insertan" on public.%I for insert to authenticated with check ((select private.is_reviewer()))',
      t, t);
    execute format(
      'create policy "%s: revisores modifican" on public.%I for update to authenticated using ((select private.is_reviewer())) with check ((select private.is_reviewer()))',
      t, t);

    if t in ('item_topics', 'item_regions', 'confusions', 'confusion_items') then
      execute format('grant delete on table public.%I to authenticated', t);
      execute format(
        'create policy "%s: revisores borran" on public.%I for delete to authenticated using ((select private.is_reviewer()))',
        t, t);
    end if;
  end loop;
end $$;

-- Sin cuenta o sin ser revisor solo se ve lo publicado.
create policy "items: lectura de lo publicado"
  on public.items for select to anon, authenticated
  using (published or (select private.is_reviewer()));

create policy "images: lectura de lo publicado"
  on public.images for select to anon, authenticated
  using (published or (select private.is_reviewer()));

-- catalog_releases: se lee todo menos quién publicó (es un dato personal), y
-- solo se añaden filas (publish_catalog); published_by lo pone la base de datos.
revoke all on table public.catalog_releases from anon, authenticated;
grant select (version, schema_version, item_count, image_count, published_at)
  on table public.catalog_releases to anon, authenticated;
grant insert (schema_version, item_count, image_count)
  on table public.catalog_releases to authenticated;
