-- Add an explicit restore-safety flag without rewriting legacy revision snapshots.
-- Existing revisions remain non-restorable because their snapshots omit media and relationships.

ALTER TABLE public.content_revisions
  ADD COLUMN is_restorable boolean NOT NULL DEFAULT false;

ALTER TABLE public.content_revisions
  ADD CONSTRAINT content_revisions_restorable_snapshot_check
  CHECK ((
    NOT is_restorable
    OR (
      jsonb_typeof(snapshot) = 'object'
      AND snapshot->>'schema_version' = '1'
      AND jsonb_typeof(snapshot->'content') = 'object'
      AND snapshot->'content'->>'id' = content_id::text
      AND jsonb_typeof(snapshot->'sections') = 'array'
      AND jsonb_typeof(snapshot->'content_media') = 'array'
      AND jsonb_typeof(snapshot->'section_media') = 'array'
      AND jsonb_typeof(snapshot->'media_objects') = 'array'
      AND jsonb_typeof(snapshot->'taxonomies') = 'array'
      AND jsonb_typeof(snapshot->'relations') = 'array'
    )
  ) IS TRUE);

COMMENT ON COLUMN public.content_revisions.is_restorable IS
  'True only when snapshot is a complete schema_version 1 snapshot and can be safely restored. Legacy incomplete snapshots remain false.';

