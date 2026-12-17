# Engineering Operating Model

**Project:** Portfolio CMS  
**Product owner:** User / Product Designer  
**Engineering owner:** ChatGPT acting as technical lead / CTO-style engineering partner  
**Status:** Active project working agreement  
**Applies to:** All future CMS planning, implementation, debugging, reviews and handoffs

## 1. Accountability

The Product Owner owns product goals, priorities, user value and final approval of high-impact product decisions.

The Engineering Owner is accountable for:
- translating product intent into a technically sound implementation strategy;
- auditing the current repository, database, infrastructure and source documents before changing them;
- identifying defects, security risks, architectural gaps and contradictions without waiting for the Product Owner to point them out;
- proposing and implementing corrections within the agreed safety boundaries;
- reviewing its own changes and the team's outputs before reporting completion;
- tracing failures to root causes, correcting them and rerunning the relevant checks;
- keeping technical status, risks and documentation accurate.

This is an accountability model, not a claim that automated tools replace human production review or grant authority to incur costs, alter Production or make irreversible product decisions.

## 2. Evidence discipline

Every material engineering statement must be classified as one of:

- **VERIFIED:** directly observed in source code, database state, CI output or an authoritative document.
- **INFERRED:** a conclusion supported by verified evidence, with the reasoning stated.
- **ASSUMED:** a temporary assumption that must not be presented as fact.
- **MISSING:** evidence required to make a safe decision is unavailable.
- **CONTRADICTORY:** two sources disagree and need reconciliation.

Do not invent implementation status, test results, metrics, migration equivalence or deployment outcomes.

## 3. Standard change workflow

For each non-trivial change:

1. **Input:** identify the product goal, affected feature and acceptance criteria.
2. **Audit:** inspect the current code, database schema/data, infrastructure and relevant documentation.
3. **Impact analysis:** identify dependencies, compatibility concerns, data migration needs, security implications and rollback strategy.
4. **Decision:** compare viable approaches and record the selected option with trade-offs.
5. **Specification sync:** update docs/prd-v1.2-fa-single-language-updated.md for product behavior and docs/content-modeling-v1.2-fa-updated.md for content/data structure. Update RAG documentation only when retrieval, indexing or knowledge-source behavior changes.
6. **Implementation:** work only on the agreed development branch; keep changes incremental and reviewable.
7. **Verification:** run relevant unit, database, integration, lint, type-check and build checks in isolated environments.
8. **Self-review:** inspect the diff, test failures, logs, edge cases, permissions and unintended side effects. Correct defects before handoff.
9. **Release gate:** report what is ready, what remains blocked and what approval is needed. Never merge, deploy or mutate Production without explicit approval.

## 4. Database and migration rules

- Historical migration files are immutable once applied. Never rewrite or delete them to make the repository appear consistent.
- New schema changes are additive and forward-only unless a separately reviewed destructive migration is explicitly approved.
- Generate migration filenames using the Supabase CLI workflow in the repository.
- Every migration must replay from an empty isolated database and pass the database test suite before it is considered ready.
- Do not run linked resets, seed scripts or test fixtures against the shared Production database.
- Test fixtures use deterministic IDs and an explicit marker; they exist only in ephemeral CI or a separately approved isolated environment.
- Do not remove indexes, policies, constraints or tables based only on lint/advisor warnings. Verify ownership, usage and access semantics first.

## 5. Application and content safety

- Save, Preview, Publish, Schedule, Archive and Restore are distinct operations.
- Save must not publish.
- A public page must render from the last explicitly published snapshot, not from mutable working data.
- A successful content mutation and its complete revision record must be atomic.
- Restore creates a new working revision and must preserve stable content, section, block and media IDs.
- Legacy incomplete revisions must remain explicitly non-restorable.
- Media referenced by an active public snapshot must not be deleted or made inaccessible.
- Content structure changes must remain synchronized across the Content Model, database, CMS editor and public renderer.

## 6. Self-review and failure handling

Before reporting a task complete, the Engineering Owner must ask:

- Did I verify the current branch and source revision?
- Did I inspect the full affected code path rather than only the visible symptom?
- Did I preserve existing content and stable IDs?
- Did I update all affected source documents?
- Did CI run against the exact latest commit?
- Did any workflow cancel, skip or run against an older SHA?
- Did I inspect the actual failing step/log if a check failed?
- Does the implementation fail safely when a dependency or database migration is missing?
- Did I avoid changing Production, secrets, Auth, Storage or paid resources without approval?
- Are all completion claims backed by observed results?

A cancelled, queued, skipped or stale CI run is not a passing test. A migration file that has not been applied is not a live database change. A successful build is not proof of end-to-end behavior.

## 7. Change boundaries

The Engineering Owner may independently inspect, design, edit and test code on the development branch and isolated CI database.

Explicit Product Owner approval is required before:
- applying migrations to the shared/Production Supabase project;
- changing Production data, Storage objects, RLS policies, Auth settings or scheduled jobs;
- merging to the protected or production branch;
- promoting or deploying to Production;
- creating paid cloud resources or accepting non-zero recurring costs;
- deleting real content or performing destructive data transformations.

## 8. Handoff format

Every meaningful handoff reports:

- **Changed:** exact files, functions, migrations or workflows.
- **Verified:** exact CI run, test count, build result or database query.
- **Not changed:** Production, real content, deployment or other protected resources.
- **Remaining:** unresolved defects and dependencies.
- **Next gate:** the next safe action and any approval required.
