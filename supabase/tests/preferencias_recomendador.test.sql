begin;

select plan(10);

insert into auth.users (id, aud, role, email, email_confirmed_at)
values
  ('a3000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'preferencias-a@example.test', now()),
  ('a3000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'preferencias-b@example.test', now());

set local role authenticated;
set local request.jwt.claim.sub = 'a3000000-0000-4000-8000-000000000001';

select is((select count(*) from public.preferencias_recomendador), 0::bigint,
  'la cuenta empieza sin preferencias');

select lives_ok($sql$
  insert into public.preferencias_recomendador (usuario_id, presupuesto, plato)
  values ('a3000000-0000-4000-8000-000000000001', 20000, 'Café de origen')
$sql$, 'el propietario puede crear sus preferencias');

select lives_ok($sql$
  insert into public.preferencias_recomendador (usuario_id, presupuesto, plato)
  values ('a3000000-0000-4000-8000-000000000001', 30000, 'Café de origen')
  on conflict (usuario_id) do update set presupuesto = excluded.presupuesto
$sql$, 'el propietario puede actualizar las preferencias con un upsert');

select results_eq($sql$
  select presupuesto, plato from public.preferencias_recomendador
$sql$, $sql$ values (30000, 'Café de origen'::text) $sql$, 'el propietario recupera los valores actualizados');

set local request.jwt.claim.sub = 'a3000000-0000-4000-8000-000000000002';

select is((select count(*) from public.preferencias_recomendador), 0::bigint,
  'otra cuenta no ve las preferencias');
select is_empty($sql$
  update public.preferencias_recomendador set plato = 'Sopa' returning usuario_id
$sql$, 'otra cuenta no puede modificar las preferencias');
select is_empty($sql$
  delete from public.preferencias_recomendador returning usuario_id
$sql$, 'otra cuenta no puede borrar las preferencias');
select throws_ok($sql$
  insert into public.preferencias_recomendador (usuario_id, presupuesto)
  values ('a3000000-0000-4000-8000-000000000001', 10000)
  on conflict (usuario_id) do update set presupuesto = excluded.presupuesto
$sql$, '42501', null, 'otra cuenta no puede guardar para el propietario');

set local role anon;

select throws_ok('select * from public.preferencias_recomendador', '42501', null,
  'el visitante no puede leer preferencias');

set local role authenticated;
set local request.jwt.claim.sub = 'a3000000-0000-4000-8000-000000000001';

select results_eq($sql$
  delete from public.preferencias_recomendador returning usuario_id
$sql$, $sql$ values ('a3000000-0000-4000-8000-000000000001'::uuid) $sql$,
  'el propietario puede borrar sus preferencias');

select * from finish();
rollback;
