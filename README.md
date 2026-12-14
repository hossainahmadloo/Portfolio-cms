# Portfolio CMS

A custom-built, Persian-first CMS for the portfolio project. It is developed from scratch; Payload CMS and other prebuilt CMS products are not used.

## Stack
- Next.js App Router + TypeScript
- Supabase Postgres, Auth, Storage and pg_cron
- Vercel deployment

## Setup
1. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
2. Apply `supabase/migrations/202612150001_initial_portfolio_cms.sql` to the dedicated Supabase project.
3. Create the single administrator in Supabase Auth. In that user's **app_metadata**, set `role` to `admin`. Do not use `user_metadata` for authorization.
4. Run `npm install && npm run dev`.

## Vercel
The independent Vercel project `portfolio-cms` is connected to this repository. The current working branch is `feat/custom-cms-mvp`; it is intended for preview validation before merging to `main`. Set the same two public Supabase variables in Vercel. Never put a Supabase secret/service key in a `NEXT_PUBLIC_*` variable.

## Implemented foundation
- Admin login/logout and server-side role checks
- Dashboard with content search and status/type filters
- Content create/edit/soft delete
- Draft, Review, Scheduled, Published and Archived states
- Versioned templates and seeded section definitions for Product Design, AI Product Design, Product Strategy and Article
- Structured sections and typed blocks
- Private preview for draft content
- SEO title and description fields
- Taxonomies, content relations and reusable media references
- Supabase Storage upload, media search and guarded deletion
- Revision snapshots, latest-version comparison and restore
- Public rendering of published content only
- Supabase pg_cron job that publishes due content every minute

## Current limitations
This is a working foundation, not yet the complete final CMS: the editor does not yet have full rich-text toolbar behavior, drag-and-drop ordering, autosave, complete project-specific link/gallery authoring, or a dedicated template-version authoring workflow. These should be implemented against the maintained Content Model and PRD before production use.

## Security
RLS is enabled on CMS tables. Public roles can read published content only. Admin writes require the verified Supabase JWT `app_metadata.role = admin`. The media bucket is private. Admins can upload/read/update/delete; anonymous visitors can read only files linked to published content, using short-lived signed URLs.
