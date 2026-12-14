# Content Modeling Addendum — Case Study and Article Separation

**Applies to:** `content-modeling-v1.2-fa.md`
**Decision:** Approved
**Change type:** CMS navigation and workflow separation; no destructive schema migration

## 1. Domain model remains authoritative

The `contents.content_type` discriminator remains authoritative. Case Study and Article are separate content types:
- `CASE_STUDY`
- `ARTICLE`

A separate CMS route does not require merging, duplicating or renaming their data structures.

## 2. Case Study

The Case Study extension remains distinct and retains the fields defined in the canonical model:
- `content_id`
- `template_version_id`
- `role`
- `team`
- `duration`
- `industry_id`
- `evidence_summary`

Case Study template types remain Product Design, AI Product Design and Product Strategy. Template versions and section definitions continue to provide initial section structure. Content sections and ordered blocks remain the editable narrative representation.

## 3. Article

The Article extension remains distinct and retains:
- `content_id`
- `author_name`
- `reading_time` (calculated)
- `is_featured`

Title, slug, excerpt, SEO and publication lifecycle remain on the shared Content record. Article body remains represented by ordered sections and blocks. The block types must remain constrained to the supported database values.

## 4. Separation boundary

The separation is at the CMS workflow and authoring interface:
- Separate list, create and edit routes.
- Fixed content type per create route.
- Dedicated type-specific editor behavior.
- Shared visual system only.

It is not a request to create two unrelated content stores or to duplicate common lifecycle, media, revision or taxonomy tables.

## 5. Legacy content safety

Project, AI Product, Resource, Profile and other existing content types are not deleted, converted or soft-deleted by this change. They are simply removed from the primary dashboard entry points. Existing IDs, slugs, sections, blocks, revisions, media links and relations must be preserved.

## 6. Database and migration impact

This dashboard split is a navigation/workflow change and does not itself require a data migration. The current implementation database uses shared `contents`, `content_sections` and `content_blocks` structures. The extension tables and metadata fields described above remain canonical model requirements and must be implemented as additive migrations before those fields are claimed as available in the CMS.

Any future schema or block change must follow the project change sequence: Change Request → Impact Analysis → Content Model update → DB migration → CMS update → Frontend renderer update → backward-compatibility test → PRD/RAG update.
