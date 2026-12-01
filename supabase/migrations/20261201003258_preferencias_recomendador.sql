create table public.preferencias_recomendador (
  usuario_id uuid primary key references public.perfiles(id) on delete cascade,
  categoria text references public.categorias(slug) on delete set null,
  presupuesto integer check (presupuesto between 0 and 99999999),
  plato text check (char_length(plato) between 1 and 80 and plato = btrim(plato))
);

alter table public.preferencias_recomendador enable row level security;

revoke all on table public.preferencias_recomendador from public, anon, authenticated;
grant select, insert, update, delete on table public.preferencias_recomendador to authenticated;

create policy preferencias_recomendador_propias
  on public.preferencias_recomendador
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));
