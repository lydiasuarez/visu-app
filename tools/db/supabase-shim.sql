-- Lo mínimo de Supabase para probar las migraciones en PGlite, sin Docker.
-- SOLO PARA PRUEBAS: en Supabase real todo esto ya existe (y es más completo).
-- Imita: roles anon / authenticated / service_role, auth.users, auth.uid()
-- y las tablas storage.buckets / storage.objects.

create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;

grant usage on schema public to anon, authenticated, service_role;

-- Como en Supabase: todo lo nuevo en public nace con todos los permisos para
-- anon y authenticated. Por eso cada migración los quita y da solo lo justo.
alter default privileges in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on sequences to anon, authenticated, service_role;

create schema auth;
grant usage on schema auth to anon, authenticated, service_role;

create table auth.users (
  id         uuid primary key default gen_random_uuid(),
  email      text,
  created_at timestamptz not null default now()
);

-- Lo que borra Supabase en cascada al borrar un usuario (resumido).
create table auth.sessions (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade
);

-- Igual que en Supabase: el id del usuario sale del JWT de la petición.
create function auth.uid() returns uuid
language sql stable
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid
$$;
grant execute on function auth.uid() to anon, authenticated, service_role;

create schema storage;
grant usage on schema storage to anon, authenticated, service_role;

create table storage.buckets (
  id                 text primary key,
  name               text not null,
  public             boolean default false,
  file_size_limit    bigint,
  allowed_mime_types text[]
);

create table storage.objects (
  id        uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets (id),
  name      text,
  owner     uuid
);
alter table storage.objects enable row level security;
grant select, insert, update, delete on storage.objects to anon, authenticated;

-- Extensiones (pgtap) en su esquema, como en Supabase.
create schema extensions;
grant usage on schema extensions to anon, authenticated, service_role;
