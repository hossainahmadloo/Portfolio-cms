-- Add the public read model without changing existing public routes yet.
-- Legacy published content is backfilled from the current working tables.
-- Legacy rows intentionally have a NULL revision_id when no exact published revision can be proven.

CREATE TABLE public.content_publications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id uuid NOT NULL UNIQUE REFERENCES public.contents(id) ON DELETE CASCADE,
  revision_id uuid NULL REFERENCES public.content_revisions(id) ON DELETE SET NULL,
  snapshot jsonb NOT NULL,
  published_at timestamptz NOT NULL,
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT content_publications_snapshot_shape_check CHECK (
    snapshot->>'schema_version' = '1'
    AND snapshot->'content'->>'id' = content_id::text
    AND jsonb_typeof(snapshot->'sections') = 'array'
    AND jsonb_typeof(snapshot->'media') = 'array'
    AND jsonb_typeof(snapshot->'media_objects') = 'array'
    AND jsonb_typeof(snapshot->'taxonomies') = 'array'
    AND jsonb_typeof(snapshot->'relations') = 'array'
  )
);

CREATE INDEX content_publications_public_slug_idx
  ON public.content_publications ((snapshot->'content'->>'slug'))
  WHERE is_public;

CREATE INDEX content_publications_public_type_published_idx
  ON public.content_publications ((snapshot->'content'->>'content_type'), published_at DESC)
  WHERE is_public;

ALTER TABLE public.content_publications ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE public.content_publications TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.content_publications TO authenticated;

CREATE POLICY "public and admins can read publication snapshots"
  ON public.content_publications
  FOR SELECT
  TO anon, authenticated
  USING (is_public OR public.is_portfolio_admin());

CREATE POLICY "admins insert publication snapshots"
  ON public.content_publications
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_portfolio_admin());

CREATE POLICY "admins update publication snapshots"
  ON public.content_publications
  FOR UPDATE
  TO authenticated
  USING (public.is_portfolio_admin())
  WITH CHECK (public.is_portfolio_admin());

CREATE POLICY "admins delete publication snapshots"
  ON public.content_publications
  FOR DELETE
  TO authenticated
  USING (public.is_portfolio_admin());

