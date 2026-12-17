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
