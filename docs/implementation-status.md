# Implementation status — Portfolio CMS

**Reference documents:** content-modeling-v1.2-fa.md and prd-v1.2-fa-single-language.md (Project source files, 2026-12-09).
**Implementation branch:** feat/migration-reconciliation-tool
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
- Draft preview and public rendering both use the same `ContentRenderer`; route-level authorization and data access remain separate.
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
1. **Media RLS drift — resolved:** the live policy was corrected on 2026-12-15. It now correlates `content_media.media_id` with `media_assets.id` and limits access to non-deleted media linked to published, non-deleted content. The private Storage bucket and its object-level policy remain in place.
2. **Restore is non-transactional:** `restoreRevision` updates the content row, deletes all sections, then recreates sections and blocks through separate requests. A failure mid-operation can leave a partially restored content tree. It also generates new section and block IDs, so identity is not preserved.
3. **Revision errors are ignored:** `recordRevision` does not inspect the result of the insert into `content_revisions`; the content save can proceed without a verified snapshot.
4. **Renderer parity — code path aligned; runtime verification pending:** both routes query visible ordered sections/blocks and pass them with resolved media into the same `ContentRenderer`. Browser-level visual comparison remains outstanding because the preview is protected and there is no published content fixture.
5. **Incomplete block authoring:** `app/admin/[id]/page.tsx` lists existing blocks with a delete action only. New blocks are inserted from a raw JSON textarea. No block edit/reorder UI is present.
6. **No editor dependency:** `package.json` currently has Next.js 16.5.1, React 19.2.3 and Zod 4.1.12, but no rich-text editor package. No editor library should be assumed to exist.
7. **Media policy consistency — partially verified:** the `media_assets` metadata policy has been corrected and re-read. The existing Storage object policy remains restrictive. Anonymous role simulation currently sees zero media assets, links and objects, as expected with no published content; positive signed-URL access still needs a published fixture.

### Test environment and validation boundary
- Docker Desktop / local Supabase are not installed in the user's environment at this time.
- No paid Supabase development branch will be created.
- The user explicitly requested correction of media access. The narrowly scoped RLS policy repair was applied; no content rows, media binaries or content links were changed.
- The repository currently exposes `build`, `lint` and `typecheck` scripts, but no test script is defined in `package.json`.
- A successful Vercel build proves compilation/build only. It does not prove authenticated CMS behavior, RLS behavior, storage delivery, revision recovery or content rendering.
- Since no local database runtime is available, migration rollback, transactional failure simulation and full integration tests remain unverified.

## Next implementation sequence
1. **Applied and verified:** `repair_public_media_asset_rls` was applied to the live Supabase project and the resulting policy definition was re-read. Positive-path signed URL testing remains blocked by the absence of published content and media links.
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
- The refactor aligns rendering logic and visual styles. The `media_assets` metadata policy has now been repaired. Positive-path media retrieval remains unverified because the live database has no published content or content-media links.
- Live `content_blocks` currently has zero rows, so real legacy block data is unavailable for end-to-end regression tests.
- No automated test suite exists in the repository yet.
- Rich-text editing, slideshow data, contextual per-use media metadata, and new block types are not implemented by this change.
- The preview and public routes still query their content independently; both now feed the same component, but route-level access and data availability remain governed by Supabase RLS.

### Validation status
- Source review completed after commits. The renderer helper formatting and media lookup typing were corrected in follow-up commits.
- The first Vercel build exposed a TypeScript issue in the media helper; the helper was corrected. The subsequent deployment for `0eb0c81df7d46278acac3b15fd3e09cd258d2f04` reached `READY`, with successful compilation, TypeScript validation and static page generation. The latest media-error handling change also built successfully in deployment `dpl_3FtXJP7bA7PHHCq2vfSMYeM1DTx6` (`READY`).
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

## Inline rich-text editor — 2026-12-15

### Implemented on `feat/streamlined-content-creation`
- Replaced the raw section JSON textarea and raw block JSON insertion form in the main editor route with an inline rich-text writing surface.
- Added write/preview modes and toolbar actions for bold, italic, underline, highlight, inline link, inline code and clear formatting.
- Added contextual insertion for paragraph, heading, subheading, semantic quote, bullet/numbered lists and divider.
- Added section metadata controls (title, order, visibility) in the editor.
- Added server-side allowlist sanitization for persisted rich HTML and render-time sanitization in the shared public/preview renderer.
- Kept legacy blocks untouched and exposed them in a separate disclosure for transparency.

### Remaining gaps — do not mark complete
- Legacy blocks are not yet individually editable or reorderable in the new editor; the legacy list is currently read-only.
- Image insertion/upload, image slideshow, per-image contextual metadata and separate video authoring are not implemented.
- The current rich text is an interim section-level HTML payload. The canonical Content Modeling addendum still calls for a versioned structured document owned by `content_blocks`; this migration must be completed before expanding the editor further.
- Autosave, robust selection preservation across all browsers, keyboard/accessibility audit, automated tests and full editor-to-public visual verification remain open.
- No local build/typecheck was run through the GitHub connector. Vercel deployment build is the next verification gate.

