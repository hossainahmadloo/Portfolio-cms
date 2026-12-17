-- Deterministic fixture for isolated local/CI databases only.
-- Never run this seed against the shared Production database.

insert into public.contents (
  id,
  content_type,
  internal_name,
  title,
  slug,
  description,
  publication_status,
  template_version_id
)
select
  '00000000-0000-4000-8000-00000000c001'::uuid,
  'ARTICLE',
  'CMS_HARDENING_TEST_2026_12_17',
  'CMS Hardening Test Fixture',
  'cms-hardening-test-2026-12-17',
  'CMS_HARDENING_TEST_2026_12_17',
  'DRAFT',
  tv.id
from public.template_versions tv
join public.templates t on t.id = tv.template_id
where t.template_type = 'ARTICLE'
  and tv.version_number = '1.0'
on conflict (id) do update set
  content_type = excluded.content_type,
  internal_name = excluded.internal_name,
  title = excluded.title,
  slug = excluded.slug,
  description = excluded.description,
  publication_status = excluded.publication_status,
  template_version_id = excluded.template_version_id;

insert into public.content_sections (
  id,
  content_id,
  section_key,
  section_type,
  title,
  content_data,
  sort_order,
  is_visible,
  is_required,
  source_definition_id
)
select
  '00000000-0000-4000-8000-00000000c002'::uuid,
  '00000000-0000-4000-8000-00000000c001'::uuid,
  'body',
  'RICH_TEXT',
  'CMS Hardening Test Body',
  jsonb_build_object(
    'text', 'CMS_HARDENING_TEST_2026_12_17',
    'html', '<p>CMS_HARDENING_TEST_2026_12_17</p>'
  ),
  0,
  true,
  true,
  tsd.id
from public.template_section_definitions tsd
join public.template_versions tv on tv.id = tsd.template_version_id
join public.templates t on t.id = tv.template_id
where t.template_type = 'ARTICLE'
  and tv.version_number = '1.0'
  and tsd.section_key = 'body'
on conflict (id) do update set
  content_id = excluded.content_id,
  section_key = excluded.section_key,
  section_type = excluded.section_type,
  title = excluded.title,
  content_data = excluded.content_data,
  sort_order = excluded.sort_order,
  is_visible = excluded.is_visible,
  is_required = excluded.is_required,
  source_definition_id = excluded.source_definition_id;

insert into public.content_blocks (
  id,
  section_id,
  block_type,
  block_data,
  sort_order
)
values (
  '00000000-0000-4000-8000-00000000c005'::uuid,
  '00000000-0000-4000-8000-00000000c002'::uuid,
  'IMAGE',
  jsonb_build_object(
    'url', 'https://example.com/cms-hardening-test-image.png',
    'alt', 'CMS hardening test image',
    'caption', 'CMS hardening test image'
  ),
  1
)
on conflict (id) do update set
  section_id = excluded.section_id,
  block_type = excluded.block_type,
  block_data = excluded.block_data,
  sort_order = excluded.sort_order;

insert into public.content_section_media (
  id,
  section_id,
  media_id,
  media_role,
  sort_order,
  caption,
  description,
  alt_text,
  source_url,
  metadata
)
values (
  '00000000-0000-4000-8000-00000000c004'::uuid,
  '00000000-0000-4000-8000-00000000c002'::uuid,
  NULL,
  'VIDEO_EMBED',
  0,
  'CMS hardening test video',
  'External video embed fixture',
  'CMS hardening test video',
  'https://example.com/cms-hardening-test-video',
  jsonb_build_object('fixture_marker', 'CMS_HARDENING_TEST_2026_12_17')
)
on conflict (id) do update set
  section_id = excluded.section_id,
  media_id = excluded.media_id,
  media_role = excluded.media_role,
  sort_order = excluded.sort_order,
  caption = excluded.caption,
  description = excluded.description,
  alt_text = excluded.alt_text,
  source_url = excluded.source_url,
  metadata = excluded.metadata;

insert into public.content_taxonomies (content_id, taxonomy_id)
select
  '00000000-0000-4000-8000-00000000c001'::uuid,
  t.id
from public.taxonomies t
order by t.taxonomy_type, t.name
limit 1
on conflict (content_id, taxonomy_id) do nothing;

insert into public.content_revisions (
  id,
  content_id,
  revision_number,
  revision_type,
  snapshot,
  change_summary,
  is_restorable
)
values (
  '00000000-0000-4000-8000-00000000c006'::uuid,
  '00000000-0000-4000-8000-00000000c001'::uuid,
  1,
  'MANUAL_SAVE',
  jsonb_build_object(
    'content', jsonb_build_object(
      'id', '00000000-0000-4000-8000-00000000c001',
      'title', 'CMS hardening test'
    ),
    'sections', '[]'::jsonb
  ),
  'Legacy incomplete revision fixture',
  false
)
on conflict (id) do update set
  content_id = excluded.content_id,
  revision_number = excluded.revision_number,
  revision_type = excluded.revision_type,
  snapshot = excluded.snapshot,
  change_summary = excluded.change_summary,
  is_restorable = false;
