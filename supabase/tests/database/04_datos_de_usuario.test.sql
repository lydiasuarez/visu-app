-- Datos de usuario: cada uno solo ve y toca lo suyo; sin cuenta, nada.
begin;
create extension if not exists pgtap with schema extensions;
select plan(27);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'ana@example.com'),
  ('aaaaaaaa-0000-4000-8000-000000000002', 'bea@example.com');

create temp table sample as
  select i.id as item_id, m.id as image_id
  from public.items i join public.images m on m.item_id = i.id
  where i.published and m.published order by i.id, m.id limit 1;
grant select on sample to authenticated;

-- (en el proyecto real hay más usuarios: se miran solo los de la prueba)
select is((select count(*)::int from public.profiles where id in ('aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000002')), 2, 'al registrarse se crea el perfil');

-- ------------------------------------------------------------ Bea guarda sus datos
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000002"}', true);
set local role authenticated;
insert into public.user_regions (region_id) values ('andalucia');
insert into public.practice_sessions (id, origin, level, feedback, question_count)
  values ('bbbbbbbb-0000-4000-8000-000000000001', 'practice', 1, 'immediate', 1);
insert into public.answers (id, session_id, position, item_id, image_id, level, correct, ms)
  select 'bbbbbbbb-0000-4000-8000-0000000000a1', 'bbbbbbbb-0000-4000-8000-000000000001', 0,
         item_id, image_id, 1, true, 1200 from sample;
insert into public.reports (item_id, type, message)
  select item_id, 'wrong_photo', 'La foto no es' from sample;
select is((select count(*)::int from public.answers), 1, 'Bea ve su respuesta');

-- ------------------------------------------------------------ Ana
reset role;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001"}', true);
set local role authenticated;

select is_empty('select * from public.profiles where id <> auth.uid()', 'Ana no ve otros perfiles');
select is_empty('select * from public.user_regions', 'Ana no ve las comunidades de Bea');
select is_empty('select * from public.practice_sessions', 'Ana no ve las sesiones de Bea');
select is_empty('select * from public.answers', 'Ana no ve las respuestas de Bea');
select is_empty('select * from public.reports', 'Ana no ve las incidencias de Bea');

select throws_ok($$
  insert into public.user_regions (user_id, region_id)
  values ('aaaaaaaa-0000-4000-8000-000000000002', 'andalucia') $$,
  '42501', null, 'Ana no puede guardar datos a nombre de Bea');
select throws_ok($$
  insert into public.answers (id, session_id, position, item_id, image_id, level, correct, ms)
  select gen_random_uuid(), 'bbbbbbbb-0000-4000-8000-000000000001', 1, item_id, image_id, 1, true, 1
  from sample $$,
  '23503', null, 'Ana no puede añadir respuestas a una sesión de Bea');

delete from public.practice_sessions where true;
delete from public.reports where true;
delete from public.user_regions where true;

select lives_ok($$
  insert into public.user_regions (region_id) values ('andalucia') $$,
  'Ana guarda su comunidad (user_id se pone solo)');
select lives_ok($$
  insert into public.practice_sessions (id, origin, level, feedback, question_count)
  values ('aaaaaaaa-0000-4000-8000-0000000000f1', 'daily', 1, 'immediate', 1) $$,
  'Ana crea su sesión');
select lives_ok($$
  insert into public.practice_sessions (id, origin, level, feedback, question_count)
  values ('aaaaaaaa-0000-4000-8000-0000000000f1', 'daily', 1, 'immediate', 1)
  on conflict (id) do nothing $$,
  'subir otra vez la misma sesión (sin conexión) no falla ni duplica');
insert into public.answers (session_id, position, item_id, image_id, level, correct, ms)
  select 'aaaaaaaa-0000-4000-8000-0000000000f1', 0, item_id, image_id, 1, true, 5 from sample;
select lives_ok($$
  insert into public.answers (session_id, position, item_id, image_id, level, correct, ms)
  select 'aaaaaaaa-0000-4000-8000-0000000000f1', 0, item_id, image_id, 1, true, 5 from sample
  on conflict (session_id, position) do nothing $$,
  'volver a subir la misma respuesta no falla');
select is((select count(*)::int from public.answers), 1, '…y queda guardada una sola vez');
select throws_ok($$ update public.practice_sessions set finished_at = null where true $$,
  '42501', null, 'una sesión subida no se modifica');
select throws_ok($$
  insert into public.practice_sessions (id, origin, level, feedback, question_count, region_ids)
  values (gen_random_uuid(), 'daily', 1, 'immediate', 1, array_fill('x'::text, array[50])) $$,
  '23514', null, 'no se aceptan listas enormes (protege el espacio del plan gratis)');
select throws_ok($$
  insert into public.reports (item_id, type) select item_id, 'other' from sample, generate_series(1, 21) $$,
  '54000', 'Cupo diario superado (20 al día)', 'como mucho 20 incidencias al día');
select throws_ok($$ update public.answers set correct = false where true $$,
  '42501', null, 'las respuestas no se pueden cambiar');
select throws_ok($$
  insert into public.reports (item_id, type, status)
  select item_id, 'other', 'fixed' from sample $$,
  '42501', null, 'Ana no puede crear una incidencia ya "resuelta"');

select lives_ok($$ select public.set_my_regions(array['andalucia', 'andalucia']) $$,
  'set_my_regions guarda las comunidades (sin repetir)');
select is((select array_agg(region_id) from public.user_regions), array['andalucia'],
  'quedan exactamente las pedidas');
select lives_ok($$ select public.set_my_regions('{}') $$, 'y se pueden quitar todas');
select is_empty('select * from public.user_regions', 'sin tocar las de Bea (no se ven, y abajo se comprueba)');

-- ------------------------------------------------------------ comprobación como Bea
reset role;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000002"}', true);
set local role authenticated;
select is((select count(*)::int from public.practice_sessions where finished_at is null), 1,
  'lo que intentó Ana no tocó la sesión de Bea');
select is((select count(*)::int from public.reports) + (select count(*)::int from public.user_regions), 2,
  'ni sus incidencias ni sus comunidades');

-- ------------------------------------------------------------ sin cuenta
reset role;
select set_config('request.jwt.claims', '', true);
set local role anon;
select throws_ok('select * from public.answers', '42501', null, 'sin cuenta no se leen respuestas');
select throws_ok('select * from public.profiles', '42501', null, 'sin cuenta no se leen perfiles');

select * from finish();
rollback;
