-- Datos de cada usuario (1/3): perfil y comunidades elegidas.
--
-- Regla de todas las tablas de usuario:
-- * user_id apunta a auth.users con "on delete cascade": al borrar la cuenta
--   se borra todo lo suyo, sin pasos manuales.
-- * Cada usuario solo ve y toca sus filas; sin cuenta (anon) no se ve nada.
-- * Se guarda lo mínimo (RGPD): ni nombre, ni email (ese lo guarda Auth),
--   ni experiencia, puntos o niveles.

create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

comment on table public.profiles is
  'Una fila por cuenta. Se crea sola al registrarse. Para futuras preferencias.';

alter table public.profiles enable row level security;
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;

create policy "profiles: cada uno ve el suyo"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

-- Al registrarse, se crea su perfil.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Comunidades a las que se presenta (hoy, `visu.regionIds` en el móvil).
create table public.user_regions (
  user_id    uuid not null references auth.users (id) on delete cascade
             default auth.uid(),
  region_id  text not null references public.regions (id),
  created_at timestamptz not null default now(),
  primary key (user_id, region_id)
);

alter table public.user_regions enable row level security;
revoke all on table public.user_regions from anon, authenticated;
grant select, insert, delete on table public.user_regions to authenticated;

create policy "user_regions: ver las mías"
  on public.user_regions for select to authenticated
  using (user_id = (select auth.uid()));

create policy "user_regions: añadir las mías"
  on public.user_regions for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "user_regions: quitar las mías"
  on public.user_regions for delete to authenticated
  using (user_id = (select auth.uid()));
