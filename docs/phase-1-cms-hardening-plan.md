# CMS Hardening — Phase 1 Execution Plan

**Date:** 2026-12-17  
**Repository:** `hossainahmadloo/Portfolio-cms`  
**Development branch:** `feat/migration-reconciliation-tool`  
**Status:** Audit findings verified; implementation blocked on migration-history reconciliation and isolated test database.  
**Production:** No changes made.

## 1. Objective

Improve the existing CMS without replacing it. The work is split into database/migration integrity, revision and publication safety, and the Content Editor architecture. Existing records and IDs must remain intact.

## 2. Verified baseline

### Database and migrations
- Supabase project is `ACTIVE_HEALTHY`, PostgreSQL 17.11, region `eu-west-2`.
- Database migration history contains 10 applied versions.
- The development branch now contains 10 SQL migration files with the exact 14-digit versions from the database history.
- All 10 SQL statement bodies were recovered from `supabase_migrations.schema_migrations.statements` and compared against the repository files; all match (only final-newline differences on eight files).
- The previous three 12-digit filenames were replaced by their original 14-digit database versions. Seven missing files were restored from the authoritative history statements.
- No historical SQL was guessed, and no SQL was replayed against the live database.
- A clean bootstrap in isolated CI is not yet executed; this is the remaining migration validation gate.

### Data
- 15 active contents: 7 Published and 8 Draft.
- 1 soft-deleted content.
- 112 content sections, 43 revisions, 3 active media assets.
- 0 rows in `content_blocks`, 0 `content_media` links and 2 `content_section_media` links.
- All 16 content records currently have revision history.
- All 43 current revision snapshots contain `content` and `sections`; none contain media, relations or taxonomy associations.
- There are 12 `PUBLISH` revisions and no populated `based_on_revision_id` links.
- All currently published content has a non-null `published_at`.

### Current implementation defects
| ID | Finding | Severity | Evidence / impact |
|---|---|---|---|
| H-01 | Save action hardcodes `PUBLISHED` | Critical | Editing form submits hidden Published status; save action updates content and published timestamp, then redirects to the public URL. |
| H-02 | Revision insert errors are ignored | High | `recordRevision` does not inspect read or insert errors. Content mutation may succeed without a verified revision. |
| H-03 | Restore is non-transactional and incomplete | Critical | It deletes all sections, recreates sections/blocks with new IDs, ignores section-delete errors and omits media, taxonomy and relation associations. Section media can be cascade-deleted. |
| H-04 | Public site reads mutable working tables | Critical | Public read policies expose Published rows from the same tables the editor updates. A published item can change publicly before an explicit publish operation. |
| H-05 | Revision snapshots are incomplete | High | Current snapshots omit media and relationship data; old revisions cannot be assumed to reconstruct the complete page. |
| H-06 | Rich-text contract is unresolved | Medium | Editor stores `{html,text}` in `content_data`; the model/workflow also describes structured blocks. No live block rows exist to validate conversion. |
| H-07 | Editor uses deprecated `document.execCommand` | Medium | Formatting and insertion behavior is tied to a deprecated browser API. |
| H-08 | No autosave or durable unsaved-state flow | Medium | Current editor relies on explicit form submission. |
| H-09 | Media operations have failure windows | High | Upload/metadata and replacement/removal steps are not atomic; failures can leave orphaned files or broken associations. |
| H-10 | No automated test suite/CI workflow found | High | Package scripts expose build/lint/typecheck and migration-reconcile tests only; no CMS behavior tests are tracked. |
| H-11 | Scheduled publishing bypasses revision and snapshot workflow | High | Active `pg_cron` job `portfolio-cms-publish-due` directly updates `contents` to `PUBLISHED`; it does not create a complete revision or update the planned `content_publications` snapshot. |
| H-12 | Two duplicate indexes exist outside the recovered migration history | Medium | The baseline creates one `key text_pattern_ops` index on `kv_store_9cc30208`; live schema has three identical indexes. Table is empty and no repo reference was found, but platform ownership is unconfirmed. |
| H-13 | Media deletion must respect immutable public snapshot references | High | `removeMedia` checks mutable links only and removes the Storage object before soft-deleting metadata. After snapshot cutover, a file can remain referenced by a public snapshot after the working-copy link is removed. |

### Advisor findings
- One duplicate-index group on `public.kv_store_9cc30208` (three identical key indexes).
- 13 multiple-permissive-policy warnings, mostly overlapping admin and public SELECT policies.
- 9 foreign keys without covering indexes.
- One RLS-enabled table without policies: `kv_store_9cc30208` (0 rows; RLS denies ordinary API access).
- Leaked-password protection is disabled.
These are review items, not automatic deletion instructions. Do not remove policies or indexes until their purpose and query/access semantics are verified.

## 3. Recommended implementation sequence

