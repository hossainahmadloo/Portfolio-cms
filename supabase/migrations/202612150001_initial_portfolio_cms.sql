create extension if not exists pgcrypto;
create extension if not exists pg_cron;

create or replace function public.is_portfolio_admin() returns boolean
language sql stable set search_path = '' as $$
 select coalesce((auth.jwt()->'app_metadata'->>'role')='admin',false);
$$;
create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at=now(); return new; end; $$;

create table public.templates(id uuid primary key default gen_random_uuid(),template_type text not null unique check(template_type in('PRODUCT_DESIGN','AI_PRODUCT_DESIGN','PRODUCT_STRATEGY','ARTICLE')),name text not null,description text,is_active boolean not null default true,created_at timestamptz not null default now());
create table public.template_versions(id uuid primary key default gen_random_uuid(),template_id uuid not null references public.templates(id) on delete restrict,version_number text not null,schema_definition jsonb not null default '{}'::jsonb,is_active boolean not null default false,created_at timestamptz not null default now(),unique(template_id,version_number));
create table public.template_section_definitions(id uuid primary key default gen_random_uuid(),template_version_id uuid not null references public.template_versions(id) on delete restrict,section_key text not null,section_type text not null,default_title text not null,default_order integer not null default 0,is_required boolean not null default false,default_visible boolean not null default true,default_config jsonb not null default '{}'::jsonb,unique(template_version_id,section_key));

create table public.contents(
 id uuid primary key default gen_random_uuid(),
 content_type text not null check(content_type in('PROFILE','CASE_STUDY','PROJECT','AI_PRODUCT','ARTICLE','RESOURCE')),
 internal_name text not null,title text not null,slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 subtitle text,description text,excerpt text,seo_title text,seo_description text,
 publication_status text not null default 'DRAFT' check(publication_status in('DRAFT','REVIEW','SCHEDULED','PUBLISHED','ARCHIVED')),
 published_at timestamptz,scheduled_at timestamptz,template_version_id uuid references public.template_versions(id) on delete restrict,
 created_by uuid references auth.users(id) on delete set null,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),deleted_at timestamptz,
 check(publication_status <> 'SCHEDULED' or scheduled_at is not null)
);
create index contents_status_idx on public.contents(publication_status,published_at desc) where deleted_at is null;
create trigger contents_updated before update on public.contents for each row execute function public.set_updated_at();

create table public.content_sections(
 id uuid primary key default gen_random_uuid(),content_id uuid not null references public.contents(id) on delete cascade,
 section_key text not null,section_type text not null check(section_type in('TEXT','RICH_TEXT','IMAGE','GALLERY','QUOTE','METRICS','CHART','VIDEO','FILE','CUSTOM_BLOCK')),
 title text,content_data jsonb not null default '{}'::jsonb,sort_order integer not null default 0,is_visible boolean not null default true,is_required boolean not null default false,
 source_definition_id uuid references public.template_section_definitions(id) on delete set null,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),unique(content_id,section_key)
);
create index sections_order_idx on public.content_sections(content_id,sort_order);
create trigger sections_updated before update on public.content_sections for each row execute function public.set_updated_at();
create table public.content_blocks(id uuid primary key default gen_random_uuid(),section_id uuid not null references public.content_sections(id) on delete cascade,block_type text not null check(block_type in('PARAGRAPH','HEADING','IMAGE','IMAGE_CAPTION','QUOTE','BULLET_LIST','NUMBERED_LIST','CODE_BLOCK','LINK','VIDEO_EMBED','DIVIDER','CALLOUT')),block_data jsonb not null default '{}'::jsonb,sort_order integer not null default 0,created_at timestamptz not null default now());
create index blocks_order_idx on public.content_blocks(section_id,sort_order);

