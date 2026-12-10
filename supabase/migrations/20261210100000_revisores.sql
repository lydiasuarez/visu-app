-- Revisores: las personas que pueden cambiar el catálogo y atender incidencias.
--
-- * La lista solo la cambia quien administra el proyecto (panel de Supabase o
--   clave secreta): nadie puede nombrarse revisor desde la app.
-- * Las funciones de ayuda viven en el esquema `private`, que la API no expone.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create table public.reviewers (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);

comment on table public.reviewers is
  'Usuarios con permiso para editar el catálogo y revisar incidencias. Solo la administra el proyecto.';

alter table public.reviewers enable row level security;
revoke all on table public.reviewers from anon, authenticated;
grant select on table public.reviewers to authenticated;

-- Cada uno puede saber si él mismo es revisor (para mostrar u ocultar el panel).
create policy "reviewers: cada uno ve su fila"
  on public.reviewers for select to authenticated
  using (user_id = (select auth.uid()));

-- ¿El usuario que hace la petición es revisor?
-- security definer: consulta la tabla sin depender de sus políticas.
create function private.is_reviewer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.reviewers r where r.user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_reviewer() from public;
grant execute on function private.is_reviewer() to anon, authenticated;
