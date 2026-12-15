# Implementation status — Portfolio CMS

**Reference documents:** content-modeling-v1.2-fa.md and prd-v1.2-fa-single-language.md (Project source files, 2026-12-09).
**Implementation branch:** feat/streamlined-content-creation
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

## Implemented baseline (code exists; end-to-end verification is incomplete)
- Core tables: contents, sections, blocks, templates, template versions, template section definitions, revisions, taxonomies, relations, media assets, content-media references and site settings.
- Seeded template types and section definitions.
- Admin login/logout and protected admin routes.
- Content create/edit/soft-delete and lifecycle states.
- Case Study and Article have separate list/create/edit routes.
- Template selection and initial section creation from template definitions.
- Section create/edit/delete.
- Block create/delete only. Existing blocks are not editable or reorderable in the current editor.
- Draft preview and public rendering exist, but their rendering logic is not equivalent.
- Revision snapshots/history/restore exist, but restore is not transactional and does not preserve section IDs.
- Taxonomy management, content relations and reusable media attachments exist.
- Media upload currently supports JPEG, PNG, WebP, SVG and PDF, with a 20 MB limit. The Supabase bucket is private and uses signed URLs for public content delivery.
- Supabase pg_cron job exists for scheduled publishing.

## Important implementation gaps (not yet production-complete)
- Rich text toolbar and Medium-like editing experience (headings, bold/italic, inline links, image captions, embed authoring); the current article editor still relies on the generic JSON block editor.
- The current section editor exposes raw JSON; normal authoring must not require JSON.
- Existing blocks cannot be edited or reordered.
- Drag-and-drop section/block ordering; current ordering is numeric.
- Autosave with debounce and clear save state.
- Dedicated template version management UI and controlled version migration workflow.
- Strong transactional restore; current restore action is a multi-step sequence.
- Revision insertion errors are not checked by the current revision helper.
- Dedicated Case Study and Article metadata fields defined by the canonical Content Modeling document.
- Full media preview, contextual metadata editing, organization and gallery authoring.
- Separate video authoring is not supported by the current storage bucket or uploader.
- Automated tests for RLS, authorization, content lifecycle, migrations, scheduled publishing, restore and public rendering.
- Public preview and public renderer need a shared rendering implementation to prevent visual/semantic drift.

## Live audit — 2026-12-15

The following findings were verified by reading the current branch source and querying the live Supabase schema. These are findings, not claims that fixes have been deployed.

### Database and existing data
- Live schema confirms the current `content_blocks.block_type` CHECK constraint allows only: PARAGRAPH, HEADING, IMAGE, IMAGE_CAPTION, QUOTE, BULLET_LIST, NUMBERED_LIST, CODE_BLOCK, LINK, VIDEO_EMBED, DIVIDER and CALLOUT. `IMAGE_SLIDESHOW` is not currently allowed.
- Live row counts at audit time: 4 contents, 14 content_sections, 0 content_blocks, 7 content_revisions, 1 media_assets row and 0 content_media rows. There are no published content records at audit time.
- Because `content_blocks` is empty, real legacy block payload compatibility cannot be proven from production data. Any synthetic legacy test must be labelled as simulated.
- Existing section payloads include mostly empty objects and one `{ "text": ... }` value; this is insufficient to represent a broad legacy payload corpus.
- The live `portfolio-media` bucket is private, has a 20 MB file-size limit and permits JPEG, PNG, WebP, SVG and PDF only. Direct video upload is not supported.
- The live `media_assets` table stores shared `alt_text` and `caption` on the asset row; it does not currently provide a first-class per-usage/per-slideshow-item metadata structure.

### Confirmed implementation defects
1. **Media RLS drift:** the live policy `public media used by published content` on `media_assets` compares `content_media.media_id` with `contents.id`. It should correlate the media link to the outer `media_assets.id`. The initial migration file in this branch contains the intended correlation, so live policy and migration source are inconsistent. Do not assume migration replay will fix an already-provisioned database.
2. **Restore is non-transactional:** `restoreRevision` updates the content row, deletes all sections, then recreates sections and blocks through separate requests. A failure mid-operation can leave a partially restored content tree. It also generates new section and block IDs, so identity is not preserved.
3. **Revision errors are ignored:** `recordRevision` does not inspect the result of the insert into `content_revisions`; the content save can proceed without a verified snapshot.
4. **Preview mismatch:** `app/admin/[id]/preview/page.tsx` renders section text and block text as paragraphs only. `app/content/[slug]/page.tsx` has a separate block renderer with different handling. The preview is not a faithful preview of the public page.
5. **Incomplete block authoring:** `app/admin/[id]/page.tsx` lists existing blocks with a delete action only. New blocks are inserted from a raw JSON textarea. No block edit/reorder UI is present.
6. **No editor dependency:** `package.json` currently has Next.js 16.5.1, React 19.2.3 and Zod 4.1.12, but no rich-text editor package. No editor library should be assumed to exist.
7. **Media policy inconsistency:** the live public storage-object policy correctly checks the media asset ID through `content_media`, while the live `media_assets` row policy has the incorrect join. Both layers must be tested together after correction.

### Test environment and validation boundary
- Docker Desktop / local Supabase are not installed in the user's environment at this time.
- No paid Supabase development branch will be created.
- Read-only inspection of the live schema and source code is possible; production schema writes are not part of this audit.
- The repository currently exposes `build`, `lint` and `typecheck` scripts, but no test script is defined in `package.json`.
- A successful Vercel build proves compilation/build only. It does not prove authenticated CMS behavior, RLS behavior, storage delivery, revision recovery or content rendering.
- Since no local database runtime is available, migration rollback, transactional failure simulation and full integration tests remain unverified.

