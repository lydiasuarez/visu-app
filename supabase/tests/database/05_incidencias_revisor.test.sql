-- Incidencias: los revisores las ven todas y solo cambian el estado y su nota.
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'ana@example.com'),
  ('aaaaaaaa-0000-4000-8000-000000000003', 'rita.revisora@example.com');
insert into public.reviewers (user_id) values ('aaaaaaaa-0000-4000-8000-000000000003');
insert into public.reports (id, user_id, item_id, type, message)
  select 'cccccccc-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001',
         id, 'wrong_name', 'El nombre está mal'
  from public.items where published order by id limit 1;

-- ------------------------------------------------------------ Ana (autora)
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001"}', true);
set local role authenticated;
update public.reports set status = 'fixed' where true;  -- RLS: no cambia ninguna fila
select is((select status from public.reports), 'open',
  'la autora no puede marcar su incidencia como resuelta');
select throws_ok($$ update public.reports set message = 'otro' where true $$,
  '42501', null, 'ni cambiar el texto una vez enviada');

-- ------------------------------------------------------------ Rita (revisora)
reset role;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000003"}', true);
set local role authenticated;
select is((select count(*)::int from public.reports where user_id = 'aaaaaaaa-0000-4000-8000-000000000001'), 1,
  'la revisora ve las incidencias de todos');
select throws_ok($$ update public.reports set message = 'otro' where true $$,
  '42501', null, 'la revisora no puede cambiar el texto del usuario');
select throws_ok($$
  update public.reports set status = 'fixed', reviewed_by = 'aaaaaaaa-0000-4000-8000-000000000001'
  where true $$,
  '42501', null, 'la revisora no puede firmar en nombre de otra persona');
select lives_ok($$
  update public.reports
  set status = 'fixed', reviewer_note = 'Corregido', reviewed_by = auth.uid(), reviewed_at = now()
  where true $$,
  'la revisora la marca como resuelta');

-- ------------------------------------------------------------ Ana ya no puede retirarla
reset role;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001"}', true);
set local role authenticated;
delete from public.reports where true;
select is((select status from public.reports), 'fixed', 'una incidencia ya atendida no se puede retirar');

select * from finish();
rollback;
