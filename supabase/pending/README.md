# Pending migration SQL

This folder is a staging area for one reviewed SQL migration at a time. Files here are **not** applied to any remote database.

## Workflow

1. Add exactly one file named in snake_case, for example `add_content_publications.sql`.
2. Commit it to `feat/migration-reconciliation-tool`.
3. GitHub Actions runs `supabase migration new <name>` to generate the official 14-digit timestamped filename.
4. The workflow copies the reviewed SQL into that generated migration, starts an isolated local Supabase stack, resets the database from the complete migration chain, runs the migration-reconciler tests, pgTAP tests and schema lint.
5. Only if every check passes, the workflow commits the generated migration to this development branch and removes the pending file.

## Safety boundaries

- The workflow refuses to run if `supabase/.temp/project-ref` exists.
- It has no Supabase Production credentials and never links to a remote project.
- It processes one pending SQL file per run.
- A failed migration or test does not create a committed executable migration.
- Generated migrations still require human review. They are not applied to Production by this workflow.
- Production execution, migration merge and deployment remain separate approval steps.
