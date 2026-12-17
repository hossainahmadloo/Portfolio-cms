
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-media-preview',
  'portfolio-media-preview',
  false,
  52428800,
  array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','application/pdf']::text[]
)
on conflict (id) do update
set public = false,
    file_size_limit = 52428800,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admin uploads portfolio preview assets" on storage.objects;
create policy "admin uploads portfolio preview assets"
on storage.objects for insert to authenticated
with check (bucket_id = 'portfolio-media-preview' and is_portfolio_admin());

drop policy if exists "admin reads portfolio preview assets" on storage.objects;
create policy "admin reads portfolio preview assets"
on storage.objects for select to authenticated
using (bucket_id = 'portfolio-media-preview' and is_portfolio_admin());

drop policy if exists "admin updates portfolio preview assets" on storage.objects;
create policy "admin updates portfolio preview assets"
on storage.objects for update to authenticated
using (bucket_id = 'portfolio-media-preview' and is_portfolio_admin())
with check (bucket_id = 'portfolio-media-preview' and is_portfolio_admin());

drop policy if exists "admin deletes portfolio preview assets" on storage.objects;
create policy "admin deletes portfolio preview assets"
on storage.objects for delete to authenticated
using (bucket_id = 'portfolio-media-preview' and is_portfolio_admin());

drop policy if exists "public reads preview media used by published content" on storage.objects;
create policy "public reads preview media used by published content"
on storage.objects for select to anon, authenticated
using (
  bucket_id = 'portfolio-media-preview'
  and (
    exists (
      select 1
      from public.media_assets ma
      join public.content_media cm on cm.media_id = ma.id
      join public.contents c on c.id = cm.content_id
      where ma.storage_path = objects.name
        and ma.bucket_id = 'portfolio-media-preview'
        and ma.deleted_at is null
        and c.publication_status = 'PUBLISHED'
        and c.deleted_at is null
    )
    or exists (
      select 1
      from public.media_assets ma
      join public.content_section_media csm on csm.media_id = ma.id
      join public.content_sections s on s.id = csm.section_id
      join public.contents c on c.id = s.content_id
      where ma.storage_path = objects.name
        and ma.bucket_id = 'portfolio-media-preview'
        and ma.deleted_at is null
        and s.is_visible = true
        and c.publication_status = 'PUBLISHED'
        and c.deleted_at is null
    )
  )
);