create table public.content_revisions(id uuid primary key default gen_random_uuid(),content_id uuid not null references public.contents(id) on delete cascade,revision_number integer not null,revision_type text not null check(revision_type in('MANUAL_SAVE','AUTOSAVE','PUBLISH','RESTORE','ARCHIVE')),snapshot jsonb not null,change_summary text,created_by uuid references auth.users(id) on delete set null,created_at timestamptz not null default now(),based_on_revision_id uuid references public.content_revisions(id) on delete set null,unique(content_id,revision_number));
create table public.taxonomies(id uuid primary key default gen_random_uuid(),taxonomy_type text not null check(taxonomy_type in('CATEGORY','TAG')),name text not null,slug text not null unique,description text,created_at timestamptz not null default now());
create table public.content_taxonomies(content_id uuid not null references public.contents(id) on delete cascade,taxonomy_id uuid not null references public.taxonomies(id) on delete cascade,primary key(content_id,taxonomy_id));
create table public.content_relations(id uuid primary key default gen_random_uuid(),source_content_id uuid not null references public.contents(id) on delete cascade,target_content_id uuid not null references public.contents(id) on delete cascade,relation_type text not null,sort_order integer not null default 0,created_at timestamptz not null default now(),check(source_content_id<>target_content_id),unique(source_content_id,target_content_id,relation_type));
create table public.media_assets(id uuid primary key default gen_random_uuid(),bucket_id text not null default 'portfolio-media',storage_path text not null unique,file_name text not null,mime_type text not null,file_size bigint not null default 0,alt_text text,caption text,width integer,height integer,metadata jsonb not null default '{}'::jsonb,uploaded_by uuid references auth.users(id) on delete set null,created_at timestamptz not null default now(),deleted_at timestamptz);
create table public.content_media(content_id uuid not null references public.contents(id) on delete cascade,media_id uuid not null references public.media_assets(id) on delete restrict,usage_type text not null default 'BODY',sort_order integer not null default 0,primary key(content_id,media_id,usage_type));
create table public.site_settings(id uuid primary key default gen_random_uuid(),setting_key text not null unique,setting_value jsonb not null default '{}'::jsonb,updated_at timestamptz not null default now());
create trigger settings_updated before update on public.site_settings for each row execute function public.set_updated_at();

alter table public.templates enable row level security;
alter table public.template_versions enable row level security;
alter table public.template_section_definitions enable row level security;
alter table public.contents enable row level security;
alter table public.content_sections enable row level security;
alter table public.content_blocks enable row level security;
alter table public.content_revisions enable row level security;
alter table public.taxonomies enable row level security;
alter table public.content_taxonomies enable row level security;
alter table public.content_relations enable row level security;
alter table public.media_assets enable row level security;
alter table public.content_media enable row level security;
alter table public.site_settings enable row level security;

create policy "public published contents" on public.contents for select to anon,authenticated using(publication_status='PUBLISHED' and deleted_at is null);
create policy "admin all contents" on public.contents for all to authenticated using(public.is_portfolio_admin()) with check(public.is_portfolio_admin());
create policy "public visible published sections" on public.content_sections for select to anon,authenticated using(is_visible and exists(select 1 from public.contents c where c.id=content_id and c.publication_status='PUBLISHED' and c.deleted_at is null));
create policy "admin all sections" on public.content_sections for all to authenticated using(public.is_portfolio_admin()) with check(public.is_portfolio_admin());
create policy "public blocks of published content" on public.content_blocks for select to anon,authenticated using(exists(select 1 from public.content_sections s join public.contents c on c.id=s.content_id where s.id=section_id and s.is_visible and c.publication_status='PUBLISHED' and c.deleted_at is null));
create policy "admin all blocks" on public.content_blocks for all to authenticated using(public.is_portfolio_admin()) with check(public.is_portfolio_admin());

create policy "public active templates" on public.templates for select to anon,authenticated using(is_active);
create policy "admin all templates" on public.templates for all to authenticated using(public.is_portfolio_admin()) with check(public.is_portfolio_admin());
create policy "public active template versions" on public.template_versions for select to anon,authenticated using(is_active);
create policy "admin all template versions" on public.template_versions for all to authenticated using(public.is_portfolio_admin()) with check(public.is_portfolio_admin());
create policy "public template definitions" on public.template_section_definitions for select to anon,authenticated using(exists(select 1 from public.template_versions v where v.id=template_version_id and v.is_active));
create policy "admin all template definitions" on public.template_section_definitions for all to authenticated using(public.is_portfolio_admin()) with check(public.is_portfolio_admin());

