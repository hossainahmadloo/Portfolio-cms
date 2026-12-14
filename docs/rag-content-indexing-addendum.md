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
- A content edit, publish/unpublish, soft delete, section change or block change must trigger a corresponding re-index or removal operation.

## Compatibility

The dashboard split is not a destructive data migration. Existing Project, AI Product, Resource and Profile records retain their original content types and should retain their own retrieval metadata if/when those types are indexed.

## Implementation status

This repository change documents the required RAG behavior only. No active embedding pipeline, vector table, ingestion worker or re-index job was verified as part of this change. Do not report RAG as implemented until the ingestion, metadata filtering, deletion handling and retrieval tests exist.
