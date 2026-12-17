BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;

SELECT plan(22);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'content_revisions'
      AND column_name = 'is_restorable'
  ),
  'content_revisions has an explicit restore-safety flag'
);

SELECT ok(
  (SELECT is_restorable = false
   FROM public.content_revisions
   WHERE id = '00000000-0000-4000-8000-00000000c006'::uuid),
  'legacy incomplete revision remains non-restorable'
);

SELECT ok(
  to_regprocedure('public.build_content_revision_snapshot(uuid)') IS NOT NULL,
  'complete revision snapshot builder exists'
);

SELECT is(
  public.build_content_revision_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->>'schema_version',
  '1',
  'revision snapshot uses schema version 1'
);

SELECT is(
  public.build_content_revision_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'content'->>'id',
  '00000000-0000-4000-8000-00000000c001',
  'revision snapshot preserves content ID'
);

SELECT is(
  public.build_content_revision_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'content'->>'internal_name',
  'CMS_HARDENING_TEST_2026_12_17',
  'private revision snapshot includes internal content metadata'
);

SELECT is(
  public.build_content_revision_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'content'->>'publication_status',
  'DRAFT',
  'revision snapshot preserves working publication status'
);

SELECT is(
  jsonb_array_length(public.build_content_revision_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'sections'),
  1,
  'revision snapshot includes the section'
);

SELECT is(
  jsonb_array_length(public.build_content_revision_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'sections'->0->'content_blocks'),
  1,
  'revision snapshot includes ordered content blocks'
);

SELECT is(
  jsonb_array_length(public.build_content_revision_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'content_media'),
  0,
  'revision snapshot includes an empty content-media list'
);

SELECT is(
  jsonb_array_length(public.build_content_revision_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'section_media'),
  1,
  'revision snapshot includes section media associations'
);

SELECT is(
  public.build_content_revision_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'section_media'->0->>'media_role',
  'VIDEO_EMBED',
  'revision snapshot preserves the video embed role'
);

SELECT is(
  public.build_content_revision_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'section_media'->0->>'source_url',
  'https://example.com/cms-hardening-test-video',
  'revision snapshot preserves the external video URL'
);

SELECT is(
  jsonb_array_length(public.build_content_revision_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'media_objects'),
  0,
  'revision snapshot has no Storage objects for external-only fixture media'
);

SELECT is(
  jsonb_array_length(public.build_content_revision_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'taxonomies'),
  1,
  'revision snapshot includes taxonomy associations'
);

SELECT is(
  jsonb_array_length(public.build_content_revision_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'relations'),
  0,
  'revision snapshot includes an empty relation list'
);

SELECT ok(
  NOT has_function_privilege(
    'anon',
    'public.build_content_revision_snapshot(uuid)',
    'EXECUTE'
  ),
  'anonymous role cannot execute the private revision snapshot builder'
);

INSERT INTO public.content_revisions (
  id,
  content_id,
  revision_number,
  revision_type,
  snapshot,
  change_summary,
  based_on_revision_id,
  is_restorable
)
VALUES (
  '00000000-0000-4000-8000-00000000c007'::uuid,
  '00000000-0000-4000-8000-00000000c001'::uuid,
  2,
  'MANUAL_SAVE',
  public.build_content_revision_snapshot('00000000-0000-4000-8000-00000000c001'::uuid),
  'Complete revision snapshot fixture',
  '00000000-0000-4000-8000-00000000c006'::uuid,
  true
);

SELECT ok(
  (SELECT is_restorable
   FROM public.content_revisions
   WHERE id = '00000000-0000-4000-8000-00000000c007'::uuid),
  'new complete revision is marked restorable'
);

SELECT is(
  (SELECT revision_number
   FROM public.content_revisions
   WHERE id = '00000000-0000-4000-8000-00000000c007'::uuid),
  2,
  'new revision number follows the previous revision'
);

SELECT is(
  (SELECT based_on_revision_id::text
   FROM public.content_revisions
   WHERE id = '00000000-0000-4000-8000-00000000c007'::uuid),
  '00000000-0000-4000-8000-00000000c006',
  'new revision links to its predecessor'
);

SELECT is(
  (SELECT snapshot->>'schema_version'
   FROM public.content_revisions
   WHERE id = '00000000-0000-4000-8000-00000000c007'::uuid),
  '1',
  'stored revision has the complete snapshot version'
);

DO $$
BEGIN
  BEGIN
    INSERT INTO public.content_revisions (
      id,
      content_id,
      revision_number,
      revision_type,
      snapshot,
      change_summary,
      is_restorable
    )
    VALUES (
      '00000000-0000-4000-8000-00000000c008'::uuid,
      '00000000-0000-4000-8000-00000000c001'::uuid,
      3,
      'MANUAL_SAVE',
      jsonb_build_object('content', jsonb_build_object('id', '00000000-0000-4000-8000-00000000c001'), 'sections', '[]'::jsonb),
      'Invalid incomplete restorable fixture',
      true
    );

    RAISE EXCEPTION 'Expected incomplete restorable snapshot to be rejected';
  EXCEPTION
    WHEN check_violation THEN
      NULL;
  END;
END;
$$;

SELECT ok(
  true,
  'database rejects an incomplete snapshot marked restorable'
);

SELECT * FROM finish();

ROLLBACK;
