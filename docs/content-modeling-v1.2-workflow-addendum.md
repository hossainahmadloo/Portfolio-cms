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



## 8. Rich text and media block model — approved requirements

This section extends the conceptual model. It does not claim that the database schema or editor implementation already supports these structures. Before implementation, inspect the live schema and existing payloads, then define an additive migration only where required.

### 8.1 Rich text content

The content_blocks entity remains the owner of ordered content blocks. A text-capable block must store structured rich-text content rather than an unrestricted HTML string. The structure must preserve:
- Text nodes and paragraph boundaries.
- Heading and subheading semantics.
- Inline marks such as bold, italic, highlight, link and inline code.
- Semantic blockquote structure.
- Stable ordering and, where supported by the editor format, stable node identity.

A text block can contain a flexible combination of title/heading, subtitle/subheading and paragraph content. The model must not require every text block to contain all three fields. The final editor document format and validation schema are implementation decisions to be documented before coding; do not assume a specific editor library or JSON shape without evaluating the existing stack.

### 8.2 Separate media block types

Media blocks are distinct content structures:

| Block type | Structure | Rules |
|---|---|---|
| IMAGE | One media asset reference | Own caption, description and alt text for this usage |
| IMAGE_SLIDESHOW (proposed new type) | Ordered list of image asset references | Images only; each item has its own caption, description and alt text |
| VIDEO (or existing video block equivalent after enum inspection) | One uploaded video or allowed embed reference | Separate from slideshow; own caption and description; optional poster image |

The proposed identifier IMAGE_SLIDESHOW is conceptual until checked against the actual database enum/check constraints and existing block values. Do not rename or rewrite existing VIDEO_EMBED records as part of this change without an explicit migration plan.

### 8.3 Media metadata ownership

Keep binary files and reusable file metadata in the media asset layer. Keep references from content blocks to media assets rather than embedding file bytes or duplicating assets in block JSON. Metadata that describes a media asset in a particular article context (caption, contextual description, alt text where usage-specific) belongs to the media usage/reference or the corresponding block item. Reusable asset metadata remains on the media asset record.

For a slideshow, each ordered item must independently reference one image asset and hold its own contextual metadata. The slideshow container may hold layout/display configuration, but it must not own a single shared caption that replaces per-image captions. A video must never be represented as a slideshow item.

### 8.4 Compatibility and migration

- Existing block IDs, section IDs, content IDs and media asset IDs must remain stable.
- Existing PARAGRAPH, HEADING, IMAGE, IMAGE_CAPTION, QUOTE and VIDEO_EMBED payloads must remain readable during rollout.
- New rich-text marks and media block types require versioned validation/rendering behavior.
- Public rendering must support both legacy payloads and the new format until an explicit, tested migration is approved.
- Do not destructively convert legacy image/video records or discard caption/description values.

### 8.5 Required synchronized updates

The implementation change must update, in one coordinated release:
1. Content Modeling and its data dictionary/schema notes.
2. Database constraints/migration, only after live-schema inspection.
3. CMS editor, insertion menu, selection toolbar and media metadata controls.
4. Frontend renderers for rich text, image, slideshow and video.
5. Revision snapshots and restore behavior for nested text/media structures.
6. RAG extraction/indexing metadata and re-index triggers, if/when RAG is active.
7. PRD acceptance criteria and implementation status.


## Shared renderer implementation note — 2026-12-15

A shared rendering component now consumes the current persisted model without changing database structure:
- Content → visible ordered sections → ordered content blocks.
- Existing section `content_data.text` remains a supported legacy field.
- Existing block records retain their IDs and payloads; the renderer reads the existing block type and JSON payload.
- Media can be resolved from existing `content_media` references by media asset ID, with URL-based legacy IMAGE payloads retained as fallback.
- No new block identifier, table, column, constraint or migration was introduced by this renderer change.

This note does not establish the future versioned rich-text schema or per-use media metadata model. Those still require a separate data-model decision and additive migration plan.

**Verification boundary:** the same component is used by public and admin preview routes. The live media metadata RLS policy has been repaired and its definition re-read. Anonymous positive-path media resolution remains unverified because there are no published content records or `content_media` links in the live database.

## Media access policy correction — 2026-12-15

The live public metadata policy on `media_assets` was corrected. Its relationship predicate now joins `content_media.media_id` to the outer `media_assets.id`, then checks the linked content for `PUBLISHED` status and `deleted_at IS NULL`. The private Storage bucket remains private and its object-level policy remains responsible for allowing signed-URL creation only for media attached to published, non-deleted content.

No table, column, content identifier, media identifier, block type or content relationship was changed. This was an RLS policy correction only.

**Verification boundary:** live policy definition is confirmed after application. Because there are currently zero published contents and zero `content_media` rows, anonymous media access cannot yet be proven with a real published fixture.

## 9. Rich-text editor implementation delta — 2026-12-15

The first editor implementation stores the new section-level writing content in `content_sections.content_data` using `html` and plain-text fallback fields. Server-side allowlist sanitization is applied before persistence and again at render time. Existing `content_blocks` records are preserved and continue to render through the legacy renderer.

