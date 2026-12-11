-- Borrar la cuenta: desaparece todo lo del usuario y nada de los demás.
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'ana@example.com'),
  ('aaaaaaaa-0000-4000-8000-000000000002', 'bea@example.com');
-- (en Supabase real, auth.sessions no genera el id: se da aquí)
insert into auth.sessions (id, user_id) values
  (gen_random_uuid(), 'aaaaaaaa-0000-4000-8000-000000000001'),
  (gen_random_uuid(), 'aaaaaaaa-0000-4000-8000-000000000002');
-- Ana también es revisora y atendió una incidencia de Bea.
insert into public.reviewers (user_id) values ('aaaaaaaa-0000-4000-8000-000000000001');

-- Los mismos datos para las dos: comunidad, sesión, respuesta e incidencia.
insert into public.user_regions (user_id, region_id)
  select u, 'andalucia' from unnest(array[
    'aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000002']::uuid[]) u;
insert into public.practice_sessions (id, user_id, origin, level, feedback, question_count)
  select gen_random_uuid(), u, 'practice', 2, 'end', 1 from unnest(array[
    'aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000002']::uuid[]) u;
insert into public.answers (id, session_id, user_id, position, item_id, image_id, level, correct, ms)
  select gen_random_uuid(), s.id, s.user_id, 0, m.item_id, m.id, 2, false, 3000
  from public.practice_sessions s,
       lateral (select * from public.images where published order by id limit 1) m
  where s.user_id in ('aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000002');
insert into public.reports (user_id, item_id, type)
  select s.user_id, a.item_id, 'other' from public.answers a join public.practice_sessions s on s.id = a.session_id
  where s.user_id in ('aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000002');
update public.reports set status = 'accepted', reviewed_by = 'aaaaaaaa-0000-4000-8000-000000000001'
  where user_id = 'aaaaaaaa-0000-4000-8000-000000000002';

-- ------------------------------------------------------------ sin cuenta
set local role anon;
select throws_ok('select public.delete_my_account()', '42501', null,
  'sin cuenta no se puede llamar');

-- ------------------------------------------------------------ Ana borra su cuenta
reset role;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001"}', true);
set local role authenticated;
select lives_ok('select public.delete_my_account()', 'Ana borra su cuenta desde la app');

reset role;
select set_config('request.jwt.claims', '', true);
select is_empty($$ select id from auth.users where id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  'su usuario ya no existe');
select is_empty($$ select id from auth.sessions where user_id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  'ni sus sesiones de inicio');
select is_empty($$ select id from public.profiles where id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  'ni su perfil');
select is_empty($$
  select user_id from public.user_regions where user_id = 'aaaaaaaa-0000-4000-8000-000000000001'
  union all select user_id from public.practice_sessions where user_id = 'aaaaaaaa-0000-4000-8000-000000000001'
  union all select user_id from public.answers where user_id = 'aaaaaaaa-0000-4000-8000-000000000001'
  union all select user_id from public.reports where user_id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  'ni sus comunidades, sesiones, respuestas o incidencias');
select is_empty($$ select user_id from public.reviewers where user_id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  'ni su permiso de revisora');

select is((select count(*)::int from public.answers where user_id = 'aaaaaaaa-0000-4000-8000-000000000002'), 1,
  'los datos de Bea siguen ahí');
select is((select count(*)::int from public.user_regions where user_id = 'aaaaaaaa-0000-4000-8000-000000000002'), 1,
  'también su comunidad');
select is((select reviewed_by from public.reports where user_id = 'aaaaaaaa-0000-4000-8000-000000000002'), null,
  'en la incidencia de Bea que revisó Ana solo se quita quién la revisó');
select ok((select count(*) from public.items) > 0, 'el catálogo no se toca');

select * from finish();
rollback;
