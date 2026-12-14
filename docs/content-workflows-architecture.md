# Content workflow architecture — Portfolio CMS

**Decision status:** Approved
**Branch:** `feat/separate-case-study-article-workflows`
**Source of truth:** `content-modeling-v1.2-fa.md` and `prd-v1.2-fa-single-language.md`

## Product decision

The CMS dashboard exposes exactly two primary authoring workflows:

1. **Case Study** — a project narrative built from a selected case-study template and editable sections.
2. **Article** — a standalone writing workflow based on ordered content blocks.

The workflows are separate in navigation, list, create, and edit URLs. They share one visual system and common interaction patterns. Shared visual language does not imply a shared content schema or a single generic authoring form.

## Routes

| Purpose | Case Study | Article |
|---|---|---|
| List | `/admin/case-studies` | `/admin/articles` |
| Create | `/admin/case-studies/new` | `/admin/articles/new` |
| Edit | `/admin/case-studies/:id` | `/admin/articles/:id` |

The dashboard at `/admin` is a two-path entry point. Project, AI Product, and Resource are not primary dashboard workflows in this iteration. Existing records of these types are not deleted or migrated.

## Case Study content model

- Canonical type: `contents.content_type = CASE_STUDY`.
- A case study can reference one of the three existing templates: Product Design, AI Product Design, or Product Strategy.
- Template version and section definitions remain the source for initial section generation.
- Sections remain editable and ordered; blocks remain nested under sections.
- Existing case-study-specific fields in the Content Modeling document remain part of the domain model: role, team, duration, industry, and evidence summary.
- Project remains a distinct content concept in the wider content model. This dashboard decision does not erase or repurpose existing Project records.

## Article content model

- Canonical type: `contents.content_type = ARTICLE`.
- Article is not a case-study template.
- Article-specific metadata remains in the Article extension model: author name, calculated reading time, and featured flag.
- Article body is represented by ordered sections and blocks.
- Supported block types are constrained by the database enum/check constraint; the authoring UI must not submit unsupported block types.
- Rich-text authoring (bold/italic, headings, lists, inline links, captions and embeds) remains a target from the PRD. The current JSON block editor is not yet equivalent to a polished Medium-like editor.

## Shared design system

The two workflows share:
- RTL page shell, sidebar and navigation conventions.
- Page headers, breadcrumbs, panels, fields, settings sidebars and buttons.
- Status language and publication controls.
- Media library, taxonomy, preview and revision interaction patterns.
- Responsive behavior and spacing/typography tokens.

They do not share:
- A generic content-type dropdown in the create flow.
- A single undifferentiated dashboard list.
- The content structure or template rules of the other workflow.

## Data safety and compatibility

- Do not delete legacy Project, AI Product, Resource, Profile, or other content records as part of this navigation change.
- Do not change existing content IDs, slugs, section IDs, revision snapshots, or media references.
- Keep `contents.content_type` as the authoritative discriminator.
- Any future change to section/block structure must update the Content Model, database migration, CMS editor, public renderer, backward-compatibility tests, PRD and RAG documentation.

## Current implementation boundary

Implemented in this branch:
- Separate dashboard entry cards.
- Separate navigation links and list pages.
- Separate create routes with fixed content type.
- Separate edit URLs reusing the existing editor shell.
- Shared visual styling for both paths.
- Legacy content types are no longer offered through the main dashboard/create entry.

Still required before calling the workflows complete:
- Dedicated Case Study editor fields for role, team, duration, industry and evidence summary.
- Article-specific metadata fields and reading-time calculation.
- A proper rich-text editor and user-friendly block insertion/reordering (the current JSON editor is not the PRD target).
- Dedicated renderers and automated tests for each workflow.
- Verification of empty, draft, scheduled and published states against the live Supabase project.
