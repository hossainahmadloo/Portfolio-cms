-- Transactional revision recording and manual publication.
-- Existing revision snapshots are not rewritten.

CREATE OR REPLACE FUNCTION public.record_content_revision(
  p_content_id uuid,
  p_revision_type text DEFAULT 'MANUAL_SAVE',
  p_change_summary text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO ''
AS $function$
DECLARE
  v_previous_id uuid;
  v_previous_number integer;
  v_revision_number integer;
  v_revision_id uuid;
  v_snapshot jsonb;
BEGIN
  IF current_user <> 'postgres'
     AND public.is_portfolio_admin() IS NOT TRUE THEN
    RAISE EXCEPTION 'Only portfolio admins can record content revisions'
      USING ERRCODE = '42501';
  END IF;

  IF p_revision_type NOT IN ('MANUAL_SAVE', 'PUBLISH', 'RESTORE', 'ARCHIVE', 'AUTOSAVE') THEN
    RAISE EXCEPTION 'Unsupported revision type: %', p_revision_type
      USING ERRCODE = '22023';
  END IF;

  PERFORM 1 FROM public.contents c WHERE c.id = p_content_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Content % does not exist', p_content_id USING ERRCODE = 'P0002';
  END IF;

  SELECT r.id, r.revision_number
  INTO v_previous_id, v_previous_number
  FROM public.content_revisions r
  WHERE r.content_id = p_content_id
  ORDER BY r.revision_number DESC
  LIMIT 1;

  v_revision_number := COALESCE(v_previous_number, 0) + 1;
  v_snapshot := public.build_content_revision_snapshot(p_content_id);

  INSERT INTO public.content_revisions (
    content_id, revision_number, revision_type, snapshot,
    change_summary, based_on_revision_id, created_by, is_restorable
  )
  VALUES (
    p_content_id, v_revision_number, p_revision_type, v_snapshot,
    p_change_summary, v_previous_id, auth.uid(), true
  )
  RETURNING id INTO v_revision_id;

  RETURN jsonb_build_object(
    'revision_id', v_revision_id,
    'revision_number', v_revision_number,
    'based_on_revision_id', v_previous_id,
    'revision_type', p_revision_type,
    'is_restorable', true
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.record_content_revision(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_content_revision(uuid, text, text) TO authenticated;

COMMENT ON FUNCTION public.record_content_revision(uuid, text, text) IS
  'Creates a complete schema-version-1 revision under a content-row lock.';

CREATE OR REPLACE FUNCTION public.save_content_metadata(
  p_content_id uuid,
  p_payload jsonb,
  p_change_summary text DEFAULT 'Content metadata saved'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO ''
AS $function$
DECLARE
  v_content public.contents%ROWTYPE;
  v_revision jsonb;
BEGIN
  IF current_user <> 'postgres'
     AND public.is_portfolio_admin() IS NOT TRUE THEN
    RAISE EXCEPTION 'Only portfolio admins can save content metadata'
      USING ERRCODE = '42501';
  END IF;

  IF jsonb_typeof(p_payload) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'Metadata payload must be a JSON object'
      USING ERRCODE = '22023';
  END IF;

  IF p_payload ?| ARRAY['publication_status', 'published_at', 'scheduled_at', 'deleted_at'] THEN
    RAISE EXCEPTION 'Publication lifecycle fields cannot be changed through Save'
      USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_content
  FROM public.contents c
  WHERE c.id = p_content_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Content % does not exist', p_content_id USING ERRCODE = 'P0002';
  END IF;

  IF v_content.deleted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Archived content cannot be edited' USING ERRCODE = '55000';
  END IF;

  UPDATE public.contents
  SET
    content_type = CASE WHEN p_payload ? 'content_type' THEN p_payload->>'content_type' ELSE content_type END,
    internal_name = CASE WHEN p_payload ? 'internal_name' THEN p_payload->>'internal_name' ELSE internal_name END,
    title = CASE WHEN p_payload ? 'title' THEN p_payload->>'title' ELSE title END,
    slug = CASE WHEN p_payload ? 'slug' THEN p_payload->>'slug' ELSE slug END,
    subtitle = CASE WHEN p_payload ? 'subtitle' THEN p_payload->>'subtitle' ELSE subtitle END,
    description = CASE WHEN p_payload ? 'description' THEN p_payload->>'description' ELSE description END,
    excerpt = CASE WHEN p_payload ? 'excerpt' THEN p_payload->>'excerpt' ELSE excerpt END,
    seo_title = CASE WHEN p_payload ? 'seo_title' THEN p_payload->>'seo_title' ELSE seo_title END,
    seo_description = CASE WHEN p_payload ? 'seo_description' THEN p_payload->>'seo_description' ELSE seo_description END,
    template_version_id = CASE
      WHEN p_payload ? 'template_version_id' THEN NULLIF(p_payload->>'template_version_id', '')::uuid
      ELSE template_version_id
    END,
    updated_at = now()
  WHERE id = p_content_id;

  v_revision := public.record_content_revision(
    p_content_id, 'MANUAL_SAVE', p_change_summary
  );

  RETURN jsonb_build_object('content_id', p_content_id) || v_revision;
END;
$function$;

REVOKE ALL ON FUNCTION public.save_content_metadata(uuid, jsonb, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_content_metadata(uuid, jsonb, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.publish_content(
  p_content_id uuid,
  p_change_summary text DEFAULT 'Published from CMS'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO ''
AS $function$
DECLARE
  v_content public.contents%ROWTYPE;
  v_published_at timestamptz := now();
  v_revision jsonb;
  v_public_snapshot jsonb;
BEGIN
  IF current_user <> 'postgres'
     AND public.is_portfolio_admin() IS NOT TRUE THEN
    RAISE EXCEPTION 'Only portfolio admins can publish content'
      USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_content
  FROM public.contents c
  WHERE c.id = p_content_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Content % does not exist', p_content_id USING ERRCODE = 'P0002';
  END IF;

  IF v_content.deleted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Archived content cannot be published' USING ERRCODE = '55000';
  END IF;

  IF NULLIF(btrim(v_content.title), '') IS NULL
     OR NULLIF(btrim(v_content.slug), '') IS NULL THEN
    RAISE EXCEPTION 'Content title and slug are required before publishing'
      USING ERRCODE = '23514';
  END IF;

  UPDATE public.contents
  SET publication_status = 'PUBLISHED',
      published_at = v_published_at,
      scheduled_at = NULL,
      updated_at = v_published_at
  WHERE id = p_content_id;

  v_revision := public.record_content_revision(
    p_content_id, 'PUBLISH', p_change_summary
  );

  v_public_snapshot := public.build_content_snapshot(p_content_id);

  INSERT INTO public.content_publications (
    content_id, revision_id, snapshot, published_at, is_public
  )
  VALUES (
    p_content_id,
    (v_revision->>'revision_id')::uuid,
    v_public_snapshot,
    v_published_at,
    true
  )
  ON CONFLICT (content_id) DO UPDATE
  SET revision_id = EXCLUDED.revision_id,
      snapshot = EXCLUDED.snapshot,
      published_at = EXCLUDED.published_at,
      is_public = true,
      updated_at = now();

  RETURN v_revision || jsonb_build_object(
    'content_id', p_content_id,
    'published_at', v_published_at,
    'snapshot_schema_version', v_public_snapshot->>'schema_version'
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.publish_content(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.publish_content(uuid, text) TO authenticated;
