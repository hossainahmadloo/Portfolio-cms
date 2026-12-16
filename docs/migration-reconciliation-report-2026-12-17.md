# Migration Reconciliation Report

**Checked:** 2026-12-17  
**Supabase project:** `cmqgbrzhgizpamzudyxr`  
**Repository:** `hossainahmadloo/Portfolio-cms`  
**Branch:** `feat/migration-reconciliation-tool`

## Scope and safety

- Migration history was retrieved using the read-only migration-list operation.
- Repository inventory was limited to the three SQL files under `supabase/migrations/`.
- No SQL was executed, parsed, replayed, or reconstructed.
- No database schema, data, migration history, storage object, policy, or deployment was changed.
- A matching migration name is only a candidate association. It does not establish that the SQL contents are equivalent to the applied database migration.

## Summary

| Measure | Result |
|---|---:|
| Applied migration history rows | 10 |
| SQL files in repository | 3 |
| Exact version matches | 0 |
| Applied versions without exact-version file | 10 |
| Name-based candidate associations | 3 |
| Applied entries with no name candidate | 7 |
| Repository files whose version is absent from history | 3 |
| Duplicate history versions | 0 |
| Duplicate repository file versions | 0 |

## Applied database history

| Applied version | Applied name | Reconciliation status | Candidate repository file |
|---|---|---|---|
| `20261014091136` | `create_kv_table_9cc30208` | `APPLIED_WITHOUT_FILE` | — |
| `20261214205311` | `initial_portfolio_cms` | `POSSIBLE_TIMESTAMP_MISMATCH` | `202612150001_initial_portfolio_cms.sql` |
| `20261214205452` | `secure_media_storage` | `POSSIBLE_TIMESTAMP_MISMATCH` | `202612150002_secure_media_storage.sql` |
| `20261215060528` | `repair_public_media_asset_rls` | `POSSIBLE_TIMESTAMP_MISMATCH` | `202612150003_repair_public_media_asset_rls.sql` |
| `20261215075138` | `add_section_scoped_media` | `APPLIED_WITHOUT_FILE` | — |
| `20261215075315` | `allow_section_video_embed_without_asset` | `APPLIED_WITHOUT_FILE` | — |
| `20261215075523` | `public_section_media_access` | `APPLIED_WITHOUT_FILE` | — |
| `20261216091920` | `create_portfolio_media_preview_bucket` | `APPLIED_WITHOUT_FILE` | — |
| `20261216091936` | `allow_video_file_section_media` | `APPLIED_WITHOUT_FILE` | — |
| `20261216092406` | `restore_existing_section_media_role_constraint` | `APPLIED_WITHOUT_FILE` | — |

## Repository SQL files

| Repository filename | Filename version | Status against applied history |
|---|---|---|
| `202612150001_initial_portfolio_cms.sql` | `202612150001` | `FILE_NOT_IN_HISTORY` |
| `202612150002_secure_media_storage.sql` | `202612150002` | `FILE_NOT_IN_HISTORY` |
| `202612150003_repair_public_media_asset_rls.sql` | `202612150003` | `FILE_NOT_IN_HISTORY` |

## Interpretation

1. The repository uses 12-digit migration filename prefixes, while the database history contains 14-digit versions. The reconciler now accepts both filename lengths but treats them as different identifiers; it does not truncate or infer equality.
2. Three names match after normalization. They are reported only as `POSSIBLE_TIMESTAMP_MISMATCH`, not as exact matches.
3. Seven applied history entries have no same-name candidate among the three tracked SQL files.
4. The three repository files do not have exact version identifiers present in the database history.

## Decision boundary

This report establishes a **migration history / repository filename mismatch**. It does not establish:
- that any candidate SQL file is equivalent to the applied migration;
- that a missing migration's SQL can be safely reconstructed;
- that the current live schema is identical to any repository SQL file;
- which forward-only repair or reconciliation strategy should be selected.

No equivalence or remediation decision is made in this report. Those decisions remain blocked pending independent evidence and human review.
