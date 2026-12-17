begin;

create extension if not exists pgtap with schema extensions;
select plan(20);

select ok(to_regclass('public.contents') is not null, 'contents table exists');
select ok(to_regclass('public.content_section_media') is not null, 'section-scoped media table exists');
select ok(to_regclass('public.content_revisions') is not null, 'revision table exists');
select ok(to_regclass('public.kv_store_9cc30208') is not null, 'legacy KV table from migration history exists');

select is((select count(*)::integer from public.templates), 4, 'four base templates are seeded');
select is((select count(*)::integer from public.template_section_definitions), 37, 'all template section definitions are seeded');
select is((select count(*)::integer from public.taxonomies), 7, 'base taxonomies are seeded');

select ok(
  (select is_nullable = 'YES' from information_schema.columns
   where table_schema = 'public' and table_name = 'content_section_media' and column_name = 'media_id'),
  'section media asset is nullable for video embeds'
);
select ok(
  not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.content_section_media'::regclass
      and conname = 'content_section_media_media_role_check'
      and pg_get_constraintdef(oid) like '%VIDEO_FILE%'
  ),
  'final section media role constraint excludes temporary VIDEO_FILE role'
);
select ok(
  exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'content_section_media'
      and policyname = 'public media of published visible sections'
  ),
  'public section media policy exists'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.contents'::regclass),
  'RLS is enabled on contents'
);

select is((select public from storage.buckets where id = 'portfolio-media'), false, 'primary media bucket is private');
select is((select file_size_limit::bigint from storage.buckets where id = 'portfolio-media'), 20971520::bigint, 'primary media bucket limit is 20 MiB');
select is((select public from storage.buckets where id = 'portfolio-media-preview'), false, 'preview media bucket is private');
select is((select file_size_limit::bigint from storage.buckets where id = 'portfolio-media-preview'), 52428800::bigint, 'preview media bucket limit is 50 MiB');

select is((select count(*)::integer from cron.job where jobname = 'portfolio-cms-publish-due'), 1, 'scheduled publication job is installed');

select is((select count(*)::integer from public.contents where id = '00000000-0000-4000-8000-00000000c001'::uuid), 1, 'deterministic CMS fixture exists');
select is((select publication_status from public.contents where id = '00000000-0000-4000-8000-00000000c001'::uuid), 'DRAFT', 'deterministic CMS fixture is not published');

set local role anon;
select is(
  (select count(*)::integer from public.contents where id = '00000000-0000-4000-8000-00000000c001'::uuid),
  0,
  'anonymous role cannot read the Draft fixture'
);
reset role;

select is(
  (select count(*)::integer from pg_policies where schemaname = 'public' and tablename = 'kv_store_9cc30208'),
  0,
  'legacy KV table remains RLS-protected without public policies'
);

select * from finish();
rollback;
