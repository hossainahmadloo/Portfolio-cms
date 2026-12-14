# Portfolio CMS

A custom-built Persian-first portfolio CMS. It does not use Payload CMS or any prebuilt CMS product.

## Stack
- Next.js App Router + TypeScript
- Supabase Postgres, Auth and Storage
- Vercel deployment

## Setup
1. Copy `.env.example` to `.env.local` and fill the Supabase URL and publishable key.
2. Apply `supabase/migrations/202612150001_initial_portfolio_cms.sql` to the `portfolio` Supabase project.
3. Create the single admin user in Supabase Auth, then set `app_metadata.role = admin` for that user using the Supabase dashboard/admin API.
4. `npm install && npm run dev`.

Set the same environment variables in Vercel. For scheduled publishing, also set `SUPABASE_SECRET_KEY` and `CRON_SECRET` and enable the Vercel Cron defined in `vercel.json`.

## Scope in this first implementation
Admin login, dashboard, content CRUD, draft/review/publish/scheduled/archive statuses, structured sections and blocks, public published-content rendering, revisions, reusable media metadata and public Supabase Storage bucket. Template versioning and the full drag-and-drop rich editor are represented in the data model and are the next implementation slice; this is not yet a complete production CMS.

## Security
Never expose `SUPABASE_SECRET_KEY` or `CRON_SECRET` to browser code. Admin authorization uses Supabase `app_metadata.role`, not user-editable `user_metadata`. All exposed tables have RLS policies.