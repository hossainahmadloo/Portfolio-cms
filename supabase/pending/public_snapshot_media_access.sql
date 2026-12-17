-- Allow public access to a media object only while an active publication snapshot references it.
-- Keep both buckets private by default; this policy does not make either bucket public.
-- Legacy working-table policies remain until the public-route cutover is verified.
-- The additive policy is safe to deploy before route activation.
-- Migration CI must finish and commit this generated file before further branch writes.

CREATE POLICY "public reads media referenced by active publication snapshots"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id IN ('portfolio-media', 'portfolio-media-preview')
    AND EXISTS (
      SELECT 1
      FROM public.content_publications cp
      CROSS JOIN LATERAL jsonb_array_elements(cp.snapshot->'media_objects') AS media_object
      WHERE cp.is_public IS TRUE
        AND media_object->>'bucket_id' = storage.objects.bucket_id
        AND media_object->>'storage_path' = storage.objects.name
    )
  );

COMMENT ON POLICY "public reads media referenced by active publication snapshots"
  ON storage.objects IS
  'Allows reading private media only when an active public content snapshot references the exact bucket and object path.';
