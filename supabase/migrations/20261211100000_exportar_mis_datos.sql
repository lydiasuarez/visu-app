-- Descargar mis datos (RGPD, artículos 15 y 20: acceso y portabilidad).
--
-- Devuelve en un solo JSON todo lo que la base de datos guarda de quien la
-- llama: perfil, comunidades, sesiones con sus respuestas, incidencias, si es
-- revisora y las notas que escribió al revisar. El email no está aquí (lo guarda Auth): lo añade la app, que ya lo
-- tiene.
--
-- "security invoker": se ejecuta con los permisos de quien llama, así que la
-- seguridad por fila ya impide ver lo de otros. Además se filtra por
-- auth.uid() a mano: una revisora ve todas las incidencias, pero en su
-- descarga solo van las suyas.

create function public.export_my_data()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select case when (select auth.uid()) is null then null else jsonb_build_object(
    'exportedAt', now(),
    'userId', (select auth.uid()),
    'profile', (
      select to_jsonb(p) from public.profiles p where p.id = (select auth.uid())),
    'reviewer', exists (
      select 1 from public.reviewers r where r.user_id = (select auth.uid())),
    'regions', coalesce((
      select jsonb_agg(ur.region_id order by ur.region_id)
      from public.user_regions ur where ur.user_id = (select auth.uid())), '[]'),
    'sessions', coalesce((
      select jsonb_agg(
        (to_jsonb(s) - 'user_id') || jsonb_build_object('answers', coalesce((
          select jsonb_agg(to_jsonb(a) - 'user_id' - 'session_id' order by a.position)
          from public.answers a
          where a.session_id = s.id and a.user_id = (select auth.uid())), '[]'))
        order by s.started_at, s.id)
      from public.practice_sessions s where s.user_id = (select auth.uid())), '[]'),
    'reports', coalesce((
      select jsonb_agg(to_jsonb(r) - 'user_id' - 'reviewed_by' order by r.created_at, r.id)
      from public.reports r where r.user_id = (select auth.uid())), '[]'),
    -- Si es revisora: lo que ella escribió en incidencias de otros (es dato
    -- suyo). Sin quién la envió ni su mensaje, que son de la otra persona.
    'reviewsWritten', coalesce((
      select jsonb_agg(jsonb_build_object(
          'reportId', r.id, 'itemId', r.item_id, 'status', r.status,
          'reviewerNote', r.reviewer_note, 'reviewedAt', r.reviewed_at)
        order by r.reviewed_at, r.id)
      from public.reports r
      where r.reviewed_by = (select auth.uid()) and r.user_id <> (select auth.uid())), '[]')
  ) end
$$;

comment on function public.export_my_data() is
  'RGPD: todos los datos de quien llama, en un JSON. Sin cuenta devuelve null.';

revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;
