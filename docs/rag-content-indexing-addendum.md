# RAG Addendum — Separate Case Study and Article Workflows

**Status:** Requirement documented; live indexing not verified
**Related docs:** PRD workflow addendum, Content Modeling workflow addendum

## Required retrieval distinction

The retrieval/indexing layer must preserve the content type. Case Study and Article are separate semantic content classes and must not be flattened into indistinguishable generic documents.

Every indexed chunk should retain, where available:
- `content_id`
- `content_type` (`CASE_STUDY` or `ARTICLE`)
- `title` and `slug`
- `publication_status`
- `section_id` and `section_key`
- `block_id` and `block_type` for block-based content
- `sort_order`
- `updated_at`

## Chunking requirements

- **Case Study:** preserve section boundaries and their order. Keep template/section context with each chunk so a retrieval result can identify whether it came from Product Design, AI Product Design or Product Strategy.
- **Article:** preserve article identity and block order. Do not merge unrelated articles into one chunk.
- Keep the Persian source text as the source of truth; do not create or imply an English content variant.
- Index only content eligible under the publication/access policy. Draft and private content must not be exposed through public retrieval.
- For the public retrieval index, only a successful change to the published snapshot is an indexing source event. Draft edits, including edits to an already-published item's working copy, must not change public retrieval until that working copy is explicitly published. Unpublish, archive and soft-delete must remove or invalidate the corresponding public entry.

## Compatibility

The dashboard split is not a destructive data migration. Existing Project, AI Product, Resource and Profile records retain their original content types and should retain their own retrieval metadata if/when those types are indexed.

## Implementation status

This repository change documents the required RAG behavior only. No active embedding pipeline, vector table, ingestion worker or re-index job was verified as part of this change. Do not report RAG as implemented until the ingestion, metadata filtering, deletion handling and retrieval tests exist.


## Creation-flow impact

This UX change does not introduce a new content entity or a new chunking model. Once a Draft is created, the RAG ingestion policy must continue to exclude it from public retrieval. After Case Study template selection, each instantiated section must carry the selected template/version context when indexed. Article creation uses the active Article template and its ordered body section. Updates to title, description, slug, template assignment, sections, blocks, taxonomy and media become public-index triggers only when they are committed into a new published snapshot. Draft creation and working-copy edits do not refresh the public index. Manual and scheduled publication use the same snapshot event; unpublish, archive and soft deletion invalidate/remove the corresponding public entry. A future private/admin index must use a separate authorization boundary and must not be mixed with the public namespace.

The chip-based taxonomy UI changes only how selected taxonomy IDs are entered; it must not alter taxonomy IDs, relationships or the retrieval metadata contract.

**Status remains documentation-only:** this addendum does not indicate that a live RAG ingestion or re-index pipeline exists.



## Rich text and media indexing impact — approved requirements

The editor enhancement does not change the rule that content blocks retain their identity and order. If/when a live RAG pipeline is implemented, extraction must preserve:
- Text content and semantic boundaries between headings, subheadings, paragraphs and blockquotes.
- Inline emphasis and links where useful as metadata/context; formatting marks must not cause duplicated text in chunks.
- The parent content, section and block identity/order for every extracted text segment.
- Image slideshow item order and the association between each image asset and its own caption/description/alt text.
- Video block identity and its own caption/description, separately from image slideshow content.

Media captions and descriptions are contextual content and may be indexed as text with a clear media-item relationship. Binary image/video data should not be treated as plain text. Any future visual/media understanding pipeline is a separate capability and must not be implied by this metadata requirement.

A change to rich-text nodes, quote structure, slideshow items, media metadata, media references or ordering must trigger the appropriate re-index/update operation once indexing exists. Draft/private access rules continue to apply.

**Implementation status remains documentation-only:** no live RAG ingestion, embedding, vector storage or re-index pipeline is asserted by this addendum.


## Shared renderer implementation note — 2026-12-15

The application now has one shared presentation component for the current public and preview content trees. This does not change RAG extraction, chunking, embeddings, vector storage or indexing triggers. If/when a live RAG pipeline is implemented, its extraction contract must continue to follow the semantic and identity requirements above rather than scraping rendered HTML.

**Status remains documentation-only:** no live RAG pipeline exists or was changed as part of the renderer refactor.

## Media access policy correction — 2026-12-15

The public media metadata policy now exposes only non-deleted media assets referenced by non-deleted published content. Draft/private content remains excluded. This aligns the future RAG media metadata eligibility rule with the same publication boundary: media captions/metadata must not enter public retrieval unless their parent content is eligible for public access.

No RAG pipeline, embedding, vector storage or re-index worker was implemented or changed. This remains a documented access constraint only.

## Rich-text editor update — 2026-12-15

The CMS now has an initial inline rich-text authoring surface. The current interim payload is section-level sanitized HTML plus plain-text fallback in `content_sections.content_data`; existing ordered legacy blocks remain separate and unchanged.

If/when a live RAG pipeline is implemented, ingestion must preserve the section boundary, section title/order/visibility, sanitized text content, semantic headings/quotes/lists, and references to existing media. HTML markup must not be treated as opaque text. The planned migration to a versioned structured rich-text document in `content_blocks` must update the RAG parsing contract and re-index affected content. No live RAG pipeline or ingestion was changed by this editor update.

## Legacy text compatibility update — 2026-12-15

The editor can compose old `content_data.text` and text-oriented legacy block payloads into a single ordered writing canvas. If RAG ingestion is implemented, it must index the saved rich HTML as semantic text and avoid double-indexing the retained legacy text blocks when the section has a rich HTML payload. Legacy media records remain separate references. No live RAG ingestion or re-indexing was run.

## Section media indexing contract — 2026-12-15

The new `content_section_media` relation creates section-bound media references. Future RAG ingestion must preserve section identity/order/visibility, media role, media order, caption, description, alt text and source URL. Gallery images are independent ordered image references; video embeds are a separate media role and must not be chunked as gallery images. Section-level `gallery_layout` is presentation metadata and should not be treated as user-authored semantic text. No live RAG ingestion pipeline or index update was performed.

### Contextual media metadata update
Per-section media references now allow edits to alt text, caption, description and order without changing the shared media asset. Future retrieval ingestion should use the contextual reference metadata associated with the section, not assume the shared asset caption is the only descriptive text.


## Sample Article indexing boundary — 2026-12-16

Four sample Article records have been seeded as DRAFT for CMS authoring and private preview. If a live RAG pipeline is implemented later, these drafts must not enter any public retrieval/index namespace. Any private/admin indexing must remain separately authorized and explicitly scoped; no such pipeline was created or run for these samples. If the owner approves and publishes a sample after editing, re-index only that approved published revision and preserve its content/section identity and revision boundary.


## Published Snapshot as the public retrieval source — 2026-12-17

The CMS publication architecture now defines `content_publications.snapshot` as the immutable source for public rendering. If/when a public RAG pipeline is implemented, it must consume the same published snapshot rather than reading mutable `contents`, `content_sections` or `content_blocks` working rows.

- A new public index version is created only after a successful manual or scheduled publication transaction.
- Draft saves and edits to the working copy of an already-published item do not update the public retrieval index.
- Unpublish, archive and soft-delete invalidate or remove the published revision from the public index.
- Each indexed chunk retains the publication/revision identity as well as content, section and block identity/order.
- Scheduled publishing must not use a separate indexing path; it follows the same atomic publication event as manual Publish.
- A future private/admin retrieval index must be separate, access-controlled and explicitly scoped.

This is a documentation contract only. No live RAG ingestion, embedding, vector storage, indexing job or re-index operation was performed.