**Architecture note / follow-up required:** the canonical model in Section 8 specifies structured rich-text documents owned by ordered `content_blocks`. The current section-level HTML payload is an interim compatibility implementation, not the final canonical representation. Before adding more rich-text capabilities or media insertion, define and migrate to a versioned structured document format in `content_blocks`, with validation and backward-compatible rendering. Do not destructively convert existing blocks. This deviation is explicitly tracked rather than silently redefining the canonical model.

## 10. Legacy text compatibility behavior — follow-up (2026-12-15)

When opening a section with no rich HTML payload, the editor composes an editable canvas from escaped `content_data.text` followed by text-oriented legacy `content_blocks` ordered by `sort_order`. This is a presentation-time compatibility layer. Original block rows are not deleted or rewritten by this composition. On save, sanitized HTML and plain text are stored in `content_sections.content_data`; renderer logic suppresses only duplicated text-oriented legacy blocks while retaining legacy image/video records. Live `content_blocks` row count is currently zero, so populated legacy-row behavior still requires a seeded non-production fixture before being declared end-to-end verified.

## 11. Section-scoped media model — additive migration (2026-12-15)

An additive table `content_section_media` has been created in the live Supabase schema. It references `content_sections` and `media_assets` and stores:
- `media_role`: `SINGLE_IMAGE`, `GALLERY_IMAGE`, `VIDEO_EMBED`, or `ATTACHMENT`.
- `sort_order`, `caption`, `description`, `alt_text`, optional `source_url`, and JSONB `metadata`.
- `media_id` is nullable only to support an external video embed; image and attachment references require an existing media asset at the server-action validation layer.

The table has admin-only write access and public read access only through visible sections belonging to published, non-deleted content. The public media asset and Storage object read policies were extended additively to include assets referenced by this new relation, while retaining the existing `content_media` access path.

Gallery display mode is currently stored in the owning section's `content_data.gallery_layout` (`GRID` or `SLIDESHOW`). Individual gallery records carry their own order and contextual alt/caption/description values. Existing `content_media` links and asset IDs are not migrated or deleted.

### Section media editing behavior
The CMS updates the contextual fields on each `content_section_media` row without modifying the reusable `media_assets` record. `sort_order` is editable per reference. This preserves the distinction between shared asset metadata and usage-specific alt/caption/description values.


## 12. Article sample records — 2026-12-16

Four Article records were seeded using the existing active ARTICLE template version (1.0) and its required body / RICH_TEXT section definition. The records use the existing contents and content_sections entities and existing content_data.html plus plain-text fallback payload. No schema change or new block identifier was introduced.

The sample subjects are:
- Calibrated trust in AI recommendations.
- The changing role of Product Designers in the AI era.
- UX design for varied attention patterns, including ADHD-friendly considerations.
- Product Sense and problem framing before feature requests.

All four records must remain DRAFT until the owner reviews the copy. Their titles, summaries and body content are illustrative editorial drafts derived from project discussion themes; they are not evidence of completed, previously published articles. Preserve their content IDs and slugs during editing. Do not include these drafts in public queries or any public index.

The current article template provides one required rich-text body section. Article-specific extension fields described by the canonical model (author name, calculated reading time and featured state) are still separate implementation requirements; these sample records do not claim those fields have been implemented.


## 7. Media and cover data model extension

The shared `media_assets` record remains the canonical file metadata record. Its existing `bucket_id` identifies the Storage bucket for that object; readers must not assume every asset lives in `portfolio-media`. Existing rows default to and remain in `portfolio-media`.

### Cover association
- A cover is represented through `content_media` with `usage_type = COVER`.
- The editor enforces one active cover association per content item when replacing a cover. The old media asset is retained; only the association is replaced.
- Public cards resolve the related asset's `bucket_id` and `storage_path`, then create a signed URL from that bucket.

### Section media association
`content_section_media` remains the per-section association and stores contextual `media_role`, order, caption, description, alt text and optional source URL. Its existing role constraint is unchanged and allows `SINGLE_IMAGE`, `GALLERY_IMAGE`, `VIDEO_EMBED` and `ATTACHMENT`. Uploaded videos reuse `ATTACHMENT`; the renderer distinguishes MP4/WebM from PDF by MIME type. No database role migration is required.

- `SINGLE_IMAGE`: one image association.
- `GALLERY_IMAGE`: ordered image associations; `content_sections.content_data.gallery_layout` stores `GRID` or `SLIDESHOW` presentation.
- `ATTACHMENT`: PDF remains a downloadable link; MP4/WebM is rendered with the native HTML video player based on MIME type.
- `VIDEO_EMBED`: existing validated YouTube/Vimeo URL association; legacy behavior is preserved.
- `ATTACHMENT`: uploaded PDF association.

### Storage constraints
- Preview uploads use the private `portfolio-media-preview` bucket.
- Per-object maximum: 52,428,800 bytes (50 MiB).
- MIME allowlist: `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `video/mp4`, `video/webm`, `application/pdf`.
- The existing `portfolio-media` bucket and all existing media references remain intact. New code resolves each asset through `media_assets.bucket_id`.
- TUS resumable transfer is an upload transport concern; it does not change the content model or permit files beyond the bucket-level size cap.
