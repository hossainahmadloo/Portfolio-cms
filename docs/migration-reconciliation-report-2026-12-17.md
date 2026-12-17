# Migration Reconciliation Report

**Checked:** 2026-12-17  
**Supabase project:** `cmqgbrzhgizpamzudyxr`  
**Repository:** `hossainahmadloo/Portfolio-cms`  
**Branch:** `feat/migration-reconciliation-tool`

## Scope and safety

- The database migration history was read from `supabase_migrations.schema_migrations`, including its `statements` array.
- All 10 stored SQL statements were recovered from that authoritative database history using read-only queries.
- The three previously tracked SQL files were compared against their corresponding stored statements. Two matched exactly; the third matched exactly after removing its explanatory SQL comments.
- Ten correctly versioned migration files were restored to the repository using the exact SQL stored in the database. The three legacy 12-digit filenames were removed after their content was mapped to the original 14-digit database versions.
- Every restored file was compared with its stored database statement. Two files are byte-for-byte identical; the other eight differ only by one final newline. All 10 SQL bodies otherwise match exactly.
- No SQL was executed or replayed against the live Supabase project. All 13 migration files were executed only against a fresh ephemeral local Supabase database in GitHub Actions; its test fixture and database were discarded with the runner. No live database schema, data, migration history, Storage object, policy, Auth setting or deployment was changed.

## Reconciled result

| Measure | Result |
|---|---:|
| Applied migration history rows | 10 |
| Historical SQL files matching Production baseline | 10 |
| Development-only incremental migration files | 3 |
| Total SQL migration files on development branch | 13 |
| Exact version matches | 10 |
| Applied versions without exact-version file | 0 |
| Name-based candidate associations | 0 |
| Development-only files not yet in Production history (expected) | 3 |
| Duplicate history versions | 0 |
| Duplicate repository file versions | 0 |
| SQL statement bodies matching stored history | 10 / 10 |

**Status: Historical Production baseline reconciled; three additive development-only migrations are prepared and CI-tested.**

## Recovered migration inventory

| Version | Name | Repository file | SQL comparison |
|---|---|---|---|
| `20261014091136` | `create_kv_table_9cc30208` | `20261014091136_create_kv_table_9cc30208.sql` | Exact |
| `20261214205311` | `initial_portfolio_cms` | `20261214205311_initial_portfolio_cms.sql` | Exact |
| `20261214205452` | `secure_media_storage` | `20261214205452_secure_media_storage.sql` | Exact |
| `20261215060528` | `repair_public_media_asset_rls` | `20261215060528_repair_public_media_asset_rls.sql` | Exact |
| `20261215075138` | `add_section_scoped_media` | `20261215075138_add_section_scoped_media.sql` | Exact |
| `20261215075315` | `allow_section_video_embed_without_asset` | `20261215075315_allow_section_video_embed_without_asset.sql` | Exact |
| `20261215075523` | `public_section_media_access` | `20261215075523_public_section_media_access.sql` | Exact |
| `20261216091920` | `create_portfolio_media_preview_bucket` | `20261216091920_create_portfolio_media_preview_bucket.sql` | Exact |
| `20261216091936` | `allow_video_file_section_media` | `20261216091936_allow_video_file_section_media.sql` | Exact |
| `20261216092406` | `restore_existing_section_media_role_constraint` | `20261216092406_restore_existing_section_media_role_constraint.sql` | Exact |

## Remaining schema drift outside migration history

The recovered migration chain is now complete and version-aligned. A separate live-schema inventory identified one confirmed unexplained index discrepancy:

- The `20261014091136_create_kv_table_9cc30208` migration creates one `key text_pattern_ops` index on `public.kv_store_9cc30208`.
- The live database currently contains three indexes with that same definition: `kv_store_9cc30208_key_idx`, `kv_store_9cc30208_key_idx1` and `kv_store_9cc30208_key_idx2`.
- Therefore, two duplicate indexes are not explained by the recovered migration history.
- The table currently has zero rows and RLS enabled without policies. No index has been dropped. Application/platform ownership and index usage must be checked before preparing a cleanup migration.

The other reviewed objects include the two Storage buckets, section-media table and policies, custom functions/triggers, and the final media-role constraint. The final role constraint excludes the temporary `VIDEO_FILE` value, matching the last two migration statements.

## Reproducible database strategy

1. Keep these 10 historical files immutable as the recovered Production baseline. Do not edit or reorder them.
2. Use the CLI-backed `.github/workflows/prepare-migration.yml` workflow to create each new migration with `supabase migration new <name>`; new filenames must use the CLI-generated 14-digit timestamp. The first development-only migration is `20261217094635_add_content_publications.sql`.
3. Build and validate a clean database in an isolated ephemeral Supabase stack in GitHub Actions. Never point `db reset` at the shared Production project.
4. Add future changes only as additive forward migrations after the clean bootstrap succeeds.
5. Existing Production migration history is now aligned by version, but no Production migration was applied during this reconciliation.
6. A clean bootstrap passed in GitHub Actions Run #46: all 13 migrations applied from an empty local database, the deterministic seed executed, 91 pgTAP assertions and 5 migration-reconciler unit tests passed, the CLI help check passed, public-schema lint reported no errors, and the local stack was stopped.
7. Before any new remote migration, review the SQL and verify local/remote migration lists. All three current development-only migrations have passed local CI but are not applied remotely. Production execution remains a separately approved operation.

## Verification boundary

The exact Production-history-to-repository comparison was performed read-only and all 10 historical SQL bodies matched. The development branch now contains three additional, forward-only migrations that are expected not to appear in Production history until separately approved and applied. GitHub Actions Run #25 applied all 11 development-branch migrations to a fresh ephemeral database, passed 43 pgTAP assertions and all five migration-reconciler unit tests, passed the CLI help check, and reported no public-schema lint errors. The strict CLI comparison against a saved 10-row JSON export was not separately run; the 10/10 historical source comparison was performed directly against the live read-only history result and repository files.

## Decision boundary

- Migration history reconciliation: complete.
- Recovery of missing historical SQL: complete.
- Version alignment in the development branch: complete.
- Duplicate-index cleanup: not performed; pending usage and ownership review.
- Clean database bootstrap in isolated CI: passed Run #25 with 11 migration files.
- Migration reconciler CLI/unit tests: 5/5 passed; CLI help check passed.
- New incremental migrations: two additive migrations prepared and CI-tested; not applied to the shared Supabase project.
- Production: unchanged.
