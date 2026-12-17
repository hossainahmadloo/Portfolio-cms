-- Scheduled publication and archive lifecycle.
-- Every lifecycle transition records a complete revision; due publication reuses publish_content.

CREATE OR REPLACE FUNCTION public.schedule_content(
  p_content_id uuid,
  p_scheduled_at timestamptz,
  p_change_summary text DEFAULT 'Publication scheduled'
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
    RAISE EXCEPTION 'Only portfolio admins can schedule content'
      USING ERRCODE = '42501';
  END IF;

  IF p_scheduled_at IS NULL OR p_scheduled_at <= now() THEN
    RAISE EXCEPTION 'Scheduled publication time must be in the future'
      USING ERRCODE = '22007';
  END IF;

  SELECT * INTO v_content
  FROM public.contents c
  WHERE c.id = p_content_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Content % does not exist', p_content_id USING ERRCODE = 'P0002';
  END IF;

  IF v_content.deleted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Archived content cannot be scheduled' USING ERRCODE = '55000';
  END IF;

  UPDATE public.contents
  SET publication_status = 'SCHEDULED',
      scheduled_at = p_scheduled_at,
      updated_at = now()
  WHERE id = p_content_id;

  v_revision := public.record_content_revision(
    p_content_id, 'MANUAL_SAVE', p_change_summary
  );

  RETURN jsonb_build_object(
    'content_id', p_content_id,
    'scheduled_at', p_scheduled_at
  ) || v_revision;
END;
$function$;

REVOKE ALL ON FUNCTION public.schedule_content(uuid, timestamptz, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.schedule_content(uuid, timestamptz, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.archive_content(
  p_content_id uuid,
  p_change_summary text DEFAULT 'Content archived'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO ''
AS $function$
DECLARE
  v_content public.contents%ROWTYPE;
  v_revision jsonb;
  v_archived_at timestamptz := now();
BEGIN
  IF current_user <> 'postgres'
     AND public.is_portfolio_admin() IS NOT TRUE THEN
    RAISE EXCEPTION 'Only portfolio admins can archive content'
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
    RAISE EXCEPTION 'Content is already archived' USING ERRCODE = '55000';
  END IF;

  -- Capture the complete pre-archive state in the same transaction.
  v_revision := public.record_content_revision(
    p_content_id, 'ARCHIVE', p_change_summary
  );

  UPDATE public.contents
  SET publication_status = 'ARCHIVED',
      scheduled_at = NULL,
      deleted_at = v_archived_at,
      updated_at = v_archived_at
  WHERE id = p_content_id;

  UPDATE public.content_publications
  SET is_public = false, updated_at = now()
  WHERE content_id = p_content_id;

  RETURN jsonb_build_object(
    'content_id', p_content_id,
    'archived_at', v_archived_at
  ) || v_revision;
END;
$function$;

REVOKE ALL ON FUNCTION public.archive_content(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.archive_content(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.publish_due_content()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO ''
AS $function$
DECLARE
  v_item record;
  v_published_ids uuid[] := ARRAY[]::uuid[];
  v_failed_ids uuid[] := ARRAY[]::uuid[];
BEGIN
  IF current_user <> 'postgres' THEN
    RAISE EXCEPTION 'Scheduled publication runner must execute as postgres'
      USING ERRCODE = '42501';
  END IF;

  FOR v_item IN
    SELECT c.id
    FROM public.contents c
    WHERE c.publication_status = 'SCHEDULED'
      AND c.scheduled_at IS NOT NULL
      AND c.scheduled_at <= now()
      AND c.deleted_at IS NULL
    ORDER BY c.scheduled_at, c.id
    FOR UPDATE SKIP LOCKED
  LOOP
    BEGIN
      PERFORM public.publish_content(v_item.id, 'Scheduled publication');
      v_published_ids := array_append(v_published_ids, v_item.id);
    EXCEPTION WHEN OTHERS THEN
      v_failed_ids := array_append(v_failed_ids, v_item.id);
      RAISE WARNING 'Scheduled publication failed for content %: %', v_item.id, SQLERRM;
    END;
  END LOOP;

  RETURN jsonb_build_object(
    'published_count', cardinality(v_published_ids),
    'published_ids', to_jsonb(v_published_ids),
    'failed_ids', to_jsonb(v_failed_ids)
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.publish_due_content() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.publish_due_content() TO postgres;

COMMENT ON FUNCTION public.publish_due_content() IS
  'Publishes due scheduled content through the same revision-and-snapshot transaction as manual publication. Failed items are logged and do not block other due items.';

DO $$
DECLARE
  v_job_id bigint;
BEGIN
  SELECT j.jobid INTO v_job_id
  FROM cron.job j
  WHERE j.jobname = 'portfolio-cms-publish-due'
  ORDER BY j.jobid
  LIMIT 1;

  IF v_job_id IS NULL THEN
    PERFORM cron.schedule(
      'portfolio-cms-publish-due',
      '* * * * *',
      'select public.publish_due_content();'
    );
  ELSE
    PERFORM cron.alter_job(
      job_id := v_job_id,
      command := 'select public.publish_due_content();'
    );
  END IF;
END;
$$;