## Legacy text editing follow-up — 2026-12-15

- Fixed initial editor hydration to load legacy `content_data.text` and compose text-oriented legacy blocks in `sort_order` into the editable canvas when rich HTML does not yet exist.
- Existing legacy block rows are retained; saving does not delete them.
- Shared renderer now suppresses duplicated text-oriented legacy blocks when a rich HTML payload exists, while continuing to render image/image-caption/video records.
- Live database currently has zero `content_blocks` rows. Compatibility code is present, but the populated legacy-block end-to-end path has not been exercised with a real fixture.
- Latest code commit before documentation update: `f6fd78e9ee04899d0991fa4da769833d4e49b9fd`; Vercel Preview build must reach READY before this follow-up is considered deployed.

## CMS interaction and section media update — 2026-12-15

### Implemented in current branch
- Added global loading indicators for primary form submissions and primary internal navigation links.
- Added bottom-right success/error toast feedback with dismissal.
- Collapsed optional section creation behind “＋ افزودن سکشن”.
- Main content metadata save now publishes the complete content and redirects to its public URL. Initial content creation still starts as DRAFT.
- Added section-scoped media panel with existing media-library selection, role, order, per-use alt/caption/description, video URL, and gallery grid/slideshow choice.
- Added additive Supabase table `content_section_media` and RLS policies.
- Extended public media metadata and Storage object SELECT policies to allow media referenced by visible sections of published, non-deleted content; old content_media access remains supported.
- Shared renderer resolves and displays section images, gallery images and supported video embeds.

### Known limitations / verification gates
- Media upload occurs in Media Library, then the asset is selected in the section; direct upload inside the section editor is not yet available.
- Section media is positioned as a separate media group after the section's rich-text content, not inline at a caret position within text.
- Gallery slideshow currently uses horizontal scroll with scroll snapping; no timed autoplay or dedicated slide controls.
- Existing old global media links in `content_media` remain unchanged and continue to render as attachments/cover according to their usage type.
- The live DB migration is applied, but build, authenticated workflow, public signed URL access, and visual parity still need verification.
- Publishing on main metadata save is intentionally automatic per product request; the publication status selector is currently overridden by this workflow and should be removed or relabelled in a follow-up UX pass.

### Section media metadata refinement
- Added edit controls for each attached section media reference: alt text, caption, description and sort order.
- Gallery display mode is configurable as grid or horizontal scroll-snap slideshow.
- Uploading remains a two-step flow through the Media Library; the section editor provides a direct navigation link to it.
- Latest source changes include automatic publish-on-main-save, global toast/loading feedback, section media associations, contextual metadata editing and renderer support.
- Vercel build verification is blocked at present: the latest available deployment log reports syntax errors that have since been corrected in later commits. A new Vercel deployment API request was rejected because the team's free daily API deployment limit (>100) has been reached, with retry available after 24 hours. The corrected latest commit has not yet been built or deployed. Do not use the preview URL as proof of these changes until a new build reaches READY.


## Article sample content seed — 2026-12-16

- Four Persian sample Articles were inserted into the live Supabase content store using the active Article template version and its existing required rich-text body section.
- The records are intentionally DRAFT, with published_at = NULL; no sample copy is publicly published.
- The samples cover calibrated trust in AI, the changing Product Designer role, UX for varied attention patterns, and Product Sense/problem framing.
- These are illustrative editorial drafts based on themes discussed in the portfolio project. They are not confirmed final articles written or approved by the owner.
- No schema migration, new block type or RAG ingestion was performed. Existing content IDs/slugs are stable and should be preserved.
- The public homepage currently queries PUBLISHED content only, so these drafts do not populate its public Article cards. Use the authenticated CMS editor/private preview to review them. A preview-only public showcase would require a separate safe data-access design; do not bypass RLS or expose drafts through anonymous queries.


## Contextual media authoring — implementation update 2026-12-16

### Changes committed to `feat/streamlined-content-creation`
- Created a private `portfolio-media-preview` Storage bucket with a 50 MiB object limit and an explicit image/video/PDF MIME allowlist. Existing `portfolio-media` bucket configuration was not changed.
- Added admin-only Storage object policies for the Preview bucket and a public-read policy scoped to media referenced by published, non-deleted content.
- Extended the `content_section_media` role constraint with `ATTACHMENT` for uploaded video assets, distinguished by MIME type.
- Added a contextual TUS uploader for section writing areas and cover images; added resumable uploads, progress, retry behavior and per-file 50 MiB client validation.
- Updated the Media Library uploader to use the Preview bucket and the same 50 MiB allowlist.
- Media resolution now reads each asset's `bucket_id`, preserving legacy assets in `portfolio-media`.
- Added cover image resolution to homepage Article and Case Study cards.
- Added native MP4/WebM video rendering to section content.
- Removed the section-level Media Library selection panel from the main writing flow. Existing legacy media associations remain in the database and renderer.
- Section editors now use collapsible disclosures, reopen the last saved section, and expose a one-click “افزودن سکشن” action that creates a rich-text section.
- Added contextual uploader, cover card and section disclosure styles.

