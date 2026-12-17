drop policy if exists "public media used by published content" on public.media_assets;
create policy "public media used by published content" on public.media_assets
for select to anon, authenticated using (
 deleted_at is null and (
  exists (
   select 1 from public.content_media cm join public.contents c on c.id=cm.content_id
   where cm.media_id=media_assets.id and c.publication_status='PUBLISHED' and c.deleted_at is null
  )
  or exists (
   select 1 from public.content_section_media csm
   join public.content_sections s on s.id=csm.section_id
   join public.contents c on c.id=s.content_id
   where csm.media_id=media_assets.id and s.is_visible=true and c.publication_status='PUBLISHED' and c.deleted_at is null
  )
 )
);
drop policy if exists "public reads media used by published content" on storage.objects;
create policy "public reads media used by published content" on storage.objects
for select to anon, authenticated using (
 bucket_id='portfolio-media' and (
  exists (
   select 1 from public.media_assets ma join public.content_media cm on cm.media_id=ma.id join public.contents c on c.id=cm.content_id
   where ma.storage_path=objects.name and ma.deleted_at is null and c.publication_status='PUBLISHED' and c.deleted_at is null
  )
  or exists (
   select 1 from public.media_assets ma join public.content_section_media csm on csm.media_id=ma.id join public.content_sections s on s.id=csm.section_id join public.contents c on c.id=s.content_id
   where ma.storage_path=objects.name and ma.deleted_at is null and s.is_visible=true and c.publication_status='PUBLISHED' and c.deleted_at is null
  )
 )
);