### Phase 1A — Migration source reconciliation and clean bootstrap (COMPLETE)
1. Recover original SQL from the authoritative `supabase_migrations.schema_migrations.statements` ledger. **Done: all 10 statements recovered.**
2. Compare every stored statement with its versioned repository file. **Done: 10/10 SQL bodies match.**
3. Keep the recovered historical files immutable and use the 14-digit versions recorded by Supabase. **Done.**
4. Validate a clean bootstrap in an ephemeral Supabase stack inside GitHub Actions. **Done: Run #30 passed with 12 migrations and 65 pgTAP assertions.**
5. Do not reset the live database, replay applied migrations, mutate migration history or synthesize historical SQL.
6. After clean bootstrap passes, create only additive forward-only migration files using `supabase migration new <name>`. **Done:** `.github/workflows/prepare-migration.yml` generates timestamped files from one reviewed pending SQL file and commits only after isolated tests pass. The first two generated migrations are `20261217094635_add_content_publications.sql` and `20261217095629_add_revision_snapshot_v1.sql`.

**Exit criteria:** historical inventory and SQL source are reconciled; clean bootstrap and schema assertions pass in isolated CI; forward-only migration workflow is documented and exercised. **All Phase 1A exit criteria are met.** The development branch now has three additive migrations beyond the 10-file Production baseline; all are CI-tested but not applied remotely.

### Phase 1B — Revision and publication safety
1. Add a published snapshot read model while retaining existing working tables. **Prepared and CI-tested:** migration `20261217094635_add_content_publications.sql` creates `content_publications` and the public snapshot builder. Not applied to the shared database.
2. Backfill the seven currently published contents additively from their current live state. **SQL is included in the migration; live backfill is pending explicit approval to apply it.**
3. Add a complete revision snapshot contract and `is_restorable` flag. **Prepared and CI-tested:** migration `20261217095629_add_revision_snapshot_v1.sql` adds the flag and complete snapshot builder. The 43 legacy revisions remain non-restorable; the migration is not applied to the shared database.
4. Implement a transactional content-mutation boundary: lock the content row, apply the requested mutation, create a complete revision, and link `based_on_revision_id` in one transaction. **Partial:** migration `20261217101601_revision_and_manual_publish.sql` provides and tests `record_content_revision`, `save_content_metadata` and `publish_content`; section, block, media, taxonomy, relation and template mutations still need to be moved behind transactional operations.
5. Implement atomic manual Publish, unpublish/archive and scheduled Publish. **Partial:** manual `publish_content` is implemented and CI-tested; archive/unpublish and scheduled Publish still use old paths and remain pending.
6. Refactor server actions so Save changes only the working copy, Preview remains private, and Publish is the only operation that changes the public snapshot.
7. Move public pages and lists to the published read model. Keep existing working-table read policies until route and Storage tests pass.
8. Replace public Storage authorization with snapshot-based media-object references; block deletion of files referenced by any active public snapshot.
9. Remove public access to mutable working tables only after public routes and Storage access are verified against the snapshot.
10. Replace restore with a transactional operation that restores the complete supported snapshot, preserves IDs and creates a new RESTORE revision without publishing.

**Current blocker:** the database snapshot and transactional metadata/manual-publish functions are prepared, but the application actions have not yet been refactored to call them. `saveContent` still forces `PUBLISHED`; `recordRevision` still ignores write errors and records an incomplete snapshot; `restoreRevision` is blocked in the UI/server action until a transactional restore function exists; public routes still read mutable working tables; scheduled publication still uses the old status-only path. Do not apply these migrations to the shared database until the matching application code and route cutover are ready.

**Exit criteria:** save cannot publish; edits do not change the current public version; manual and scheduled publish share one atomic path; a due item cannot become Published without a revision and snapshot; restore is atomic and complete; legacy revisions are explicitly non-restorable; media referenced by a public snapshot cannot be deleted; public access cannot read unpublished working data.

### Phase 1C — Content Editor architecture
1. Preserve the existing shared editor shell and separate Article / Case Study workflows.
2. Build typed Case Study section editors from template definitions and section types.
3. Make ordered blocks canonical for Article authoring, with a compatibility adapter for existing HTML/text payloads.
4. Add block ordering and validation.
5. Replace the deprecated editor interaction layer only after the document contract is tested.
6. Add explicit dirty/saved/error states. Autosave remains a later increment.

**Exit criteria:** no raw JSON in the normal authoring path; existing content remains readable; section/block/media relationships survive editing and restore.

### Phase 1D — Cleanup and performance
1. Verify whether `kv_store_9cc30208` is used by application code or platform tooling.
2. If confirmed redundant, stage a migration dropping only duplicate indexes while preserving one equivalent index.
3. Review overlapping SELECT policies for semantic equivalence before consolidation.
4. Add FK indexes only where query plans/workload justify them.
5. Review leaked-password protection separately; test Auth impact before changing it.

**Exit criteria:** every removal is justified by code usage, constraints and access tests; no warning is silenced by weakening security.

## 4. Test data and environment boundary

The current Vercel Preview deployment does not imply a separate Supabase database. Preview and Production currently share the same Supabase project/database; only the Preview Storage bucket is separate.