### Verification still required
- No local npm install, typecheck, lint or browser E2E test has yet been run after these commits. The repository uses `tus-js-client`; Vercel Preview build is required to verify package resolution and TypeScript compatibility.
- Verify authenticated admin upload, interrupted-upload resume, MIME rejection, 50 MiB boundary, cover replacement, section image slideshow, MP4/WebM playback and PDF attachment.
- Verify anonymous signed URL delivery only for published content and deny access to draft media.
- Confirm the exact Preview deployment reaches READY before sharing it as a usable implementation.
- The Preview bucket is in the same Supabase project as the existing production database; only its Storage bucket and associated policies are isolated. The database itself is not a separate Supabase branch. Do not treat this as full environment isolation.
- The older `content_media` advanced attachment form remains available for legacy/manual associations. The primary cover workflow is the contextual uploader.
- PRD and Content Modeling addenda record this change. RAG indexing semantics did not change; no RAG ingestion was performed.


### Database-scope correction — 2026-12-16
- The Preview Storage bucket and its object policies are separate from the existing `portfolio-media` bucket.
- A temporary additive role constraint was reverted. The live `content_section_media` role constraint is back to its original allowed values; video uploads reuse `ATTACHMENT` and are rendered by MIME type.
- No content rows, existing media objects, IDs or production bucket settings were changed by the media workflow implementation.
- The Preview bucket remains in the same Supabase project, so the database itself is shared; this is not full environment isolation.


## Latest Preview build verification — 2026-12-16

- Preview deployment for commit `0944fa372f34d9ce0bc1c14e45b52a9e8e18e2dd` reached `READY`.
- Preview URL: https://portfolio-qyct1daua-ahmadloo.vercel.app
- Vercel build log confirms dependency installation, Next.js compilation, TypeScript completion, static page generation and deployment completion.
- This is a Preview deployment only. No Production deployment or Production alias promotion was performed.
- Lint and authenticated browser end-to-end workflows were not run. Upload progress/resume, actual 50 MiB boundary, cover replacement, slideshow ordering, video playback and anonymous-vs-admin Storage access still require runtime verification.
- The branch build passing does not establish those behaviors as fully tested.


## MIME-aware image attachment rendering — 2026-12-16

### Implemented on `feat/streamlined-content-creation`
- Corrected the shared `components/content-renderer.tsx` attachment branches.
- Section-level `ATTACHMENT` assets with MIME `image/*` now render through the shared image figure component rather than a text link.
- Content-level non-cover image attachments now render inline as images as well.
- MIME checks are case-insensitive.
- Video attachments continue to use the native `video` element; PDFs and other non-image/non-video attachments remain links.
- No database schema, storage bucket, storage policy, media asset, association, content ID or RAG behavior was changed.

### Validation status
- GitHub source update committed; build, typecheck, lint and browser verification are pending until the new Preview deployment is available.
- Do not describe the fix as error-free or fully verified until deployment build and a browser check of the affected content URL pass.


### Preview build result for MIME-aware attachment fix — 2026-12-16
- Preview deployment `dpl_GKnHBHSCS5RevLgLzj172oKs44Wa` reached `READY` for branch `feat/streamlined-content-creation`, commit `352817406823268b988fa3c0119cb5aac96a0127`.
- Deployment URL: https://portfolio-klti6tobc-ahmadloo.vercel.app
- Vercel build logs confirm dependency installation, successful Next.js compilation, TypeScript completion, static page generation and deployment completion.
- No Production target or alias promotion was used.
- The exact content route could not be inspected with the available unauthenticated web fetch. Therefore the specific stored image has not yet been confirmed in a real browser session. Lint and browser E2E are also not verified. Do not mark the issue fully closed until the affected content is opened in a browser and the inline image is visually confirmed.


---

# CMS Hardening — Phase 1 Status (2026-12-17)

**Development branch:** `feat/migration-reconciliation-tool`  
**Status:** Planning and evidence synchronization committed; application/schema implementation has not started.

## Verified blockers
- Migration inventory remains 10 applied database versions versus 3 tracked SQL files. No historical equivalence has been inferred.
- Existing revision snapshots omit media, taxonomy and relation associations.
- Save currently publishes; restore is non-transactional and incomplete; public routes read mutable working tables.
- Preview and Production currently share the Supabase database. Do not seed test data there.
- No application code, database schema, data rows, Storage objects, policies, Auth settings or deployments were changed in this phase.

