-- ASTRION STUDIOS database setup
-- Run the whole script in Supabase Dashboard > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.episodes (
  id uuid primary key default gen_random_uuid(),
  episode_number integer not null unique check (episode_number > 0),
  title text not null,
  saga text not null default '',
  arc text not null default '',
  description text not null default '',
  cover_url text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.episode_pages (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid not null references public.episodes(id) on delete cascade,
  page_number integer not null check (page_number > 0),
  image_url text not null,
  created_at timestamptz not null default now(),
  unique(episode_id, page_number)
);

create or replace function public.is_astrion_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists(select 1 from public.admin_users where user_id = auth.uid());
$$;

alter table public.admin_users enable row level security;
alter table public.episodes enable row level security;
alter table public.episode_pages enable row level security;

drop policy if exists "Admins can read admin list" on public.admin_users;
create policy "Admins can read admin list" on public.admin_users
for select to authenticated using (public.is_astrion_admin());

drop policy if exists "Public can read published episodes" on public.episodes;
create policy "Public can read published episodes" on public.episodes
for select to anon, authenticated using (is_published = true or public.is_astrion_admin());

drop policy if exists "Admins manage episodes" on public.episodes;
create policy "Admins manage episodes" on public.episodes
for all to authenticated using (public.is_astrion_admin()) with check (public.is_astrion_admin());

drop policy if exists "Public can read pages of published episodes" on public.episode_pages;
create policy "Public can read pages of published episodes" on public.episode_pages
for select to anon, authenticated using (
  exists(select 1 from public.episodes e where e.id = episode_id and e.is_published = true)
  or public.is_astrion_admin()
);

drop policy if exists "Admins manage episode pages" on public.episode_pages;
create policy "Admins manage episode pages" on public.episode_pages
for all to authenticated using (public.is_astrion_admin()) with check (public.is_astrion_admin());

-- Create a PUBLIC storage bucket named astrion-media in Storage.
-- The following policies allow everyone to view comic images, but only approved admins to upload/delete.
insert into storage.buckets (id, name, public)
values ('astrion-media', 'astrion-media', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can view ASTRION media" on storage.objects;
create policy "Public can view ASTRION media" on storage.objects
for select to anon, authenticated using (bucket_id = 'astrion-media');

drop policy if exists "ASTRION admins upload media" on storage.objects;
create policy "ASTRION admins upload media" on storage.objects
for insert to authenticated with check (bucket_id = 'astrion-media' and public.is_astrion_admin());

drop policy if exists "ASTRION admins update media" on storage.objects;
create policy "ASTRION admins update media" on storage.objects
for update to authenticated using (bucket_id = 'astrion-media' and public.is_astrion_admin())
with check (bucket_id = 'astrion-media' and public.is_astrion_admin());

drop policy if exists "ASTRION admins delete media" on storage.objects;
create policy "ASTRION admins delete media" on storage.objects
for delete to authenticated using (bucket_id = 'astrion-media' and public.is_astrion_admin());

-- IMPORTANT: after creating your Supabase Auth user, add that user's UUID:
-- insert into public.admin_users (user_id) values ('PASTE-YOUR-AUTH-USER-UUID-HERE');
