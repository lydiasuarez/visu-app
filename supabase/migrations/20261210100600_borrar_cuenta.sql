-- Borrar la cuenta desde la app (derecho de supresión, RGPD art. 17).
--
-- La app llama a delete_my_account() con la sesión del usuario. Se borra su
-- fila de auth.users y, en cascada (on delete cascade), todo lo suyo:
--   auth: sesiones, identidades y tokens de refresco;
--   public: profiles, user_regions, practice_sessions → answers, reports,
--           reviewers.
-- Si había revisado incidencias de otros, en esas queda reviewed_by = null.
--
-- security definer: un usuario no puede borrar en auth.users por sí mismo;
-- esta función lo hace por él, y solo con su propia fila (auth.uid()).
-- Nota: los usuarios no guardan archivos en Storage. Si algún día lo hacen,
-- habrá que borrarlos antes (Supabase no deja borrar un usuario con archivos)
-- o pasar a una Edge Function con auth.admin.deleteUser().

create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'Hay que iniciar sesión para borrar la cuenta'
      using errcode = '42501';
  end if;
  delete from auth.users where id = me;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
