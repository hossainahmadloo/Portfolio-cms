BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;

SELECT plan(25);

SELECT ok(
  to_regprocedure('public.record_content_revision(uuid,text,text)') IS NOT NULL,
  'transactional revision recorder exists'
);

SELECT ok(
  to_regprocedure('public.save_content_metadata(uuid,jsonb,text)') IS NOT NULL,
  'working-copy metadata save function exists'
);

SELECT ok(
  to_regprocedure('public.publish_content(uuid,text)') IS NOT NULL,
  'atomic manual publication function exists'
);

SELECT ok(
  NOT has_function_privilege('anon', 'public.record_content_revision(uuid,text,text)', 'EXECUTE'),
  'anonymous role cannot record private revisions'
);

SELECT ok(
  NOT has_function_privilege('anon', 'public.save_content_metadata(uuid,jsonb,text)', 'EXECUTE'),
  'anonymous role cannot save content metadata'
);

SELECT ok(
  NOT has_function_privilege('anon', 'public.publish_content(uuid,text)', 'EXECUTE'),
  'anonymous role cannot publish content'
);

SELECT is(
  public.save_content_metadata(
    '00000000-0000-4000-8000-00000000c001'::uuid,
    jsonb_build_object(
      'title', 'Saved before publish',
      'slug', 'cms-hardening-test-saved'
    ),
    'CI: save working copy'
  )->>'is_restorable',
  'true',
  'Save creates a complete restorable revision'
);

SELECT is(
  (SELECT publication_status
   FROM public.contents
   WHERE id = '00000000-0000-4000-8000-00000000c001'::uuid),
  'DRAFT',
  'Save does not change publication status'
);

SELECT is(
  (SELECT count(*)::integer
   FROM public.content_publications
   WHERE content_id = '00000000-0000-4000-8000-00000000c001'::uuid),
  0,
  'Save does not create or replace a public snapshot'
);

SELECT is(
  (SELECT revision_type
   FROM public.content_revisions
   WHERE content_id = '00000000-0000-4000-8000-00000000c001'::uuid
   ORDER BY revision_number DESC
   LIMIT 1),
  'MANUAL_SAVE',
  'Save records a MANUAL_SAVE revision'
);

SELECT is(
  (SELECT based_on_revision_id::text
   FROM public.content_revisions
   WHERE content_id = '00000000-0000-4000-8000-00000000c001'::uuid
   ORDER BY revision_number DESC
   LIMIT 1),
  '00000000-0000-4000-8000-00000000c006',
  'first new revision links to the existing legacy revision'
);

DO $$
BEGIN
  BEGIN
    PERFORM public.save_content_metadata(
      '00000000-0000-4000-8000-00000000c001'::uuid,
      jsonb_build_object('publication_status', 'PUBLISHED'),
      'This must be rejected'
    );
    RAISE EXCEPTION 'Expected Save to reject publication lifecycle fields';
  EXCEPTION
    WHEN SQLSTATE '22023' THEN
      NULL;
  END;
END;
$$;

SELECT ok(
  true,
  'Save rejects publication lifecycle fields instead of publishing'
);

SELECT is(
  public.publish_content(
    '00000000-0000-4000-8000-00000000c001'::uuid,
    'CI: manual publish'
  )->>'revision_type',
  'PUBLISH',
  'Publish creates a PUBLISH revision'
);

SELECT is(
  (SELECT publication_status
   FROM public.contents
   WHERE id = '00000000-0000-4000-8000-00000000c001'::uuid),
  'PUBLISHED',
  'Publish changes the working status to PUBLISHED'
);

SELECT ok(
  (SELECT published_at IS NOT NULL
   FROM public.contents
   WHERE id = '00000000-0000-4000-8000-00000000c001'::uuid),
  'Publish sets published_at'
);

SELECT ok(
  (SELECT is_public
   FROM public.content_publications
   WHERE content_id = '00000000-0000-4000-8000-00000000c001'::uuid),
  'Publish activates the public snapshot'
);

SELECT is(
  (SELECT cr.revision_type
   FROM public.content_revisions cr
   JOIN public.content_publications cp ON cp.revision_id = cr.id
   WHERE cp.content_id = '00000000-0000-4000-8000-00000000c001'::uuid),
  'PUBLISH',
  'public snapshot points to the PUBLISH revision'
);

SELECT is(
  (SELECT snapshot->'content'->>'title'
   FROM public.content_publications
   WHERE content_id = '00000000-0000-4000-8000-00000000c001'::uuid),
  'Saved before publish',
  'public snapshot captures the published working title'
);

SELECT is(
  public.save_content_metadata(
    '00000000-0000-4000-8000-00000000c001'::uuid,
    jsonb_build_object(
      'title', 'Working title after publish',
      'slug', 'cms-hardening-test-working'
    ),
    'CI: edit after publish'
  )->>'revision_type',
  'MANUAL_SAVE',
  'post-publication Save remains a working-copy revision'
);

SELECT is(
  (SELECT title
   FROM public.contents
   WHERE id = '00000000-0000-4000-8000-00000000c001'::uuid),
  'Working title after publish',
  'working content changes after Save'
);

SELECT is(
  (SELECT snapshot->'content'->>'title'
   FROM public.content_publications
   WHERE content_id = '00000000-0000-4000-8000-00000000c001'::uuid),
  'Saved before publish',
  'post-publication Save does not alter the public snapshot'
);

SELECT is(
  (SELECT cp.revision_id::text
   FROM public.content_publications cp
   WHERE cp.content_id = '00000000-0000-4000-8000-00000000c001'::uuid),
  (SELECT cr.id::text
   FROM public.content_revisions cr
   WHERE cr.content_id = '00000000-0000-4000-8000-00000000c001'::uuid
     AND cr.revision_type = 'PUBLISH'
   ORDER BY cr.revision_number DESC
   LIMIT 1),
  'manual Save does not replace the published revision pointer'
);

SELECT ok(
  (SELECT cr.based_on_revision_id = (
      SELECT p.id
      FROM public.content_revisions p
      WHERE p.content_id = cr.content_id
      ORDER BY p.revision_number DESC
      OFFSET 1 LIMIT 1
    )
   FROM public.content_revisions cr
   WHERE cr.content_id = '00000000-0000-4000-8000-00000000c001'::uuid
   ORDER BY cr.revision_number DESC
   LIMIT 1),
  'revision chain links the latest working revision to its predecessor'
);

SELECT ok(
  (SELECT is_restorable
   FROM public.content_revisions
   WHERE content_id = '00000000-0000-4000-8000-00000000c001'::uuid
   ORDER BY revision_number DESC
   LIMIT 1),
  'latest revision is marked restorable'
);

SELECT is(
  (SELECT snapshot->>'schema_version'
   FROM public.content_revisions
   WHERE content_id = '00000000-0000-4000-8000-00000000c001'::uuid
   ORDER BY revision_number DESC
   LIMIT 1),
  '1',
  'latest revision stores snapshot schema version 1'
);

SELECT is(
  (SELECT snapshot->>'schema_version'
   FROM public.content_publications
   WHERE content_id = '00000000-0000-4000-8000-00000000c001'::uuid),
  '1',
  'public snapshot stores schema version 1'
);

SELECT * FROM finish();

ROLLBACK;
