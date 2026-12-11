-- Descargar mis datos: está todo lo mío y nada de los demás.
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'ana@example.com'),
  ('aaaaaaaa-0000-4000-8000-000000000002', 'bea@example.com');
-- Ana es revisora (ve todas las incidencias), pero en su descarga solo van las suyas.
insert into public.reviewers (user_id) values ('aaaaaaaa-0000-4000-8000-000000000001');

insert into public.user_regions (user_id, region_id)
  select u, 'andalucia' from unnest(array[
    'aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000002']::uuid[]) u;
insert into public.practice_sessions (id, user_id, origin, level, feedback, question_count) values
  ('bbbbbbbb-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'practice', 1, 'end', 1),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000002', 'daily', 1, 'immediate', 1);
insert into public.answers (session_id, user_id, position, item_id, image_id, level, correct, ms)
  select s.id, s.user_id, 0, m.item_id, m.id, 1, true, 2500
  from public.practice_sessions s,
       lateral (select * from public.images where published order by id limit 1) m
  where s.user_id in ('aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000002');
insert into public.reports (user_id, item_id, type, message)
  select s.user_id, a.item_id, 'other', 'de ' || s.origin
  from public.answers a join public.practice_sessions s on s.id = a.session_id
  where s.user_id in ('aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000002');
update public.reports set status = 'accepted', reviewer_note = 'corregida', reviewed_by = 'aaaaaaaa-0000-4000-8000-000000000001'
  where user_id = 'aaaaaaaa-0000-4000-8000-000000000002';

-- ------------------------------------------------------------ sin cuenta
set local role anon;
select throws_ok('select public.export_my_data()', '42501', null, 'sin cuenta no se puede llamar');

-- ------------------------------------------------------------ Ana
reset role;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001"}', true);
set local role authenticated;
create temp table ana as select public.export_my_data() as d;

select is((select d ->> 'userId' from ana), 'aaaaaaaa-0000-4000-8000-000000000001', 'es la descarga de Ana');
select is((select d -> 'regions' from ana), '["andalucia"]'::jsonb, 'trae sus comunidades');
select is((select d #>> '{sessions,0,id}' from ana), 'bbbbbbbb-0000-4000-8000-000000000001',
  'trae su sesión');
select is((select jsonb_array_length(d -> 'sessions') from ana), 1, 'y solo la suya');
select is((select jsonb_array_length(d #> '{sessions,0,answers}') from ana), 1,
  'con sus respuestas dentro');
select is((select (d #>> '{sessions,0,answers,0,ms}')::int from ana), 2500,
  'cada respuesta con sus datos');
select is((select d #>> '{reports,0,message}' from ana), 'de practice',
  'trae su incidencia');
select is((select jsonb_array_length(d -> 'reports') from ana), 1,
  'aunque sea revisora, no las de otras personas');
select is((select (d -> 'reviewer')::boolean from ana), true, 'dice que es revisora');
select is((select d #>> '{reviewsWritten,0,reviewerNote}' from ana), 'corregida',
  'trae la nota que escribió al revisar una incidencia de Bea');
select ok((select position('bbbbbbbb-0000-4000-8000-000000000002' in (d -> 'reviewsWritten')::text) = 0
            and position('de daily' in (d -> 'reviewsWritten')::text) = 0 from ana),
  'pero no la sesión ni el mensaje de Bea');

-- ------------------------------------------------------------ Bea
reset role;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000002"}', true);
set local role authenticated;
select ok(position('aaaaaaaa-0000-4000-8000-000000000001' in public.export_my_data()::text) = 0,
  'en la de Bea no aparece Ana (tampoco como quien revisó su incidencia)');
select is((public.export_my_data() #>> '{reports,0,status}'), 'accepted',
  'pero sí cómo quedó su incidencia');

select * from finish();
rollback;
