-- Catálogo: lo lee cualquiera (solo lo publicado); solo lo escriben revisores.
begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'ana@example.com'),
  ('aaaaaaaa-0000-4000-8000-000000000003', 'rita.revisora@example.com');
insert into public.reviewers (user_id) values ('aaaaaaaa-0000-4000-8000-000000000003');

-- Una especie retirada (con su foto) que no debe ver nadie salvo revisores.
insert into public.items (id, status, answer_name, name_in_source, published)
  values ('retirada', 'exam', 'Retirada retirada', 'Retirada', false);
insert into public.images (id, item_id, file, width, height, sha256, phash, source, published)
  values ('img-retirada', 'retirada', 'images/retirada/x.jpg', 1, 1, 'x', 'x', '{}', false);

-- ------------------------------------------------------------ sin cuenta
set local role anon;
select set_config('request.jwt.claims', '', true);

select ok((select count(*) from public.items) > 0, 'sin cuenta: se leen las especies');
select ok((select count(*) from public.images) > 0, 'sin cuenta: se leen las fotos');
select is_empty($$ select id from public.items where not published $$,
  'sin cuenta: no se ven especies retiradas');
select is_empty($$ select id from public.images where not published $$,
  'sin cuenta: no se ven fotos retiradas');
select throws_ok($$ insert into public.regions (id, name) values ('x', 'X') $$,
  '42501', null, 'sin cuenta: no se puede escribir en el catálogo');
select throws_ok($$ select public.publish_catalog('{}') $$,
  '42501', null, 'sin cuenta: no se puede publicar');

-- ------------------------------------------------------------ usuario normal
reset role;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001"}', true);
set local role authenticated;

select throws_ok($$ insert into public.regions (id, name) values ('x', 'X') $$,
  '42501', null, 'usuario: no puede añadir al catálogo');
update public.items set answer_name = 'Hackeado' where true;
select is((select count(*)::int from public.items where answer_name = 'Hackeado'), 0,
  'usuario: no puede cambiar especies');
select throws_ok($$ delete from public.items where id = 'retirada' $$,
  '42501', null, 'usuario: no puede borrar especies');
select throws_ok($$ insert into public.reviewers (user_id) values (auth.uid()) $$,
  '42501', null, 'usuario: no puede nombrarse revisor');
select throws_ok($$ update public.reviewers set user_id = auth.uid() where true $$,
  '42501', null, 'usuario: no puede cambiar la lista de revisores');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('catalog-images', 'x.jpg') $$,
  '42501', null, 'usuario: no puede subir fotos');

-- ------------------------------------------------------------ revisora
reset role;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000003"}', true);
set local role authenticated;

select is((select count(*)::int from public.items where id = 'retirada'), 1,
  'revisora: ve también lo retirado');
select lives_ok($$ insert into public.regions (id, name) values ('murcia', 'Región de Murcia') $$,
  'revisora: puede añadir al catálogo');
select throws_ok($$ delete from public.items where id = 'retirada' $$,
  '42501', null, 'revisora: tampoco borra especies (se retiran)');

select * from finish();
rollback;