## Synchronized source documents
- `docs/content-modeling-v1.2-fa-updated.md`: added the revision completeness, published snapshot and editor architecture contract.
- `docs/prd-v1.2-fa-single-language-updated.md`: added Save/Preview/Publish separation, revision integrity, editor requirements and acceptance criteria.
- `docs/phase-1-cms-hardening-plan.md`: added the execution sequence, verified findings, test-data boundary and blockers.

## Implementation order
1. Reconcile migration history and define a reproducible bootstrap/adoption strategy.
2. Establish an isolated Supabase development database before creating test fixtures.
3. Implement the published read model and transactional revision/publish/restore operations.
4. Migrate public routes and Storage access to the published read model.
5. Refactor Article and Case Study editors incrementally with backward compatibility.
6. Review duplicate indexes, policy overlap and FK indexes only after usage and semantics are verified.

## Change safety
All document changes are on the development branch. No merge, Production migration, Production data change or deployment was performed. RAG indexing behavior was not changed; therefore no RAG re-indexing was performed or claimed.


---

## CTO re-verification — 2026-12-17

### Repository state
- Active development branch: `feat/migration-reconciliation-tool`.
- Branch comparison against `feat/streamlined-content-creation`: 15 commits ahead, 0 behind at verification time.
- The branch contains the migration reconciliation utility/report and synchronized PRD, Content Modeling and hardening plan. No merge to `main` was performed.

### Migration recovery findings
- Live Supabase migration history: 10 entries. Tracked SQL files on the active development branch: 3.
- Exact version matches: 0; same-name candidates with different timestamps: 3; history entries without same-name candidates: 7.
- The accessible historical branches `feat/custom-cms-mvp`, `feat/separate-case-study-article-workflows`, and `feat/streamlined-content-creation` were checked; they do not contain the missing seven migration files. Repository commit search for the missing migration identifiers returned no matches.
- No SQL equivalence has been inferred. The missing historical SQL must not be reconstructed by guessing or re-executed against the live database.
- Detailed evidence remains in `docs/migration-reconciliation-report-2026-12-17.md`.

### Code findings re-verified against the active branch
- `app/admin/actions.ts`: `saveContent` hardcodes `publication_status = PUBLISHED`, updates publication timestamps and redirects to the public content URL.
- `app/admin/[id]/page.tsx`: the editor form sends a hidden `PUBLISHED` status and labels the primary action as save-and-publish.
- `recordRevision` does not validate its read/insert results; save operations can continue without a verified revision.
- `restoreRevision` performs separate content update, section deletion, section insertion and block insertion requests; it is not atomic, recreates child IDs and omits media/taxonomy/relation associations.
- `app/page.tsx` and `app/content/[slug]/page.tsx` read public content from the mutable working tables. A safe Draft workflow cannot be enabled by merely changing Save to DRAFT before the public reader is switched to an immutable Published Snapshot.
- These are verified source-code findings, not claims that the defects have been fixed.

