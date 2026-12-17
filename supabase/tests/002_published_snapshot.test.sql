BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;

SELECT plan(23);

SELECT ok(
  to_regprocedure('public.build_content_snapshot(uuid)') IS NOT NULL,
  'publication snapshot builder exists'
);

SELECT is(
  public.build_content_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->>'schema_version',
  '1',
  'snapshot schema version is 1'
);

SELECT is(
  public.build_content_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'content'->>'slug',
  'cms-hardening-test-2026-12-17',
  'snapshot contains the fixture slug'
);

SELECT ok(
  NOT (
    public.build_content_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'content'
    ? 'internal_name'
  ),
  'public snapshot excludes internal_name'
);

SELECT is(
  jsonb_array_length(public.build_content_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'sections'),
  1,
  'snapshot contains the visible fixture section'
);

SELECT is(
  public.build_content_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'sections'->0->>'section_key',
  'body',
  'snapshot preserves section key'
);

SELECT is(
  jsonb_array_length(public.build_content_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'sections'->0->'content_blocks'),
  1,
  'snapshot contains the section content block'
);

SELECT is(
  public.build_content_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'sections'->0->'content_blocks'->0->>'block_type',
  'IMAGE',
  'snapshot preserves block type'
);

SELECT is(
  jsonb_array_length(public.build_content_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'media'),
  1,
  'snapshot contains the section media reference'
);

SELECT is(
  public.build_content_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'media'->0->>'media_role',
  'VIDEO_EMBED',
  'snapshot preserves video embed role'
);

SELECT is(
  public.build_content_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'media'->0->>'source_url',
  'https://example.com/cms-hardening-test-video',
  'snapshot preserves external video source'
);

SELECT ok(
  public.build_content_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'media'->0->'url' = 'null'::jsonb,
  'snapshot does not store a signed media URL'
);

SELECT is(
  jsonb_array_length(public.build_content_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'media_objects'),
  0,
  'external video fixture creates no Storage object reference'
);

SELECT is(
  jsonb_array_length(public.build_content_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'taxonomies'),
  1,
  'snapshot contains the fixture taxonomy'
);

SELECT is(
  jsonb_array_length(public.build_content_snapshot('00000000-0000-4000-8000-00000000c001'::uuid)->'relations'),
  0,
  'snapshot contains an empty relation list when no relation exists'
);

SELECT is(
  (SELECT count(*)::integer
   FROM public.content_publications
   WHERE content_id = '00000000-0000-4000-8000-00000000c001'::uuid),
  0,
  'Draft fixture is not backfilled as a publication'
);

SET LOCAL ROLE anon;

SELECT is(
  (SELECT count(*)::integer
   FROM public.content_publications
   WHERE content_id = '00000000-0000-4000-8000-00000000c001'::uuid),
  0,
  'anonymous role cannot read a Draft publication snapshot'
);

RESET ROLE;

UPDATE public.contents
SET publication_status = 'PUBLISHED',
    published_at = now()
WHERE id = '00000000-0000-4000-8000-00000000c001'::uuid;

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
WHERE c.id = '00000000-0000-4000-8000-00000000c001'::uuid
  AND c.publication_status = 'PUBLISHED'
  AND c.deleted_at IS NULL;

SELECT is(
  (SELECT count(*)::integer
   FROM public.content_publications
   WHERE content_id = '00000000-0000-4000-8000-00000000c001'::uuid),
  1,
  'publication backfill pattern creates one snapshot'
);

SELECT ok(
  (SELECT revision_id IS NULL
   FROM public.content_publications
   WHERE content_id = '00000000-0000-4000-8000-00000000c001'::uuid),
  'legacy snapshot can have a null revision reference'
);

SELECT ok(
  (SELECT is_public
   FROM public.content_publications
   WHERE content_id = '00000000-0000-4000-8000-00000000c001'::uuid),
  'backfilled publication is public'
);

SELECT ok(
  (SELECT published_at IS NOT NULL
   FROM public.content_publications
   WHERE content_id = '00000000-0000-4000-8000-00000000c001'::uuid),
  'publication timestamp is preserved'
);

SELECT is(
  (SELECT snapshot->'content'->>'id'
   FROM public.content_publications
   WHERE content_id = '00000000-0000-4000-8000-00000000c001'::uuid),
  '00000000-0000-4000-8000-00000000c001',
  'snapshot content ID matches publication row'
);

SET LOCAL ROLE anon;

SELECT is(
  (SELECT count(*)::integer
   FROM public.content_publications
   WHERE content_id = '00000000-0000-4000-8000-00000000c001'::uuid),
  1,
  'anonymous role can read an active public snapshot'
);

RESET ROLE;

SELECT * FROM finish();

ROLLBACK;
