-- publish_catalog: añade, actualiza, retira y se puede repetir.
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'ana@example.com'),
  ('aaaaaaaa-0000-4000-8000-000000000003', 'rita.revisora@example.com');
insert into public.reviewers (user_id) values ('aaaaaaaa-0000-4000-8000-000000000003');

create temp table v1 as select $json${
  "schema_version": 1,
  "regions": [{"id": "andalucia", "name": "Andalucía"}],
  "topics": [
    {"id": "prueba", "name": "Prueba", "block": "animales", "parent_id": null, "order": 0},
    {"id": "prueba-hijo", "name": "Hijo", "block": "animales", "parent_id": "prueba", "order": 3}
  ],
  "items": [
    {"id": "aa", "kind": "species", "status": "exam",
     "answer": {"name": "Aa bb", "genus": "Aa", "epithet": "bb"}, "name_in_source": "Aa bb",
     "common_names_es": ["Aa común"], "taxonomy": {"genus": "Aa"}, "taxonomy_es": null,
     "gbif_key": 1, "topic_ids": ["prueba-hijo", "prueba"], "regions": ["andalucia"],
     "image_ids": ["img-a2", "img-a1"], "sources": [{"file": "f.pdf", "page": 1}],
     "problems": [], "notes": []},
    {"id": "cc", "kind": "species", "status": "problem",
     "answer": {"name": "Cc dd", "genus": "Cc", "epithet": "dd"}, "name_in_source": "Cc dd",
     "common_names_es": [], "taxonomy": null, "taxonomy_es": null, "gbif_key": null,
     "topic_ids": ["prueba"], "regions": ["andalucia"], "image_ids": ["img-c1"],
     "sources": [], "problems": [{"type": "other", "detail": "x", "proposed_name": null}],
     "notes": ["nota"]}
  ],
  "images": [
    {"id": "img-a1", "item_id": "aa", "file": "images/aa/img-a1.jpg", "width": 10, "height": 20,
     "sha256": "s", "phash": "p", "source": {"file": "f.pdf", "page": 1}},
    {"id": "img-a2", "item_id": "aa", "file": "images/aa/img-a2.jpg", "width": 10, "height": 20,
     "sha256": "s", "phash": "p", "source": {"file": "f.pdf", "page": 1}},
    {"id": "img-c1", "item_id": "cc", "file": "images/cc/img-c1.jpg", "width": 10, "height": 20,
     "sha256": "s", "phash": "p", "source": {"file": "f.pdf", "page": 2}}
  ],
  "confusions": [
    {"id": "aa--cc", "items": ["aa", "cc"], "differences": "Distintas", "tips": ["t"], "origin": "manual"}
  ]
}$json$::jsonb as catalog;
grant select on v1 to authenticated;
-- Los números de versión no vuelven atrás con rollback (en el proyecto real
-- cada pasada de la prueba gasta dos): se guarda lo que devuelve cada
-- publicación y se compara con eso, no con números fijos.
create temp table base as select coalesce(max(version), 0) as v from public.catalog_releases;
create temp table published (n int primary key, v int not null);
grant select on base, published to authenticated, anon;
grant insert on published to authenticated;

-- ------------------------------------------------------------ usuario normal
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001"}', true);
set local role authenticated;
select throws_ok($$ select public.publish_catalog((select catalog from v1)) $$,
  '42501', 'Solo los revisores pueden publicar el catálogo', 'un usuario normal no puede publicar');

-- ------------------------------------------------------------ revisora
reset role;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000003"}', true);
set local role authenticated;

insert into published select 1, public.publish_catalog((select catalog from v1));
select ok((select v from published where n = 1) > (select v from base), 'publicar crea una versión nueva');
select is((select array_agg(id order by id) from public.items where published),
  array['aa', 'cc'], 'solo quedan publicadas las especies del catálogo nuevo');
select is((select answer_name || '|' || answer_genus || '|' || common_names_es[1] from public.items where id = 'aa'),
  'Aa bb|Aa|Aa común', 'los campos de la especie se copian bien');
select is((select array_agg(topic_id order by position) from public.item_topics where item_id = 'aa'),
  array['prueba-hijo', 'prueba'], 'los temas conservan su orden');
select is((select array_agg(id order by position) from public.images where item_id = 'aa'),
  array['img-a2', 'img-a1'], 'las fotos conservan el orden de image_ids');
select is((select sort_order from public.topics where id = 'prueba-hijo'), 3, '"order" pasa a sort_order');
select is((select array_agg(item_id order by position) from public.confusion_items),
  array['aa', 'cc'], 'las confusiones se guardan con sus especies');

-- Segunda publicación: desaparece "cc" y la confusión.
insert into published select 2, public.publish_catalog(
  jsonb_set(jsonb_set(jsonb_set((select catalog from v1),
    '{items}', jsonb_build_array((select catalog -> 'items' -> 0 from v1))),
    '{images}', (select jsonb_path_query_array(catalog -> 'images', '$[*] ? (@.item_id == "aa")') from v1)),
    '{confusions}', '[]')
);
select ok((select v from published where n = 2) > (select v from published where n = 1),
  'volver a publicar crea otra versión más');
select is((select published from public.items where id = 'cc'), false, 'la especie que ya no viene se retira');
select is((select published from public.images where id = 'img-c1'), false, 'su foto también se retira');
select is_empty('select id from public.confusions', 'la confusión que ya no viene se borra');

select throws_ok($$ select public.publish_catalog('{"schema_version": 2}') $$,
  'P0001', 'Versión de esquema no admitida: 2', 'rechaza versiones de esquema desconocidas');
select throws_ok($$ select public.publish_catalog('{"schema_version": 1, "items": [{"status": "exam"}]}') $$,
  'P0001', 'Hay elementos del catálogo sin id', 'rechaza elementos sin id (no retira nada a ciegas)');

-- get_catalog: sin cuenta, una sola respuesta con lo publicado.
reset role;
select set_config('request.jwt.claims', '', true);
select is((select published_by from public.catalog_releases where version = (select v from published where n = 1)),
  'aaaaaaaa-0000-4000-8000-000000000003'::uuid, 'queda quién publicó (solo lo ve el administrador)');
set local role anon;
select is((select jsonb_path_query_array(public.get_catalog() -> 'items', '$[*].id')),
  '["aa"]'::jsonb, 'get_catalog sin cuenta: solo especies publicadas');
select is((select (public.get_catalog() ->> 'version')::int), (select v from published where n = 2),
  'get_catalog trae la última versión');

select * from finish();
rollback;
