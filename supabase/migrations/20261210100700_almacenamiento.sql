-- Fotos del catálogo en Supabase Storage (bucket "catalog-images").
--
-- * Público: cualquiera descarga por URL, sin cuenta (las fotos ya van dentro
--   de la app; aquí solo se bajan las nuevas que se publiquen después).
-- * Nadie sube archivos desde la app (no hay políticas de escritura): las
--   fotos se suben con la CLI o la clave secreta. Así ningún usuario queda
--   como dueño de archivos, algo que impediría borrar su cuenta.
-- * La ruta de cada archivo es la misma que `file` en images
--   (images/<item_id>/<image_id>.jpg).
-- * Límite de 2 MB por foto y solo JPEG, PNG o WebP: el plan gratis tiene 1 GB.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('catalog-images', 'catalog-images', true, 2097152,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