CREATE TRIGGER content_publications_set_updated_at
  BEFORE UPDATE ON public.content_publications
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.build_content_snapshot(p_content_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SET search_path TO ''
AS $function$
DECLARE
  v_snapshot jsonb;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_portfolio_admin() THEN
    RAISE EXCEPTION 'Only portfolio admins can build a content snapshot'
      USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.contents c
    WHERE c.id = p_content_id
      AND c.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Content % does not exist or is deleted', p_content_id
      USING ERRCODE = 'P0002';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.content_media cm
    JOIN public.media_assets ma ON ma.id = cm.media_id
    LEFT JOIN storage.objects so
      ON so.bucket_id = ma.bucket_id
     AND so.name = ma.storage_path
    WHERE cm.content_id = p_content_id
      AND (ma.deleted_at IS NOT NULL OR so.id IS NULL)
  ) OR EXISTS (
    SELECT 1
    FROM public.content_section_media csm
    JOIN public.content_sections s ON s.id = csm.section_id
    JOIN public.media_assets ma ON ma.id = csm.media_id
    LEFT JOIN storage.objects so
      ON so.bucket_id = ma.bucket_id
     AND so.name = ma.storage_path
    WHERE s.content_id = p_content_id
      AND csm.media_id IS NOT NULL
      AND (ma.deleted_at IS NOT NULL OR so.id IS NULL)
  ) OR EXISTS (
    SELECT 1
    FROM public.content_blocks b
    JOIN public.content_sections s ON s.id = b.section_id
    LEFT JOIN public.media_assets ma
      ON ma.id = CASE
        WHEN COALESCE(b.block_data->>'media_id', b.block_data->>'asset_id')
          ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        THEN COALESCE(b.block_data->>'media_id', b.block_data->>'asset_id')::uuid
        ELSE NULL
      END
    LEFT JOIN storage.objects so
      ON so.bucket_id = ma.bucket_id
     AND so.name = ma.storage_path
    WHERE s.content_id = p_content_id
      AND s.is_visible = true
      AND b.block_type IN ('IMAGE', 'IMAGE_CAPTION')
      AND COALESCE(b.block_data->>'media_id', b.block_data->>'asset_id') IS NOT NULL
      AND (ma.id IS NULL OR ma.deleted_at IS NOT NULL OR so.id IS NULL)
  ) THEN
    RAISE EXCEPTION 'Content % references a deleted or missing media object', p_content_id
      USING ERRCODE = '23503';
  END IF;

  WITH c AS (
    SELECT *
    FROM public.contents
    WHERE id = p_content_id
      AND deleted_at IS NULL
  ),
  section_data AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'id', s.id,
          'section_key', s.section_key,
          'title', s.title,
          'section_type', s.section_type,
          'content_data', s.content_data,
          'sort_order', s.sort_order,
          'is_visible', s.is_visible,
          'is_required', s.is_required,
          'source_definition_id', s.source_definition_id,
          'content_blocks', COALESCE((
            SELECT jsonb_agg(
              jsonb_build_object(
                'id', b.id,
                'block_type', b.block_type,
                'block_data', b.block_data,
                'sort_order', b.sort_order
              )
              ORDER BY b.sort_order, b.id
            )
            FROM public.content_blocks b
            WHERE b.section_id = s.id
          ), '[]'::jsonb)
        )
        ORDER BY s.sort_order, s.id
      ),
      '[]'::jsonb
    ) AS value
    FROM public.content_sections s
    JOIN c ON c.id = s.content_id
    WHERE s.is_visible = true
  ),
  media_candidates AS (
    SELECT
      ma.id AS id,
      ma.id AS asset_id,
      NULL::uuid AS section_id,
      cm.usage_type::text AS usage_type,
      NULL::text AS media_role,
      cm.sort_order::integer AS sort_order,
      NULL::text AS source_url,
      NULL::text AS description,
      ma.file_name,
      ma.mime_type,
      ma.alt_text,
      ma.caption,
      ma.bucket_id,
      ma.storage_path,
      1::integer AS priority
    FROM public.content_media cm
    JOIN c ON c.id = cm.content_id
    JOIN public.media_assets ma ON ma.id = cm.media_id

    UNION ALL

    SELECT
      csm.id AS id,
      csm.media_id AS asset_id,
      csm.section_id,
      NULL::text AS usage_type,
      csm.media_role::text AS media_role,
      csm.sort_order::integer AS sort_order,
      csm.source_url,
      csm.description,
      COALESCE(ma.file_name, 'Video embed') AS file_name,
      COALESCE(ma.mime_type, 'video/link') AS mime_type,
      COALESCE(csm.alt_text, ma.alt_text) AS alt_text,
      COALESCE(csm.caption, ma.caption) AS caption,
      ma.bucket_id,
      ma.storage_path,
      2::integer AS priority
    FROM public.content_section_media csm
    JOIN public.content_sections s ON s.id = csm.section_id
    JOIN c ON c.id = s.content_id
    LEFT JOIN public.media_assets ma ON ma.id = csm.media_id
    WHERE s.is_visible = true

    UNION ALL

    SELECT
      ma.id AS id,
      ma.id AS asset_id,
      NULL::uuid AS section_id,
      NULL::text AS usage_type,
      NULL::text AS media_role,
      b.sort_order::integer AS sort_order,
      NULL::text AS source_url,
      NULL::text AS description,
      ma.file_name,
      ma.mime_type,
      ma.alt_text,
      ma.caption,
      ma.bucket_id,
      ma.storage_path,
      3::integer AS priority
    FROM public.content_blocks b
    JOIN public.content_sections s ON s.id = b.section_id
    JOIN c ON c.id = s.content_id
    JOIN public.media_assets ma
      ON ma.id = CASE
        WHEN COALESCE(b.block_data->>'media_id', b.block_data->>'asset_id')
          ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        THEN COALESCE(b.block_data->>'media_id', b.block_data->>'asset_id')::uuid
        ELSE NULL
      END
    WHERE s.is_visible = true
      AND b.block_type IN ('IMAGE', 'IMAGE_CAPTION')
  ),
  media_data AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'id', d.id,
          'asset_id', d.asset_id,
          'file_name', d.file_name,
          'mime_type', d.mime_type,
          'alt_text', d.alt_text,
          'caption', d.caption,
          'url', NULL,
          'usage_type', d.usage_type,
          'section_id', d.section_id,
          'media_role', d.media_role,
          'source_url', d.source_url,
          'description', d.description,
          'sort_order', d.sort_order,
          'bucket_id', d.bucket_id,
          'storage_path', d.storage_path
        )
        ORDER BY d.sort_order NULLS LAST, d.id
      ),
      '[]'::jsonb
    ) AS value
    FROM (
      SELECT DISTINCT ON (id) *
      FROM media_candidates
      ORDER BY id, priority
    ) d
  ),
  media_objects AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'bucket_id', x.bucket_id,
          'storage_path', x.storage_path,
          'media_asset_id', x.media_asset_id
        )
        ORDER BY x.bucket_id, x.storage_path
      ),
      '[]'::jsonb
    ) AS value
    FROM (
      SELECT DISTINCT ON (bucket_id, storage_path)
        bucket_id,
        storage_path,
        asset_id AS media_asset_id
      FROM media_candidates
      WHERE bucket_id IS NOT NULL
        AND storage_path IS NOT NULL
      ORDER BY bucket_id, storage_path, asset_id
    ) x
  ),
  taxonomy_data AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'id', t.id,
          'taxonomy_type', t.taxonomy_type,
          'name', t.name,
          'slug', t.slug,
          'description', t.description
        )
        ORDER BY t.taxonomy_type, t.name
      ),
      '[]'::jsonb
    ) AS value
    FROM public.content_taxonomies ct
    JOIN c ON c.id = ct.content_id
    JOIN public.taxonomies t ON t.id = ct.taxonomy_id
  ),
  relation_data AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'id', r.id,
          'relation_type', r.relation_type,
          'sort_order', r.sort_order,
          'target_content', jsonb_build_object(
            'id', target.id,
            'content_type', target.content_type,
            'title', target.title,
            'slug', target.slug
          )
        )
        ORDER BY r.sort_order, r.id
      ),
      '[]'::jsonb
    ) AS value
    FROM public.content_relations r
    JOIN c ON c.id = r.source_content_id
    JOIN public.contents target ON target.id = r.target_content_id
    WHERE target.publication_status = 'PUBLISHED'
      AND target.deleted_at IS NULL
  )
  SELECT jsonb_build_object(
    'schema_version', 1,
    'content', jsonb_build_object(
      'id', c.id,
      'content_type', c.content_type,
      'title', c.title,
      'slug', c.slug,
      'subtitle', c.subtitle,
      'description', c.description,
      'excerpt', c.excerpt,
      'seo_title', c.seo_title,
      'seo_description', c.seo_description,
      'published_at', c.published_at,
      'template_version_id', c.template_version_id
    ),
    'sections', section_data.value,
    'media', media_data.value,
    'media_objects', media_objects.value,
    'taxonomies', taxonomy_data.value,
    'relations', relation_data.value
  )
  INTO v_snapshot
  FROM c
  CROSS JOIN section_data
  CROSS JOIN media_data
  CROSS JOIN media_objects
  CROSS JOIN taxonomy_data
  CROSS JOIN relation_data;

  IF v_snapshot IS NULL THEN
    RAISE EXCEPTION 'Unable to build snapshot for content %', p_content_id
      USING ERRCODE = 'P0002';
  END IF;

  RETURN v_snapshot;
