create table if not exists public.content_section_media (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.content_sections(id) on delete cascade,
  media_id uuid not null references public.media_assets(id) on delete restrict,
  media_role text not null check (media_role in ('SINGLE_IMAGE','GALLERY_IMAGE','VIDEO_EMBED','ATTACHMENT')),
  sort_order integer not null default 0,
  caption text,
  description text,
  alt_text text,
  source_url text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists content_section_media_section_order_idx on public.content_section_media(section_id, sort_order);
create index if not exists content_section_media_media_id_idx on public.content_section_media(media_id);
alter table public.content_section_media enable row level security;
drop policy if exists "admin all section media" on public.content_section_media;
create policy "admin all section media" on public.content_section_media
for all to authenticated using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());
drop policy if exists "public media of published visible sections" on public.content_section_media;
create policy "public media of published visible sections" on public.content_section_media
for select to anon, authenticated using (
  exists (
    select 1 from public.content_sections s
    join public.contents c on c.id = s.content_id
    where s.id = content_section_media.section_id
      and s.is_visible = true
      and c.publication_status = 'PUBLISHED'
      and c.deleted_at is null
  )
);