create policy "admin revisions" on public.content_revisions for all to authenticated using(public.is_portfolio_admin()) with check(public.is_portfolio_admin());
create policy "public taxonomy list" on public.taxonomies for select to anon,authenticated using(true);
create policy "admin taxonomy management" on public.taxonomies for all to authenticated using(public.is_portfolio_admin()) with check(public.is_portfolio_admin());
create policy "public published content taxonomies" on public.content_taxonomies for select to anon,authenticated using(exists(select 1 from public.contents c where c.id=content_id and c.publication_status='PUBLISHED' and c.deleted_at is null));
create policy "admin content taxonomies" on public.content_taxonomies for all to authenticated using(public.is_portfolio_admin()) with check(public.is_portfolio_admin());
create policy "public published relations" on public.content_relations for select to anon,authenticated using(exists(select 1 from public.contents c where c.id=source_content_id and c.publication_status='PUBLISHED' and c.deleted_at is null) and exists(select 1 from public.contents c where c.id=target_content_id and c.publication_status='PUBLISHED' and c.deleted_at is null));
create policy "admin relations" on public.content_relations for all to authenticated using(public.is_portfolio_admin()) with check(public.is_portfolio_admin());
create policy "public media used by published content" on public.media_assets for select to anon,authenticated using(deleted_at is null and exists(select 1 from public.content_media cm join public.contents c on c.id=cm.content_id where cm.media_id=id and c.publication_status='PUBLISHED' and c.deleted_at is null));
create policy "admin media metadata" on public.media_assets for all to authenticated using(public.is_portfolio_admin()) with check(public.is_portfolio_admin());
create policy "public published media links" on public.content_media for select to anon,authenticated using(exists(select 1 from public.contents c where c.id=content_id and c.publication_status='PUBLISHED' and c.deleted_at is null));
create policy "admin media links" on public.content_media for all to authenticated using(public.is_portfolio_admin()) with check(public.is_portfolio_admin());
create policy "public site settings" on public.site_settings for select to anon,authenticated using(setting_key in('site_title','site_description','social_links'));
create policy "admin site settings" on public.site_settings for all to authenticated using(public.is_portfolio_admin()) with check(public.is_portfolio_admin());

grant usage on schema public to anon,authenticated;
grant select on public.contents,public.content_sections,public.content_blocks,public.templates,public.template_versions,public.template_section_definitions,public.taxonomies,public.content_taxonomies,public.content_relations,public.media_assets,public.content_media,public.site_settings to anon,authenticated;\ngrant select,insert,update,delete on public.content_revisions to authenticated;
grant insert,update,delete on public.contents,public.content_sections,public.content_blocks,public.templates,public.template_versions,public.template_section_definitions,public.content_revisions,public.taxonomies,public.content_taxonomies,public.content_relations,public.media_assets,public.content_media,public.site_settings to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('portfolio-media','portfolio-media',true,20971520,array['image/jpeg','image/png','image/webp','image/svg+xml','application/pdf']) on conflict(id) do update set public=true,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy "public reads portfolio assets" on storage.objects for select to anon,authenticated using(bucket_id='portfolio-media');
create policy "admin uploads portfolio assets" on storage.objects for insert to authenticated with check(bucket_id='portfolio-media' and public.is_portfolio_admin());
create policy "admin updates portfolio assets" on storage.objects for update to authenticated using(bucket_id='portfolio-media' and public.is_portfolio_admin()) with check(bucket_id='portfolio-media' and public.is_portfolio_admin());
create policy "admin deletes portfolio assets" on storage.objects for delete to authenticated using(bucket_id='portfolio-media' and public.is_portfolio_admin());

insert into public.templates(template_type,name,description) values
('PRODUCT_DESIGN','Product Design Case Study','قالب مطالعه موردی طراحی محصول'),
('AI_PRODUCT_DESIGN','AI Product Design Case Study','قالب مطالعه موردی طراحی محصول هوش مصنوعی'),
('PRODUCT_STRATEGY','Product Strategy Case Study','قالب مطالعه موردی استراتژی محصول'),
('ARTICLE','Article','قالب مقاله') on conflict(template_type) do nothing;

insert into public.template_versions(template_id,version_number,schema_definition,is_active)
select id,'1.0',jsonb_build_object('content_type',template_type,'version','1.0'),true
from public.templates where template_type in('PRODUCT_DESIGN','AI_PRODUCT_DESIGN','PRODUCT_STRATEGY','ARTICLE')
on conflict(template_id,version_number) do nothing;

