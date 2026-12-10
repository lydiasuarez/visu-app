-- Datos de cada usuario (3/3): incidencias ("esta foto no es", "el nombre
-- está mal"…) que luego atiende un revisor desde su panel.
--
-- * El usuario crea y ve las suyas, y puede retirarlas mientras estén abiertas.
-- * Los revisores ven todas y solo pueden cambiar el estado y su nota (no el
--   texto del usuario).
-- * Al borrar la cuenta se borran también sus incidencias (pueden contener
--   texto personal).

create table public.reports (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade
                default auth.uid(),
  item_id       text not null references public.items (id),
  image_id      text references public.images (id),
  type          text not null check (type in ('wrong_photo', 'wrong_name', 'other')),
  message       text not null default '' check (char_length(message) <= 1000),
  status        text not null default 'open'
                check (status in ('open', 'accepted', 'rejected', 'fixed')),
  reviewer_note text check (char_length(reviewer_note) <= 1000),
  reviewed_by   uuid references auth.users (id) on delete set null,
  reviewed_at   timestamptz,
  created_at    timestamptz not null default now()
);
create index reports_user_id_idx on public.reports (user_id, created_at desc);
create index reports_open_idx on public.reports (created_at) where status = 'open';
create index reports_item_id_idx on public.reports (item_id);

alter table public.reports enable row level security;
revoke all on table public.reports from anon, authenticated;
grant select, delete on table public.reports to authenticated;
-- Al crear, el usuario solo elige qué y por qué (el resto lo pone la base de datos).
grant insert (id, item_id, image_id, type, message) on table public.reports to authenticated;
-- Al revisar, solo el estado y la nota.
grant update (status, reviewer_note, reviewed_by, reviewed_at)
  on table public.reports to authenticated;

create policy "reports: ver las mías"
  on public.reports for select to authenticated
  using (user_id = (select auth.uid()));

create policy "reports: crear las mías"
  on public.reports for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'open');

create policy "reports: retirar las mías abiertas"
  on public.reports for delete to authenticated
  using (user_id = (select auth.uid()) and status = 'open');

create policy "reports: revisores ven todas"
  on public.reports for select to authenticated
  using ((select private.is_reviewer()));

create policy "reports: revisores las atienden"
  on public.reports for update to authenticated
  using ((select private.is_reviewer()))
  with check ((select private.is_reviewer()) and reviewed_by = (select auth.uid()));