## Next implementation sequence
1. **Prepared, not applied:** `supabase/migrations/202612150003_repair_public_media_asset_rls.sql` corrects the live-vs-migration media RLS discrepancy. It is committed to this branch only; it has not been applied to the live Supabase project. Verify it in a local/test database before requesting production approval.
2. **Implemented, verification pending:** shared component `components/content-renderer.tsx` is now used by both the public content route and admin preview. It renders the currently supported legacy block types and resolves referenced media. Automated renderer tests and real legacy-payload tests are not yet present.
3. Define and validate a versioned rich-text document format before selecting or adding an editor dependency.
4. Implement block edit/insert/delete/reorder without exposing raw JSON in normal authoring.
5. Design additive per-usage media metadata and slideshow item references while preserving existing media asset IDs and legacy IMAGE / VIDEO_EMBED payloads.
6. Move revision restore into a transactional database function that preserves content, section and block identities where possible; verify revision insert errors.
7. Update PRD, Content Modeling and RAG requirements alongside any approved data-structure change. RAG remains documentation-only until a real pipeline is implemented.

## Release gate
Do not merge to main or call this production-ready until:
1. Latest Vercel build, lint and typecheck pass.
2. A single admin account is created and assigned `app_metadata.role = admin`.
3. End-to-end admin login, content CRUD, media upload, draft preview, publish, scheduled publish and restore are tested.
4. RLS behavior is tested from anonymous, authenticated non-admin and admin contexts.
5. Shared renderer output is verified for representative legacy and new payload fixtures, and anonymous/admin media access is tested independently.
6. Canonical PRD and Content Modeling documents are synchronized with verified implementation details.


## Shared renderer implementation — 2026-12-15

### Code changes committed to `feat/streamlined-content-creation`
- Added `components/content-renderer.tsx` as the shared rendering component.
- Added `lib/content-media.ts` to resolve existing `content_media` references and generate signed URLs for the private media bucket.
- Replaced the public route renderer with the shared component.
- Replaced the admin preview renderer with the same component.
- Added shared responsive content styles to `app/globals.css`.
- Preserved the existing database schema and legacy URL-based image payload fallback.
- Existing `VIDEO_EMBED` values only embed recognized YouTube/Vimeo URLs; other accepted URLs render as links.

### Scope and known limitations
- The refactor aligns rendering logic and visual styles. It does not yet establish identical media retrieval in both contexts: the known live `media_assets` RLS policy defect remains until its prepared migration is applied.
- Live `content_blocks` currently has zero rows, so real legacy block data is unavailable for end-to-end regression tests.
- No automated test suite exists in the repository yet.
- Rich-text editing, slideshow data, contextual per-use media metadata, and new block types are not implemented by this change.
- The preview and public routes still query their content independently; both now feed the same component, but route-level access and data availability remain governed by Supabase RLS.

### Validation status
- Source review completed after commits. The renderer helper formatting and media lookup typing were corrected in follow-up commits.
- First Vercel build reached TypeScript and failed because the media helper returned a nullable array with an incompatible type predicate. The helper was rewritten to build a typed result array explicitly. A new deployment for commit `365e2af437a4323bbe3d02d592c39a8250021a6b` is currently QUEUED; compilation is not marked passed until that deployment completes successfully.
- No browser-based visual comparison, real block payload regression test, or anonymous-vs-admin media integration test has been completed.


## Media access repair and deployment verification — 2026-12-15

### Verified deployment
- The Vercel deployment for commit `0eb0c81df7d46278acac3b15fd3e09cd258d2f04` reached `READY`.
- Build logs confirm Next.js compilation, TypeScript validation, static page generation and deployment completion. Build duration was approximately 53 seconds.
- The earlier deployment for commit `365e2af437a4323bbe3d02d592c39a8250021a6b` was marked `CANCELED`; it is superseded by the later successful deployment containing that code fix.

### Live media access repair
- Confirmed the live `media_assets` public SELECT policy compared `content_media.media_id` to `contents.id`, which was an incorrect relationship.
- Applied migration `repair_public_media_asset_rls` to Supabase project `cmqgbrzhgizpamzudyxr`.
- Re-read the live policy after migration. It now correlates `content_media.media_id = media_assets.id`, requires `deleted_at IS NULL`, and limits public metadata access to assets linked to published, non-deleted content.
- The `portfolio-media` bucket remains private. Existing Storage object SELECT policy already correlates the storage object path to a media asset linked to published content; it was not broadened.
- No media binaries, content rows, links or existing content IDs were changed.

### Current verification boundary
- Current live counts: 3 active contents, 0 published contents, 1 active media asset, 0 content-media links and 0 content blocks.
- Therefore the corrected RLS predicate is verified from the live policy definition, but a real anonymous signed-URL retrieval cannot be exercised until a published content record references a media asset.
- The Vercel preview URL could not be inspected through the available unauthenticated browser fetch. Admin preview requires application/Vercel access; no Deployment Protection setting was weakened.
- Public and admin preview routes both invoke the same `ContentRenderer` component in source. Visual/data parity is structurally aligned, but a browser-level screenshot comparison and media E2E test remain unverified.
- `lib/content-media.ts` now fails explicitly and logs server-side if media reference lookup or signed-URL creation fails; it no longer silently returns an empty media list on query/signing errors.

### Remaining verification tasks
1. Create or use a non-production test content record with a linked media asset, publish it only in a safe test environment, and verify anonymous metadata lookup plus signed URL retrieval.
2. Open the authenticated draft preview and compare its rendered DOM/screenshot with the public route using the same content fixture.
3. Add automated tests for published/unpublished/deleted content media access and failed signed-URL generation.
4. Do not treat the renderer as end-to-end verified until those tests pass.