### Isolated database strategy
- Supabase organization plan was read as `free`; there are currently no Supabase development branches.
- Supabase documentation states that managed Branching requires the Pro plan. The current branch quote is USD 0.01344/hour; no branch was created and no charge incurred.
- The current project has no separate Development database. The Preview Storage bucket is not database isolation.
- The user environment was previously reported without Docker Desktop/local Supabase. The next implementation task is to prepare an ephemeral Supabase test stack in GitHub Actions (using the runner's Docker environment), after the migration bootstrap/reconciliation strategy is settled. This must be validated before it is treated as a working test environment.
- No test fixture has been inserted. The reserved fixture ID remains `00000000-0000-4000-8000-00000000c001`, with marker `CMS_HARDENING_TEST_2026_12_17`.

### Change log and safety
- Commit `d07a82505d0f7ec95c19aab7b994c152d26ea403` updates only `docs/CMS-Audit-Optimization-Plan.md` to mark A-01, A-02, A-03 and A-09 as re-verified from current evidence.
- No application code, database schema, data rows, Storage objects, policies, Auth settings or deployments were changed during this re-verification.
- Production remains untouched. RAG retrieval/indexing behavior did not change; no RAG re-indexing was performed.


## Scheduled publication and schema-object re-verification — 2026-12-17

### Additional verified database behavior
- The active `pg_cron` job `portfolio-cms-publish-due` runs every minute.
- Its current command directly updates due rows in `public.contents` from `SCHEDULED` to `PUBLISHED` and sets `published_at`.
- The job does not create a `content_revisions` row and does not update the planned `content_publications` snapshot. It must be replaced with a call to the same atomic publication operation used by manual Publish before the public read model is cut over.
- Read-only catalog inspection found 16 public tables (15 CMS tables plus `kv_store_9cc30208`), two custom public functions (`is_portfolio_admin`, `set_updated_at`), three CMS update triggers, two private Storage buckets and no public-schema views.
- `portfolio-media` remains private with a 20 MiB limit and its original MIME allowlist. `portfolio-media-preview` remains private with a 50 MiB limit and its image/video/PDF allowlist. Neither bucket was changed during this inspection.
- The duplicate `kv_store_9cc30208` indexes and overlapping RLS policies remain untouched pending usage/semantics review.

### Synchronized requirement updates
- Content Modeling now requires scheduled publication to use the same atomic transaction as manual Publish and defines the published snapshot as the public RAG source, if a public retrieval pipeline is ever implemented.
- PRD now requires scheduled Publish to create a complete revision and snapshot atomically, with idempotent retry behavior.
- RAG addendum now specifies that public indexing follows published snapshot changes only; Draft edits do not refresh the public retrieval index.
- CMS audit plan now tracks the scheduled-publish bypass as A-16. Phase 1 plan tracks it as H-11.
- These are documentation/contract changes only. No live RAG pipeline exists; no ingestion, embedding, vector write or re-index was performed.

### Latest documentation-only commits
- `d07a825`: re-verified A-01/A-02/A-03/A-09 from source and migration inventory.
- `208fea2`: recorded current branch, migration and environment status.
- `683542b`: documented the ephemeral CI database strategy and Supabase Branching cost boundary.
- `de71375`: added atomic scheduled publication and public snapshot/RAG rules to Content Modeling.
- `ac92074`: synchronized scheduled publication and public snapshot/RAG requirements in the PRD.
- `89b8cba`: synchronized the RAG retrieval contract.
- `cfb2b75`: recorded the scheduled-publishing database finding in the audit plan.
- `0425483`: added scheduled publication to the Phase 1 hardening sequence.
- No application code, schema, data, Storage objects, policies, Auth settings or deployments were changed by these commits. Production remains untouched.


## Migration history recovery completed — 2026-12-17

### Authoritative source recovered
- Read-only inspection confirmed that `supabase_migrations.schema_migrations` stores the complete SQL text in its `statements` array, in addition to version and name.
- All 10 applied migration statements were recovered from this column.
- The previous three repository SQL files were mapped to their actual database versions. Two were byte-for-byte identical; the third had the same executable SQL after removing explanatory comments.
- All 10 migrations now exist in `supabase/migrations/` with the exact 14-digit versions from the database history.
- Direct comparison confirms 10/10 SQL bodies match the database statements; eight files differ only by a final newline.
- The three old 12-digit filenames were removed and replaced by the corresponding 14-digit names. Seven missing historical files were restored from the database's stored SQL, not reconstructed from schema guesses.
- Supabase's live migration history was not changed and no SQL was executed or replayed.

### Current reconciliation status
- History rows: 10.
- Repository migration files: 10.
- Exact version matches: 10.
- Unmatched history rows/files: 0.
- Duplicate versions: 0.
- The reconciler CLI and its test suite have not yet been executed on a checked-out repository in this session. Direct source-to-file comparison is verified; CLI/CI execution remains pending.

### Remaining database drift
- The original `create_kv_table_9cc30208` migration creates one `key text_pattern_ops` index.
- Live schema contains three indexes with that same definition; two are not explained by migration history.
- The table has zero rows, no application-code reference was found in the repository, and `pg_stat_user_indexes` currently reports zero scans. The statistics reset timestamp is null and external/platform ownership is not established, so this is not sufficient evidence to drop them.
- No index or table was removed. Finding is tracked as A-17 / H-12 for ownership review.

### Repeatable database creation
- Historical migration files are now a complete versioned baseline.
- New migrations must be created with `supabase migration new <name>` (14-digit CLI timestamp).
- Next gate: run a clean `supabase db reset` inside an ephemeral GitHub Actions Supabase stack, then assert expected tables, constraints, policies, Storage buckets and scheduled job state.
- The workflow must never link to the shared Production database or run a linked reset. No remote branch or paid Supabase environment was created.

### Commits for migration recovery
- `f15faa4`: restored the exact 10 historical migration files and removed the three incorrect 12-digit filenames.
- `2f31eae` and `9098466`: updated the migration reconciliation report with exact source evidence.
- `2812d0e`: documented the 14-digit Supabase migration filename standard.
- `b2aaa60`: synchronized Content Modeling with the recovered migration state.
- `1fc0958`: resolved A-09 history/source alignment and added the duplicate-index finding A-17.
- `94bc0c5`: updated Phase 1 plan; clean bootstrap remains the gate.
- No database schema, data rows, Storage objects, policies, Auth settings or deployments changed. Production remains untouched.


## Isolated CI database scaffold — 2026-12-17

### Added on the development branch
- `supabase/config.toml`: local Supabase configuration pinned to PostgreSQL major version 17.
- `supabase/seed.sql`: deterministic fixture with content ID `00000000-0000-4000-8000-00000000c001`, section ID `00000000-0000-4000-8000-00000000c002`, and marker `CMS_HARDENING_TEST_2026_12_17`.
- `supabase/tests/001_schema_baseline.test.sql`: pgTAP checks for baseline tables, templates, media constraints/policies, RLS, Storage bucket privacy/limits, scheduled job and anonymous Draft isolation.
- `.github/workflows/database-ci.yml`: starts a local Supabase stack on a GitHub-hosted runner, resets only the local database, runs pgTAP and database lint, then stops the stack. It contains no Production credentials and does not link to a remote Supabase project.

### Execution status
- The workflow file and deterministic seed are committed, but GitHub currently reports zero workflow runs for the repository; no run is available for this commit.
- Therefore the clean bootstrap, seed execution, pgTAP tests and lint have **not** been verified yet.
- The test fixture has not been inserted into the shared Supabase database or any remote environment. It will be created only inside the ephemeral CI database when the workflow executes.
- This container has no Docker or Podman runtime, and installing the Supabase CLI through `npx` timed out. Local execution was not possible here.
- Next gate: enable/verify GitHub Actions execution for the repository or run the workflow from GitHub Actions UI. Do not claim a clean bootstrap until a successful run and logs are available.

### Commit
- `5cdbd62`: added the isolated database config, deterministic seed, pgTAP baseline tests and GitHub Actions workflow.
- No Supabase cloud project, migration history, schema, data, Storage object, policy, Auth setting or deployment was changed.


## Full migration CI verification — 2026-12-17

### Latest run
- GitHub Actions Run #14: [successful](https://github.com/hossainahmadloo/Portfolio-cms/actions/runs/50022209629).
- Checkout action is pinned to v7.0.1; the earlier Node 20 deprecation warning is eliminated.
- Migration reconciler unit tests: 5/5 passed.
- Reconciler CLI `--help`: passed.
- Remote-link guard: passed.
- Supabase local stack start: passed.
- Empty local database reset: passed; all 10 versioned migrations applied successfully.
- Deterministic seed: passed.
- pgTAP baseline assertions: 20/20 passed.
- Public schema lint: no errors.
- Local Supabase stack shutdown and runner cleanup: passed.

### Self-review correction
- The first CI attempt after adding the Node test suite failed because the CLI entrypoint ran during module import.
- The issue was identified from the failing CI log and fixed in `scripts/reconcile-migrations.mjs` by guarding `main()` with a direct-execution check using `import.meta.url`.
- The next full run passed all five unit tests and the complete database workflow. This is now covered by CI, so the import side-effect should not regress unnoticed.

### Current test boundary
- All migration and database tests run only in the ephemeral GitHub-hosted local Supabase stack.
- The deterministic fixture ID `00000000-0000-4000-8000-00000000c001` and marker `CMS_HARDENING_TEST_2026_12_17` were inserted and verified only in that ephemeral database. The runner and database were discarded after the run.
- Production still has 15 active content rows, 1 soft-deleted row and 43 revisions; the reserved fixture ID is absent. Its 10 migration history rows remain unchanged.
- No Production schema, data, Storage, RLS, Auth or deployment change was made.


## First additive Published Snapshot migration — 2026-12-17

### Prepared migration
- Generated through the new CLI-backed workflow: `supabase/migrations/20261217094635_add_content_publications.sql`.
- Adds `public.content_publications`, its RLS policies and indexes, and the admin-only `public.build_content_snapshot(uuid)` function.
- The snapshot contract includes visible sections, ordered blocks, media references, a flattened `media_objects` manifest, taxonomies and relation IDs. Signed URLs are not stored.
- Backfills currently Published content when the migration is applied. Legacy rows intentionally use `revision_id = NULL` where no exact historical publication revision can be proven.
- The snapshot builder fails if referenced media objects are missing or soft-deleted; this prevents publishing an incomplete media manifest.
- The migration is additive. It does not change public routes, Save/Publish behavior, the existing cron job or the live database.

### CI verification
- GitHub Actions Run #25: [successful](https://github.com/hossainahmadloo/Portfolio-cms/actions/runs/50024425426).
- 11 migrations applied from an empty ephemeral local database.
- 43 pgTAP assertions passed across two test files.
- Migration reconciler unit tests: 5/5 passed; CLI help check passed.
- Public schema lint: no errors.
- The new test fixture includes content ID `00000000-0000-4000-8000-00000000c001`, section ID `00000000-0000-4000-8000-00000000c002`, section-media ID `00000000-0000-4000-8000-00000000c004`, block ID `00000000-0000-4000-8000-00000000c005`, and marker `CMS_HARDENING_TEST_2026_12_17`. It exists only in the ephemeral CI database and was discarded with the runner.

### Live Production recheck
- Supabase migration history remains at the original 10 rows.
- `public.content_publications` does not exist in the live project.
- Live data remains 15 active contents, 1 soft-deleted content, 112 sections and 43 revisions.
- The reserved test content ID is absent.
- No live schema, data, Storage, RLS, Auth or deployment change was made.

### Repeatable migration workflow
- `.github/workflows/prepare-migration.yml` accepts exactly one reviewed `supabase/pending/<snake_case_name>.sql` file on the development branch.
- It refuses to run when `supabase/.temp/project-ref` exists, generates the official timestamp using `supabase migration new`, rebuilds a local database, runs tests and lint, and commits the generated migration only after success.
- The workflow has no remote Supabase credentials and does not apply migrations to Production.


## Second additive Revision migration — 2026-12-17

### Prepared migration
- Generated through the CLI-backed workflow: `supabase/migrations/20261217095629_add_revision_snapshot_v1.sql`.
- Adds `content_revisions.is_restorable BOOLEAN NOT NULL DEFAULT false`. Existing incomplete revision rows remain false; no legacy snapshot was rewritten.
- Adds `build_content_revision_snapshot(uuid)`, a private-to-admin read function that captures content metadata, all sections and blocks, content media, section media, media asset metadata, media-object references, taxonomy associations and relation IDs.
- The function refuses to build a complete snapshot when a referenced media asset is soft-deleted or its Storage object is missing.
- Adds a database check constraint: a revision cannot be marked restorable unless it contains a valid schema-version-1 snapshot with all required arrays.
- This migration does not yet change the application actions or make mutations atomic.

### CI verification
- GitHub Actions Run #30: [successful](https://github.com/hossainahmadloo/Portfolio-cms/actions/runs/50026086916).
- 12 migrations applied from an empty ephemeral local database.
- 65 pgTAP assertions passed across three test files.
- Migration reconciler unit tests: 5/5 passed; CLI help check passed.
- Public schema lint: no errors.
- Test fixtures cover legacy non-restorable revision `...c006`, complete revision `...c007`, and rejection of invalid revision `...c008` (the invalid row is not persisted).

### Application-level work still pending
- Existing `recordRevision` still uses the old incomplete snapshot path and ignores write errors. Until it is refactored, new revisions created by the current application will receive the safe default `is_restorable=false`.
- Existing `restoreRevision` does not yet enforce `is_restorable`; its action must be updated before the new flag can be relied on in the UI.
- `saveContent` still forces `PUBLISHED`; public routes still read mutable working tables; the scheduled-publish path remains unchanged.
- Therefore neither revision safety nor safe publication is complete. Do not apply either development migration to the shared Supabase database until the corresponding transactional application code and public-route cutover are ready.

### Live Production recheck
- Migration history remains 10 rows.
- `content_publications` does not exist.
- `content_revisions.is_restorable` does not exist.
- Live counts remain 15 active contents, 1 soft-deleted content, 112 sections and 43 revisions.
- Reserved test content ID `...c001` is absent.
- No live schema, data, Storage, RLS, Auth or deployment change was made.


## Third additive migration — transactional metadata Save and manual Publish

### Prepared migration
- Generated: `supabase/migrations/20261217101601_revision_and_manual_publish.sql`.
- Adds `record_content_revision`: content-row lock, sequential revision numbering, predecessor link, complete schema-v1 snapshot, and `is_restorable=true`.
- Adds `save_content_metadata`: updates editable metadata and creates MANUAL_SAVE revision in the same transaction; rejects publication lifecycle fields and leaves Published Snapshot untouched.
- Adds `publish_content`: updates publication status, creates PUBLISH revision, builds public snapshot and updates `content_publications` in one transaction.
- These functions are not yet wired into the Next.js actions. Existing Save and Publish actions still use their old direct-table paths until the application refactor is committed.

### CI verification
- GitHub Actions Run #46: [successful](https://github.com/hossainahmadloo/Portfolio-cms/actions/runs/50029744532).
- 13 migrations applied from an empty ephemeral database.
- 91 pgTAP assertions passed across four test files.
- 5 migration-reconciler unit tests passed; CLI help check passed.
- Public schema lint: no errors.
- New tests verify Save does not mutate the public snapshot, Publish points the public snapshot at a PUBLISH revision, and both revisions are complete/restorable.

### Frontend CI
- GitHub Actions Run #11 completed the Lint, Type Check and Production Build steps successfully.
- Added `eslint.config.mjs`, pinned ESLint/Next lint dependencies and committed `package-lock.json` for repeatable installs.
- Admin feedback is scoped to the admin layout and wrapped in Suspense; restore is blocked until transactional restore exists.

### Remaining application work
- Refactor `saveContent` to call `save_content_metadata` and stop forcing `PUBLISHED`.
- Refactor `publishContentNow` to call `publish_content`.
- Refactor the shared `recordRevision` helper to call `record_content_revision` and propagate errors; move section/block/media/taxonomy/relation/template mutations into transaction-boundary RPCs.
- Switch public home and detail routes to `content_publications`; add snapshot-based Storage authorization before removing mutable-table public access.
- Replace the status-only cron with transactional scheduled publication; implement archive/unpublish and transactional restore.
- Editor redesign remains after these backend and publication-safety steps.

### Production status
- The shared Supabase project remains unchanged: 10 migration-history rows; no `content_publications` table; no `is_restorable` column; 15 active contents, 1 soft-deleted content, 112 sections and 43 revisions.
- Reserved test fixture ID `...c001` is absent.
- No remote migration, data, Storage, RLS, Auth or Production deployment was performed.

---

## Application RPC wiring — 2026-12-17

### Code changes prepared on development branch
- `saveContent` now sends existing-content metadata to `save_content_metadata`; it no longer forces `PUBLISHED`, writes `published_at`, or revalidates/redirects to the public page after Save.
- The legacy create branch now always creates a Draft and records its initial revision; it does not honor a submitted Published status.
- `recordRevision` now calls `record_content_revision` and throws on database errors or an empty RPC result. Revision numbering and complete snapshot creation are delegated to the database.
- `publishContentNow` now calls `publish_content`; the direct status update and second non-transactional revision write have been removed.
- Added static CMS action contract tests and wired them into Frontend CI.
- Added the Save/Publish transaction contract to the PRD and Content Modeling documents.

### Verification state
- Code and test changes are committed on the development branch; CI verification is pending.
- Existing pgTAP coverage in `004_transactional_publish.test.sql` verifies that Save leaves publication status and public snapshot unchanged, and that a later Save does not replace the published revision pointer.
- The new application contract tests verify that the Next.js actions call the intended RPCs and do not regress to direct lifecycle updates.
- No remote Supabase migration, shared-database data mutation, Storage change, RLS/Auth change or Production deployment was performed.

### Remaining risks
- Section, block, media, taxonomy and relation mutations still call the shared revision helper after their own separate writes; they are not yet one atomic mutation-plus-revision transaction.
- The legacy create path inserts a Draft and its template sections before recording the first revision; full atomic create remains outside this package.
- Public routes still need the separate Published Snapshot read-path cutover before Save/Publish safety is complete end to end.

---

## RPC integration package — final verification, 2026-12-17

### Development branch
- Verified branch head: `67dcd20f38275fb6ce3d4cdaf5c961e88aa33fc2`.
- `saveContent` calls `save_content_metadata` for existing content. The submitted form no longer contains a hidden Published status; Save returns to the editor and does not revalidate or redirect to a public content route.
- The legacy create branch always creates a Draft and records its initial revision.
- `recordRevision` calls `record_content_revision`; database errors and empty results fail the action instead of being silently ignored.
- `publishContentNow` calls `publish_content`; the previous direct status update plus separate revision insert were removed.
- The editor now exposes distinct Save and Publish actions. Save is labelled «ذخیره تغییرات» and Publish «انتشار در سایت».

### Verified CI evidence
- Frontend CI [Run #16](https://github.com/hossainahmadloo/Portfolio-cms/actions/runs/50048854480): Lint, Type Check, 4/4 CMS action contract tests and Production Build passed.
- Database CI [Run #61](https://github.com/hossainahmadloo/Portfolio-cms/actions/runs/50048854403): clean ephemeral Supabase database bootstrap passed with all 15 repository migrations; 91 pgTAP assertions across 4 files passed; migration reconciler tests passed; public schema lint reported no errors.
- The pgTAP test `004_transactional_publish.test.sql` verifies Save does not change publication status or create/replace a public snapshot, and that Save after Publish does not change the published snapshot or its revision pointer.
- The application contract tests verify that the Next.js actions call the intended RPCs and the editor separates Save from Publish.

### Important end-to-end boundary — NOT VERIFIED
- A read-only query against the shared Supabase project returned NULL for `save_content_metadata`, `record_content_revision`, `publish_content` and `content_publications`. The additive migrations have not been applied to the shared project.
- The public homepage and content detail route still use the legacy mutable-table reader whenever `CMS_PUBLISHED_SNAPSHOT_READS` is not exactly `true`. The actual Preview/Production environment-variable value has not been verified in this package.
- Therefore the database-level invariant is verified in isolated CI, but the live public website is **not yet proven** to remain unchanged after Save. A runtime end-to-end test is blocked until the additive migrations and Snapshot route cutover are available in an isolated database or explicitly approved shared environment.
- No remote migration, live data mutation, Storage/RLS/Auth change, or Production deployment was performed.

### Remaining risks
- Section, block, media, taxonomy and relation mutations still perform their data write and revision recording as separate requests. The helper now creates a complete revision and propagates errors, but these mutations are not yet atomic as a whole.
- The legacy create path inserts a Draft and template sections before recording its first revision; atomic create is still open.
- Transactional Restore, scheduled-publication cutover and public Snapshot route cutover remain open.
- Do not mark the complete Save-to-publication workflow production-ready until the public route cutover and runtime Save → unchanged public snapshot → Publish → changed public snapshot test pass.