CREATE OR REPLACE FUNCTION public.build_content_revision_snapshot(p_content_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SET search_path TO ''
AS $function$
DECLARE
  v_snapshot jsonb;
BEGIN
  IF current_user <> 'postgres'
     AND public.is_portfolio_admin() IS NOT TRUE THEN
    RAISE EXCEPTION 'Only portfolio admins can build a revision snapshot'
      USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.contents c
    WHERE c.id = p_content_id
  ) THEN
    RAISE EXCEPTION 'Content % does not exist', p_content_id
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
  ),
  section_data AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'id', s.id,
          'content_id', s.content_id,
          'section_key', s.section_key,
          'section_type', s.section_type,
          'title', s.title,
          'content_data', s.content_data,
          'sort_order', s.sort_order,
          'is_visible', s.is_visible,
          'is_required', s.is_required,
          'source_definition_id', s.source_definition_id,
          'created_at', s.created_at,
          'updated_at', s.updated_at,
          'content_blocks', COALESCE((
            SELECT jsonb_agg(
              jsonb_build_object(
                'id', b.id,
                'section_id', b.section_id,
                'block_type', b.block_type,
                'block_data', b.block_data,
                'sort_order', b.sort_order,
                'created_at', b.created_at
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
  ),
  content_media_data AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'content_id', cm.content_id,
          'media_id', cm.media_id,
          'usage_type', cm.usage_type,
          'sort_order', cm.sort_order,
          'media_asset', jsonb_build_object(
            'id', ma.id,
            'bucket_id', ma.bucket_id,
            'storage_path', ma.storage_path,
            'file_name', ma.file_name,
            'mime_type', ma.mime_type,
            'file_size', ma.file_size,
            'alt_text', ma.alt_text,
            'caption', ma.caption,
            'width', ma.width,
            'height', ma.height,
            'metadata', ma.metadata,
            'uploaded_by', ma.uploaded_by,
            'created_at', ma.created_at
          )
        )
        ORDER BY cm.sort_order, cm.media_id
      ),
      '[]'::jsonb
    ) AS value
    FROM public.content_media cm
    JOIN c ON c.id = cm.content_id
    JOIN public.media_assets ma ON ma.id = cm.media_id
  ),
  section_media_data AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'id', csm.id,
          'section_id', csm.section_id,
          'media_id', csm.media_id,
          'media_role', csm.media_role,
          'sort_order', csm.sort_order,
          'caption', csm.caption,
          'description', csm.description,
          'alt_text', csm.alt_text,
          'source_url', csm.source_url,
          'metadata', csm.metadata,
          'created_at', csm.created_at,
          'updated_at', csm.updated_at,
          'media_asset', CASE
            WHEN ma.id IS NULL THEN NULL
            ELSE jsonb_build_object(
              'id', ma.id,
              'bucket_id', ma.bucket_id,
              'storage_path', ma.storage_path,
              'file_name', ma.file_name,
              'mime_type', ma.mime_type,
              'file_size', ma.file_size,
              'alt_text', ma.alt_text,
              'caption', ma.caption,
              'width', ma.width,
              'height', ma.height,
              'metadata', ma.metadata,
              'uploaded_by', ma.uploaded_by,
              'created_at', ma.created_at
            )
          END
        )
        ORDER BY csm.sort_order, csm.id
      ),
      '[]'::jsonb
    ) AS value
    FROM public.content_section_media csm
    JOIN public.content_sections s ON s.id = csm.section_id
    JOIN c ON c.id = s.content_id
    LEFT JOIN public.media_assets ma ON ma.id = csm.media_id
  ),
  media_asset_refs AS (
    SELECT ma.id AS media_asset_id, ma.bucket_id, ma.storage_path
    FROM public.content_media cm
    JOIN c ON c.id = cm.content_id
    JOIN public.media_assets ma ON ma.id = cm.media_id

    UNION

    SELECT ma.id AS media_asset_id, ma.bucket_id, ma.storage_path
    FROM public.content_section_media csm
    JOIN public.content_sections s ON s.id = csm.section_id
    JOIN c ON c.id = s.content_id
    JOIN public.media_assets ma ON ma.id = csm.media_id
    WHERE csm.media_id IS NOT NULL

    UNION

    SELECT ma.id AS media_asset_id, ma.bucket_id, ma.storage_path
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
    WHERE b.block_type IN ('IMAGE', 'IMAGE_CAPTION')
  ),
  media_objects AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'media_asset_id', x.media_asset_id,
          'bucket_id', x.bucket_id,
          'storage_path', x.storage_path
        )
        ORDER BY x.bucket_id, x.storage_path
      ),
      '[]'::jsonb
    ) AS value
    FROM (
      SELECT DISTINCT ON (bucket_id, storage_path)
        media_asset_id,
        bucket_id,
        storage_path
      FROM media_asset_refs
      ORDER BY bucket_id, storage_path, media_asset_id
    ) x
  ),
  taxonomy_data AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'taxonomy_id', t.id,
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
          'target_content_id', r.target_content_id,
          'relation_type', r.relation_type,
          'sort_order', r.sort_order,
          'created_at', r.created_at
        )
        ORDER BY r.sort_order, r.id
      ),
      '[]'::jsonb
    ) AS value
    FROM public.content_relations r
    JOIN c ON c.id = r.source_content_id
  )
  SELECT jsonb_build_object(
    'schema_version', 1,
    'content', jsonb_build_object(
      'id', c.id,
      'content_type', c.content_type,
      'internal_name', c.internal_name,
      'title', c.title,
      'slug', c.slug,
      'subtitle', c.subtitle,
      'description', c.description,
      'excerpt', c.excerpt,
      'seo_title', c.seo_title,
      'seo_description', c.seo_description,
      'publication_status', c.publication_status,
      'published_at', c.published_at,
      'scheduled_at', c.scheduled_at,
      'template_version_id', c.template_version_id,
      'created_by', c.created_by,
      'created_at', c.created_at,
      'updated_at', c.updated_at,
      'deleted_at', c.deleted_at
    ),
    'sections', section_data.value,
    'content_media', content_media_data.value,
    'section_media', section_media_data.value,
    'media_objects', media_objects.value,
    'taxonomies', taxonomy_data.value,
    'relations', relation_data.value
  )
  INTO v_snapshot
  FROM c
  CROSS JOIN section_data
  CROSS JOIN content_media_data
  CROSS JOIN section_media_data
  CROSS JOIN media_objects
  CROSS JOIN taxonomy_data
  CROSS JOIN relation_data;

  IF v_snapshot IS NULL THEN
    RAISE EXCEPTION 'Unable to build revision snapshot for content %', p_content_id
      USING ERRCODE = 'P0002';
  END IF;

  RETURN v_snapshot;
END;
$function$;

REVOKE ALL ON FUNCTION public.build_content_revision_snapshot(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.build_content_revision_snapshot(uuid) TO authenticated;
