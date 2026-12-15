# Implementation status — Portfolio CMS

**Reference documents:** content-modeling-v1.2-fa.md and prd-v1.2-fa-single-language.md (Project source files, 2026-12-09).
**Implementation branch:** feat/custom-cms-mvp
**Database:** Supabase project portfolio
**Hosting:** Vercel project portfolio-cms

## Decisions preserved
- Build a custom CMS; no Payload CMS or prebuilt CMS product.
- Single Persian content language; RTL interface.
- Single administrator.
- Hybrid section model: template defaults plus editable sections and ordered blocks.
- Supabase Postgres for structured data, Supabase Auth for administrator login, Supabase Storage for files.
- Vercel for application deployment.
- Every structural content change must be reviewed across Content Model, database, CMS, and public rendering; preserve existing content.

## Latest workflow update — separate Case Study and Article paths
- Dashboard is now a two-path entry point: Case Study and Article.
- Dedicated list, create and edit URLs exist for both content types.
- Both paths share the same RTL visual shell and design tokens while retaining different content workflows.
- The main dashboard and create entry no longer expose Project, AI Product or Resource as primary workflows; existing records are preserved.
- See `docs/content-workflows-architecture.md` for the decision and route map; `docs/prd-v1.2-fa-workflow-addendum.md` and `docs/content-modeling-v1.2-workflow-addendum.md` record the corresponding PRD and data-model deltas.
- `docs/rag-content-indexing-addendum.md` records the required retrieval/indexing impact. No live RAG ingestion pipeline was verified or changed.

## Implemented in the current branch
- Core tables: contents, sections, blocks, templates, template versions, template section definitions, revisions, taxonomies, relations, media assets, content-media references and site settings.
- Seeded 4 template types, 4 initial versions, 37 section definitions and 7 portfolio categories.
- RLS policies on all CMS tables. Public read access is restricted to published, non-deleted content; admin writes require app_metadata.role = admin.
- Admin login/logout and protected admin routes.
- Content dashboard with separate Case Study and Article entry points; dedicated lists are available for both types.
- Content create/edit/soft-delete and states Draft, Review, Scheduled, Published and Archived. Case Study and Article now have separate create and edit routes.
- Template selection and initial section creation from template definitions.
- Section and block create/edit/delete, JSON payloads and manual ordering.
- Draft preview, public rendering for published content, SEO fields.
- Revision snapshots, history view, latest two snapshots and restore action.
- Taxonomy management, content relations and reusable media attachments.
- Supabase Storage upload, media search and guarded deletion. The bucket is private; anonymous reads are allowed only for media linked to published content and are delivered through short-lived signed URLs.
- Supabase pg_cron publishes due scheduled records once per minute.

## Important implementation gaps (not yet production-complete)
- Rich text toolbar and Medium-like editing experience (headings, bold/italic, inline links, image captions, embed authoring); the current article editor still relies on the generic JSON block editor.
- Drag-and-drop section/block ordering; current ordering is numeric.
- Autosave with debounce and clear save state.
- Dedicated template version management UI and controlled version migration workflow.
- Strong transactional restore (current restore action is multi-step and should be moved into a database transaction/RPC).
- Dedicated Case Study and Article editor fields (role, team, duration, industry, evidence summary; author, reading time, featured flag) and complete public renderers for every block type.
- Full media preview, metadata editing, organization and gallery authoring.
- Automated tests for RLS, authorization, content lifecycle, migrations, scheduled publishing, restore and public rendering.
- Synchronize the canonical PRD and Content Modeling documents with the approved two-path workflow decision and keep their target requirements separate from verified implementation.

## Validation performed
- Supabase migration initial_portfolio_cms applied successfully.
- Confirmed 13 CMS tables exist.
- Confirmed seed counts: 4 templates, 4 template versions, 37 section definitions, 7 taxonomies.
- Confirmed active Supabase pg_cron job portfolio-cms-publish-due with schedule * * * * *.
- Confirmed private storage bucket and policies for admin access plus published-content-linked public reads.
- Vercel production build passed on an earlier commit in this branch. The latest commit must pass a fresh build before this implementation is considered validated.

## Release gate
Do not merge to main or call this production-ready until:
1. Latest Vercel build passes.
2. A single admin account is created and assigned app_metadata.role = admin.
3. End-to-end admin login, content CRUD, media upload, draft preview, publish, scheduled publish and restore are tested.
4. RLS behavior is tested from both anonymous and authenticated non-admin contexts.
5. Canonical PRD and Content Modeling documents are updated with verified implementation details.

## UX update — streamlined content creation (branch: feat/streamlined-content-creation)
- Initial create screen now asks only for Title and Short Description.
- Draft creation generates an internal name and an initial URL slug; these can be adjusted later in Advanced Settings.
- Case Study creation routes to a required template-selection step before the editor; the chosen active template version instantiates its section definitions.
- Article creation applies the active Article template and proceeds directly to the Article editor.
- Nonessential metadata (slug, SEO, excerpt, publication status and scheduling) is grouped under collapsed Advanced Settings.
- Taxonomy selection uses a reusable searchable chip-based multi-select component. The same component is the approved design-system pattern for future multi-select fields.
- This update changes the CMS interaction flow; no database migration is intended. Existing content records are not modified.
- A fresh build and authenticated end-to-end verification are still required before considering the branch validated.



## Approved editor scope update — rich text and separate media blocks
- The target Article authoring experience is a Medium-like inline writing canvas with a stronger rich-text component than a basic textarea.
- A text block supports a flexible combination of heading/title, subheading and paragraph; these are not all mandatory fields.
- Text selection must expose contextual formatting for bold, italic, highlight, inline link, semantic quote conversion, inline code and clear formatting.
- Single Image, Image Slideshow and Video are separate block types. Slideshow contains images only; Video is never a slideshow item.
- Each image in a slideshow has its own caption, description and alt text. A single image has its own caption, description and alt text. A video has its own caption and description, with optional poster metadata.
- Media binaries remain reusable assets; content blocks reference asset IDs. Contextual media metadata belongs to the content usage/item.
- These are approved requirements, not yet verified implementation. Current generic JSON editor and current media authoring gaps remain open until built and tested.
- Before schema work, inspect the live Supabase enum/constraints and existing payloads. Preserve existing IDs and legacy block rendering; use additive, versioned changes only.
- RAG requirements are documented only; no live RAG pipeline is claimed.
