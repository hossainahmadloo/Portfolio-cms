-- Restrict media downloads to assets referenced by published content.
-- Draft-only uploads must not be exposed through a public storage bucket.
update storage.buckets set public = false where id = 'portfolio-media';

drop policy if exists "public reads portfolio assets" on storage.objects;
drop policy if exists "public reads portfolio media" on storage.objects;
drop policy if exists "public reads media used by published content" on storage.objects;

create policy "admin reads portfolio media" on storage.objects
for select to authenticated
using (bucket_id = 'portfolio-media' and public.is_portfolio_admin());

create policy "public reads media used by published content" on storage.objects
for select to anon, authenticated
using (
  bucket_id = 'portfolio-media'
  and exists (
    select 1
    from public.media_assets ma
    join public.content_media cm on cm.media_id = ma.id
    join public.contents c on c.id = cm.content_id
    where ma.storage_path = name
      and ma.deleted_at is null
      and c.publication_status = 'PUBLISHED'
      and c.deleted_at is null
  )
);