Environment decision:
- The Supabase organization is currently on the Free plan. Managed Supabase Branching requires Pro; the current branch quote is USD 0.01344/hour. No branch has been created.
- The user's local environment was previously reported without Docker Desktop/local Supabase.
- Preferred test isolation: an ephemeral local Supabase stack started inside a GitHub Actions runner. **Implemented and verified:** Run #25 applied the 11-file development migration chain and passed 43 pgTAP tests. No managed Supabase Branch was created. (Docker is available on the hosted runner). Each run starts from an empty database, applies the repository migrations and deterministic seed, runs tests, and is discarded with the runner. This is not a persistent interactive database; local Docker or an explicitly approved paid remote environment would be needed for that.
- The workflow must not link to the Production project, use Production credentials, or run `db reset --linked`.
- GitHub Actions usage must remain within the account's included quota; any paid usage requires prior approval.

Implementation status:
- The local Supabase config, deterministic `seed.sql`, pgTAP baseline tests and `.github/workflows/database-ci.yml` are now committed on the development branch.
- GitHub Actions Run #46 completed successfully. The ephemeral Supabase stack started, all 13 development-branch migrations replayed from an empty local database, the deterministic seed executed, all 91 pgTAP assertions passed, 5 migration-reconciler tests passed, the CLI help check passed, `supabase db lint --level error --schema public` reported no schema errors, and the stack stopped successfully.
- The deterministic fixture (content `...c001`, section `...c002`, section-media `...c004`, block `...c005`, legacy revision `...c006`, complete revision `...c007`) was created and tested only in the ephemeral local CI database, then discarded with the runner. Invalid revision ID `...c008` was rejected and not persisted. Run #46 additionally verified that Save creates a restorable working revision without changing the public snapshot, while Publish atomically updates the revision pointer and public snapshot. No fixture was inserted into the shared Supabase database or any remote environment.
- Local Docker/Podman is still unavailable in the execution container; GitHub Actions is the verified database test environment. The first incremental migration is committed on the development branch but not applied to the shared Supabase project.

Therefore:
- Do not insert test content into the shared database.
- First make the repository bootstrap reproducible, then validate it in the ephemeral isolated runner.
- Use test content ID `00000000-0000-4000-8000-00000000c001`.
- Add marker `CMS_HARDENING_TEST_2026_12_17` to the test content and related test fixtures.
- Test data creation must be deterministic and reversible.

## 5. Positive and negative trade-offs

| Direction | Benefits | Costs / risks |
|---|---|---|
| Add a published snapshot read model | Stops editor saves from changing the public version; preserves current tables and IDs | Requires public route and Storage read-path migration |
| Transactional revision/restore functions | Prevents partial restore and missing history | Requires reviewed database functions and integration tests |
| Typed Article / Case Study editors | Aligns editor behavior with the content model | Requires an explicit canonical document contract and compatibility adapter |
| Additive migrations | Lower risk to existing data | Migration reconciliation must be solved first |
| Delay cleanup until usage is known | Avoids deleting platform or app dependencies | Some known duplicate indexes and warnings remain temporarily |

## 6. Work completed in this phase

- Read-only live database inventory and Advisor checks refreshed.
- Current editor, save, revision, restore and preview code inspected.
- Current PRD and Content Modeling requirements reviewed.
- This execution plan and synchronized document addenda prepared on the development branch.
- No application code, database schema, data, Storage objects, policies, Auth settings or deployments changed.

## 7. Blockers before schema implementation

1. Historical migration source/version drift is resolved, and clean bootstrap is verified in isolated CI. Remaining open items: duplicate-index ownership review (H-12), then implementation of Revision/Publish/Snapshot.
2. Preview and Production share the database; an isolated database is required for test fixtures and migration validation.
3. Public route inventory and Storage policy migration must be completed before changing public RLS access.
4. Current legacy revisions are incomplete and must not be treated as fully restorable.

---

## RPC integration package — verification update, 2026-12-17

- **Application wiring implemented:** `saveContent` uses `save_content_metadata`; `recordRevision` uses `record_content_revision` and propagates errors; `publishContentNow` uses `publish_content`. The editor now has separate Save and Publish controls.
- **Frontend verification:** [Run #16](https://github.com/hossainahmadloo/Portfolio-cms/actions/runs/50048854480) passed Lint, Type Check, 4 CMS action contract tests and Production Build.
- **Database verification:** [Run #61](https://github.com/hossainahmadloo/Portfolio-cms/actions/runs/50048854403) passed clean bootstrap of all 15 migrations, 91 pgTAP assertions across 4 files, migration reconciler tests and schema lint.
- **Boundary:** verification ran only on the ephemeral CI database. Read-only inspection confirms the shared Supabase project still lacks the three RPCs and `content_publications`; no remote migration was applied.
- **Open critical dependency:** public routes still fall back to mutable working tables unless `CMS_PUBLISHED_SNAPSHOT_READS === "true"`. Consequently, the DB snapshot invariant passes, but end-to-end public isolation after Save is not yet verified. Snapshot route cutover and runtime testing remain required.
- **Other open risks:** non-metadata mutations are not yet transactionally coupled to revision recording; create is not atomic; Restore and scheduled publication still need their own complete integration work.
- Production and the shared database remain unchanged.
