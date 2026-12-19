-- Repair the live media_assets RLS predicate.
-- The previous live policy compared content_media.media_id to contents.id.
-- This migration keeps the bucket private and allows public metadata reads
-- only when the asset is linked to non-deleted published content.

drop policy if exists "public media used by published content" on public.media_assets;

create policy "public media used by published content"
on public.media_assets
for select
to anon, authenticated
using (
  deleted_at is null
  and exists (
    select 1
    from public.content_media cm
    join public.contents c on c.id = cm.content_id
    where cm.media_id = media_assets.id
      and c.publication_status = 'PUBLISHED'
      and c.deleted_at is null
  )
);
