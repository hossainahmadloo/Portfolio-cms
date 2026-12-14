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


## 7. Creation entry data and template-selection sequence

The initial creation step collects only:
- `title`: required content title.
- `description`: required short description.

The system creates a `DRAFT` Content record at this point. It may derive `internal_name` from the title and generate an initial unique URL slug from the title plus a short stable identifier. These are system-generated defaults, not additional user inputs. The slug remains editable in Advanced Settings.

### Case Study

After the draft is created, the user must select exactly one active template:
- `PRODUCT_DESIGN`
- `AI_PRODUCT_DESIGN`
- `PRODUCT_STRATEGY`

Only after explicit selection does the system assign `template_version_id` and instantiate the corresponding `template_section_definitions` as `content_sections`. The user then enters the Case Study editor. A draft without a selected template must not be presented as a fully initialized Case Study editor.

### Article

Article creation does not show the Case Study template choice. The active `ARTICLE` template is assigned by the system and its initial body section is created before entering the Article editor.

### Advanced metadata

`slug`, `internal_name`, `excerpt`, `seo_title`, `seo_description`, publication status and scheduling are not part of the initial creation form. They are managed in a collapsed Advanced Settings area after the draft exists. Taxonomy selection is also optional and placed in Advanced Settings.

### Multi-selection control rule

All CMS controls that accept multiple values must use the shared chip-based multi-select pattern, not native multi-select lists that require Ctrl/Command. Selected values remain removable individually, and long option lists must be searchable. Single-value choices (such as the Case Study template) remain radio/single-select controls and must not be rendered as multi-select chips.