insert into public.template_section_definitions(template_version_id,section_key,section_type,default_title,default_order,is_required,default_visible,default_config)
select v.id,x.section_key,x.section_type,x.title,x.position,x.required,true,'{}'::jsonb
from public.template_versions v
join public.templates t on t.id=v.template_id
join (values
('PRODUCT_DESIGN','overview','TEXT','Project Overview',1,true),
('PRODUCT_DESIGN','background','RICH_TEXT','Background',2,true),
('PRODUCT_DESIGN','problem','RICH_TEXT','Problem Definition',3,true),
('PRODUCT_DESIGN','research','RICH_TEXT','User Research',4,false),
('PRODUCT_DESIGN','insights','RICH_TEXT','User Insights',5,false),
('PRODUCT_DESIGN','hypotheses','RICH_TEXT','Hypotheses',6,false),
('PRODUCT_DESIGN','process','RICH_TEXT','Design Process',7,false),
('PRODUCT_DESIGN','decisions','RICH_TEXT','Design Decisions',8,false),
('PRODUCT_DESIGN','tradeoffs','RICH_TEXT','Constraints & Trade-offs',9,false),
('PRODUCT_DESIGN','validation','RICH_TEXT','Validation',10,false),
('PRODUCT_DESIGN','outcomes','RICH_TEXT','Outcomes',11,false),
('PRODUCT_DESIGN','learnings','RICH_TEXT','Learnings',12,false),
('AI_PRODUCT_DESIGN','overview','TEXT','Product Overview',1,true),
('AI_PRODUCT_DESIGN','problem','RICH_TEXT','Problem Definition',2,true),
('AI_PRODUCT_DESIGN','opportunity','RICH_TEXT','AI Opportunity',3,false),
('AI_PRODUCT_DESIGN','user_needs','RICH_TEXT','User Needs',4,false),
('AI_PRODUCT_DESIGN','capabilities','RICH_TEXT','AI Capabilities',5,false),
('AI_PRODUCT_DESIGN','knowledge','RICH_TEXT','Knowledge Boundaries',6,false),
('AI_PRODUCT_DESIGN','behavior','RICH_TEXT','AI Behavior Contract',7,false),
('AI_PRODUCT_DESIGN','interaction','RICH_TEXT','Human-AI Interaction',8,false),
('AI_PRODUCT_DESIGN','architecture','RICH_TEXT','Agent Architecture Overview',9,false),
('AI_PRODUCT_DESIGN','trust','RICH_TEXT','Trust & Transparency',10,false),
('AI_PRODUCT_DESIGN','evaluation','RICH_TEXT','Evaluation',11,false),
('AI_PRODUCT_DESIGN','decisions','RICH_TEXT','Design Decisions',12,false),
('AI_PRODUCT_DESIGN','outcomes','RICH_TEXT','Outcomes & Limitations',13,false),
('PRODUCT_STRATEGY','business','RICH_TEXT','Business Context',1,true),
('PRODUCT_STRATEGY','product','RICH_TEXT','Product Context',2,false),
('PRODUCT_STRATEGY','problem','RICH_TEXT','Strategic Problem',3,true),
('PRODUCT_STRATEGY','market','RICH_TEXT','Market & Competitive Analysis',4,false),
('PRODUCT_STRATEGY','opportunity','RICH_TEXT','Opportunity Mapping',5,false),
('PRODUCT_STRATEGY','hypotheses','RICH_TEXT','Product Hypotheses',6,false),
('PRODUCT_STRATEGY','alternatives','RICH_TEXT','Strategic Alternatives',7,false),
('PRODUCT_STRATEGY','framework','RICH_TEXT','Decision Framework',8,false),
('PRODUCT_STRATEGY','roadmap','RICH_TEXT','Roadmap',9,false),
('PRODUCT_STRATEGY','outcomes','RICH_TEXT','Expected Outcomes',10,false),
('PRODUCT_STRATEGY','risks','RICH_TEXT','Risks & Constraints',11,false),
('ARTICLE','body','RICH_TEXT','متن مقاله',1,true)
) as x(template_type,section_key,section_type,title,position,required)
on t.template_type=x.template_type
where v.version_number='1.0'
on conflict(template_version_id,section_key) do nothing;

insert into public.taxonomies(taxonomy_type,name,slug) values
('CATEGORY','AI Product Design','ai-product-design'),
('CATEGORY','Cognitive UX','cognitive-ux'),
('CATEGORY','Product Thinking','product-thinking'),
('CATEGORY','AI Trust','ai-trust'),
('CATEGORY','Design Systems','design-systems'),
('CATEGORY','User Research','user-research'),
('CATEGORY','Product Strategy','product-strategy')
on conflict(slug) do nothing;

-- Publish scheduled content every minute inside Supabase Postgres (independent of Vercel Hobby cron limits).
select cron.schedule(
  'portfolio-cms-publish-due',
  '* * * * *',
  $$update public.contents
    set publication_status = 'PUBLISHED',
        published_at = coalesce(scheduled_at, now())
    where publication_status = 'SCHEDULED'
      and scheduled_at <= now()
      and deleted_at is null;$$
);
