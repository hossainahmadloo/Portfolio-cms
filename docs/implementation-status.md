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

## Implemented in the current branch
- Core tables: contents, sections, blocks, templates, template versions, template section definitions, revisions, taxonomies, relations, media assets, content-media references and site settings.
- Seeded 4 template types, 4 initial versions, 37 section definitions and 7 portfolio categories.
- RLS policies on all CMS tables. Public read access is restricted to published, non-deleted content; admin writes require app_metadata.role = admin.
- Admin login/logout and protected admin routes.
- Content dashboard with search and status/type filters.
- Content create/edit/soft-delete and states Draft, Review, Scheduled, Published and Archived.
- Template selection and initial section creation from template definitions.
- Section and block create/edit/delete, JSON payloads and manual ordering.
- Draft preview, public rendering for published content, SEO fields.
- Revision snapshots, history view, latest two snapshots and restore action.
- Taxonomy management, content relations and reusable media attachments.
- Supabase Storage upload, media search and guarded deletion. The bucket is private; anonymous reads are allowed only for media linked to published content and are delivered through short-lived signed URLs.
- Supabase pg_cron publishes due scheduled records once per minute.

## Important implementation gaps (not yet production-complete)
- Rich text toolbar and Medium-like editing experience (headings, bold/italic, inline links, image captions, embed authoring).
- Drag-and-drop section/block ordering; current ordering is numeric.
- Autosave with debounce and clear save state.
- Dedicated template version management UI and controlled version migration workflow.
- Strong transactional restore (current restore action is multi-step and should be moved into a database transaction/RPC).
- Complete public renderers for every block type and project-specific content data.
- Full media preview, metadata editing, organization and gallery authoring.
- Automated tests for RLS, authorization, content lifecycle, migrations, scheduled publishing, restore and public rendering.
- Update the canonical PRD and Content Modeling Project documents to reflect the implementation and open gaps.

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