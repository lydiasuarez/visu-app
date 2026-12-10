-- Datos de cada usuario (2/3): sesiones de práctica y respuestas.
--
-- * El id de la sesión (uuid) lo crea el móvil, y cada respuesta se identifica
--   por (sesión, posición): así una sesión hecha sin conexión se puede subir
--   más tarde, o reintentar, sin duplicarse (si ya existe, se ignora).
-- * Las respuestas no se modifican: solo se añaden. Son la fuente de verdad
--   para estadísticas futuras y para detectar confusiones reales.
-- * Solo se suben sesiones terminadas: no se modifican después.
-- * El usuario puede borrar sus sesiones (y con ellas sus respuestas).

create table public.practice_sessions (
  id           uuid primary key,
  user_id      uuid not null references auth.users (id) on delete cascade
               default auth.uid(),
  origin       text not null check (origin in ('practice', 'daily')),
  level        smallint not null check (level between 1 and 4),
  feedback     text not null check (feedback in ('immediate', 'end')),
  topic_id     text references public.topics (id),
  region_ids   text[] not null default '{}'    -- comunidades usadas en esa sesión
               check (cardinality(region_ids) <= 20
                      and char_length(array_to_string(region_ids, ',')) <= 500),
  question_count smallint not null check (question_count between 0 and 200),
  started_at   timestamptz not null default now(),
  finished_at  timestamptz check (finished_at >= started_at),
  uploaded_at  timestamptz not null default now(),   -- hora del servidor (cupo diario)
  unique (id, user_id)   -- para que cada respuesta sea del dueño de la sesión
);
create index practice_sessions_user_id_idx
  on public.practice_sessions (user_id, started_at desc);

create table public.answers (
  id               uuid primary key default gen_random_uuid(),
  session_id       uuid not null,
  user_id          uuid not null default auth.uid(),
  position         smallint not null check (position between 0 and 199),
  item_id          text not null references public.items (id),
  image_id         text not null references public.images (id),
  level            smallint not null check (level between 1 and 4),
  options          text[] not null default '{}'
                   check (cardinality(options) <= 8
                          and char_length(array_to_string(options, ',')) <= 800),
  answered_item_id text references public.items (id),
  answered_text    text check (char_length(answered_text) <= 200),
  correct          boolean not null,
  ms               integer not null check (ms between 0 and 3600000),
  answered_at      timestamptz not null default now(),
  unique (session_id, position),
  -- La respuesta y su sesión son del mismo usuario; si se borra la sesión
  -- (o la cuenta), se borran sus respuestas.
  foreign key (session_id, user_id)
    references public.practice_sessions (id, user_id) on delete cascade
);
create index answers_user_item_idx on public.answers (user_id, item_id);

-- ------------------------------------------------------------- permisos
alter table public.practice_sessions enable row level security;
alter table public.answers enable row level security;
revoke all on table public.practice_sessions, public.answers from anon, authenticated;
grant select, insert, delete on table public.practice_sessions to authenticated;
grant select, insert on table public.answers to authenticated;

create policy "practice_sessions: ver las mías"
  on public.practice_sessions for select to authenticated
  using (user_id = (select auth.uid()));

create policy "practice_sessions: crear las mías"
  on public.practice_sessions for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "practice_sessions: borrar las mías"
  on public.practice_sessions for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "answers: ver las mías"
  on public.answers for select to authenticated
  using (user_id = (select auth.uid()));

create policy "answers: añadir las mías"
  on public.answers for insert to authenticated
  with check (user_id = (select auth.uid()));
