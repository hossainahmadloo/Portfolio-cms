# PRD Addendum — Separate Case Study and Article Workflows

**Applies to:** `prd-v1.2-fa-single-language.md`
**Decision:** Approved
**Change type:** Dashboard information architecture and authoring workflow separation

## 1. Dashboard

The CMS dashboard has two primary authoring paths only:

- **Case Study**
- **Article**

Each path has its own list, create and edit route. Project, AI Product and Resource are not primary dashboard/create destinations in this iteration. Existing records of those content types must remain intact; this is a navigation and workflow decision, not a destructive data migration.

## 2. Shared visual system

Case Study and Article must look like parts of one CMS product. Reuse:
- RTL shell, sidebar and navigation.
- Page header and breadcrumb patterns.
- Panels, fields, buttons, status indicators and settings sidebar.
- Preview, media, taxonomy and revision patterns where relevant.
- Responsive layout and shared typography, spacing, border and color tokens.

Do not force both content types into one generic authoring form. Their data structures and authoring tasks remain distinct.

## 3. Case Study workflow

Route family:
- `/admin/case-studies`
- `/admin/case-studies/new`
- `/admin/case-studies/:id`

Create flow selects one of the existing case-study templates:
- Template A — Product Design
- Template B — AI Product Design
- Template C — Product Strategy

The editor must support template-based initial sections, editable section titles/content, optional section addition/removal, required-section protection, ordering, preview, media, draft, publish and archive. The case-study domain model includes role, team, duration, industry and evidence summary as defined by the Content Modeling document.

## 4. Article workflow

Route family:
- `/admin/articles`
- `/admin/articles/new`
- `/admin/articles/:id`

Article is a writing workflow, not a case-study template. Its content is composed of ordered blocks and article-specific metadata. The target authoring experience remains the PRD's Medium-like editor: headings, bold/italic, lists, quotes, inline links, image upload/captions, code blocks and embedded media. Author name, calculated reading time and featured state remain article metadata.

## 5. Implementation status distinction

The current branch implements the two dashboard paths, separate list/create/edit URLs, fixed content type in each create flow, and shared RTL visual patterns. It does **not** yet complete the full Medium-like rich-text editor or all type-specific metadata fields. These remain acceptance criteria, not completed functionality.

## 6. Acceptance criteria

- Dashboard presents Case Study and Article as the only primary authoring paths.
- Each path has a dedicated list, create and edit URL.
- Creating one type cannot accidentally create the other type.
- Saving from a dedicated editor returns to that same workflow.
- Both workflows use consistent visual components and responsive behavior.
- Existing Project, AI Product, Resource and other content records remain unchanged.
- The full PRD editor requirements remain tracked as open work until implemented and tested.
