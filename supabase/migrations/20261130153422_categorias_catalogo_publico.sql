grant select (id, nombre, slug) on public.categorias to anon;

create policy categorias_lectura_catalogo
  on public.categorias
  for select to anon
  using (
    exists (
      select 1
      from public.restaurantes r
      where r.categoria_id = categorias.id and r.estado = 'activo'
    )
  );
