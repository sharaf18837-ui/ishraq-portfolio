-- =====================================================================
-- ONE script for everything. Paste into Supabase > SQL Editor > Run.
-- SAFE TO RUN AGAIN and SAFE ON YOUR EXISTING DATABASE:
--   it only creates missing things and ADDS columns. It never deletes or
--   changes your certificates, achievements, users or uploaded files.
-- =====================================================================

-- ---------- Site settings (one row holds all site text) ----------
create table if not exists site_settings(
  id int primary key default 1 check(id=1),
  published boolean not null default false,
  name text default 'Ishraq Sharaf Nafi',
  tagline text default '',
  intro text default '',
  about text default '',
  education text default '',
  facebook_url text default 'https://www.facebook.com/share/19sRKQJSmk/',
  email text default '',
  phone text default '',
  location text default '',
  profile_image_url text default 'assets/profile.png',
  sections jsonb default '{"about":true,"education":true,"achievements":true,"certificates":true,"contact":true,"stats":true}',
  stats jsonb default '[{"value": 4, "suffix": "", "label": "Event Wins"}, {"value": 8, "suffix": "", "label": "Special Recognitions"}, {"value": 70, "suffix": "+", "label": "Certificates"}]'
);
-- New columns (added only if missing)
alter table site_settings add column if not exists stats jsonb default '[{"value": 4, "suffix": "", "label": "Event Wins"}, {"value": 8, "suffix": "", "label": "Special Recognitions"}, {"value": 70, "suffix": "+", "label": "Certificates"}]';
alter table site_settings add column if not exists skills text default '';
alter table site_settings add column if not exists interests text default '';
alter table site_settings add column if not exists goals text default '';
alter table site_settings add column if not exists aspirations text default '';
alter table site_settings add column if not exists linkedin_url text default 'https://www.linkedin.com/in/ishraq-sharaf-nafi-undefined-bba940376';
alter table site_settings add column if not exists social_links jsonb default '[]';
insert into site_settings(id) values(1) on conflict do nothing;
update site_settings set stats='[{"value": 4, "suffix": "", "label": "Event Wins"}, {"value": 8, "suffix": "", "label": "Special Recognitions"}, {"value": 70, "suffix": "+", "label": "Certificates"}]' where id=1 and stats is null;
update site_settings set linkedin_url='https://www.linkedin.com/in/ishraq-sharaf-nafi-undefined-bba940376' where id=1 and linkedin_url is null;
update site_settings set social_links='[]' where id=1 and social_links is null;

-- ---------- Certificates ----------
create table if not exists certificates(
  id uuid primary key default gen_random_uuid(),
  title text not null, organization text, issue_date date,
  category text not null default 'National',
  description text, file_path text not null, file_type text,
  created_at timestamptz default now()
);
alter table certificates add column if not exists featured boolean not null default false;
alter table certificates drop constraint if exists certificates_category_check;
alter table certificates add constraint certificates_category_check
  check (category in ('National','International','Academic','Leadership','Other'));

-- ---------- Achievements ----------
create table if not exists achievements(
  id uuid primary key default gen_random_uuid(),
  title text not null, description text, created_at timestamptz default now()
);
alter table achievements add column if not exists featured boolean not null default false;

-- ---------- Experience / workplace (NEW) ----------
create table if not exists experiences(
  id uuid primary key default gen_random_uuid(),
  category text not null default 'Leadership'
    check (category in ('Leadership','Campus Ambassador','Volunteering','Organizational Involvement','Projects','Professional Experience','Activities & Recognitions')),
  title text not null, organization text, role text, description text,
  period text, image_path text,
  featured boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz default now()
);

-- ---------- Admins ----------
create table if not exists admins(user_id uuid primary key references auth.users on delete cascade);
create or replace function public.is_admin() returns boolean language sql security definer stable set search_path=public as
  $$select exists(select 1 from public.admins where user_id=auth.uid())$$;

-- ---------- Security rules (Row Level Security) ----------
alter table site_settings enable row level security;
alter table certificates  enable row level security;
alter table achievements  enable row level security;
alter table experiences   enable row level security;
alter table admins        enable row level security;

-- Visitors can read content ONLY while the site is published. Admins always can.
drop policy if exists "read settings" on site_settings;
create policy "read settings" on site_settings for select using(published or is_admin());
drop policy if exists "admin settings" on site_settings;
create policy "admin settings" on site_settings for update using(is_admin()) with check(is_admin());

drop policy if exists "read certs" on certificates;
create policy "read certs" on certificates for select using((select published from site_settings where id=1) or is_admin());
drop policy if exists "admin certs" on certificates;
create policy "admin certs" on certificates for all using(is_admin()) with check(is_admin());

drop policy if exists "read ach" on achievements;
create policy "read ach" on achievements for select using((select published from site_settings where id=1) or is_admin());
drop policy if exists "admin ach" on achievements;
create policy "admin ach" on achievements for all using(is_admin()) with check(is_admin());

drop policy if exists "read exp" on experiences;
create policy "read exp" on experiences for select using((select published from site_settings where id=1) or is_admin());
drop policy if exists "admin exp" on experiences;
create policy "admin exp" on experiences for all using(is_admin()) with check(is_admin());

drop policy if exists "self admin" on admins;
create policy "self admin" on admins for select using(user_id=auth.uid());

-- ---------- File storage ----------
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('certificates','certificates',true,10485760,array['image/jpeg','image/png','image/webp','application/pdf']),
 ('site','site',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=excluded.public, file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "admin storage" on storage.objects;
create policy "admin storage" on storage.objects for all
  using(bucket_id in('certificates','site') and public.is_admin())
  with check(bucket_id in('certificates','site') and public.is_admin());

-- =====================================================================
-- LAST STEP (only the first time): make yourself the admin.
-- Replace YOUR_EMAIL with the email of your user in Authentication > Users:
--   insert into admins(user_id) select id from auth.users where email='YOUR_EMAIL' on conflict do nothing;
-- =====================================================================


-- ---------- Privacy-friendly visitor analytics ----------
-- Additive only: this does not modify existing portfolio data or storage.
create table if not exists public.visitor_events(
  id bigint generated always as identity primary key,
  visitor_id text not null check (length(visitor_id) between 8 and 100),
  page text not null check (length(page) between 1 and 80),
  device text not null check (length(device) between 1 and 30),
  browser text not null check (length(browser) between 1 and 30),
  referrer text,
  created_at timestamptz not null default now()
);
alter table public.visitor_events enable row level security;
drop policy if exists "public can record visits" on public.visitor_events;
create policy "public can record visits" on public.visitor_events
  for insert to anon, authenticated with check (true);
drop policy if exists "admins can read visits" on public.visitor_events;
create policy "admins can read visits" on public.visitor_events
  for select to authenticated using ((select public.is_admin()));
grant insert on table public.visitor_events to anon, authenticated;
grant select on table public.visitor_events to authenticated;
grant usage, select on sequence public.visitor_events_id_seq to anon, authenticated;
create index if not exists visitor_events_created_at_idx on public.visitor_events(created_at desc);
create index if not exists visitor_events_visitor_id_idx on public.visitor_events(visitor_id);