END;
$function$;

REVOKE ALL ON FUNCTION public.build_content_snapshot(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.build_content_snapshot(uuid) TO authenticated;

DO $$
DECLARE
  v_missing_published_at integer;
  v_expected integer;
  v_actual integer;
BEGIN
  SELECT count(*)::integer
  INTO v_missing_published_at
  FROM public.contents
  WHERE publication_status = 'PUBLISHED'
    AND deleted_at IS NULL
    AND published_at IS NULL;

  IF v_missing_published_at > 0 THEN
    RAISE EXCEPTION 'Cannot backfill publication snapshots: % published contents have no published_at', v_missing_published_at;
  END IF;
END;
$$;

INSERT INTO public.content_publications (
  content_id,
  revision_id,
  snapshot,
  published_at,
  is_public
)
SELECT
  c.id,
  NULL,
  public.build_content_snapshot(c.id),
  c.published_at,
  true
FROM public.contents c
WHERE c.publication_status = 'PUBLISHED'
  AND c.deleted_at IS NULL;

DO $$
DECLARE
  v_expected integer;
  v_actual integer;
BEGIN
  SELECT count(*)::integer
  INTO v_expected
  FROM public.contents
  WHERE publication_status = 'PUBLISHED'
    AND deleted_at IS NULL;

  SELECT count(*)::integer
  INTO v_actual
  FROM public.content_publications
  WHERE is_public = true;

  IF v_expected <> v_actual THEN
    RAISE EXCEPTION 'Publication snapshot backfill mismatch: expected %, found %', v_expected, v_actual;
  END IF;
END;
$$;
