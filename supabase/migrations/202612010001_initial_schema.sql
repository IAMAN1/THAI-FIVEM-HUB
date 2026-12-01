-- THAI FIVEM HUB — initial PostgreSQL schema
-- Apply with Supabase CLI after reviewing in a development project.
-- All public tables have RLS enabled. Privileged roles must be assigned server-side.

create extension if not exists pgcrypto;

create type public.app_role as enum ('user', 'server_owner', 'moderator', 'admin', 'super_admin');
create type public.server_review_status as enum ('pending', 'verified', 'rejected');
create type public.server_visibility as enum ('draft', 'published', 'suspended');
create type public.report_status as enum ('open', 'investigating', 'resolved', 'dismissed');
create type public.subscription_tier as enum ('free', 'premium', 'sponsored');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text,
  avatar_url text,
  role public.app_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (username is null or username ~ '^[a-zA-Z0-9_]{3,24}$')
);

create table public.server_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  sort_order integer not null default 0
);

create table public.servers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  name text not null,
  slug text not null unique,
  description text not null,
  short_description text,
  category_id uuid references public.server_categories(id) on delete set null,
  connect_address text,
  website_url text,
  discord_url text,
  banner_url text,
  logo_url text,
  max_players integer,
  visibility public.server_visibility not null default 'draft',
  verification_status public.server_review_status not null default 'pending',
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint server_name_length check (char_length(name) between 2 and 80),
  constraint server_max_players check (max_players is null or max_players between 1 and 4096)
);

create table public.server_tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique
);

create table public.server_tag_links (
  server_id uuid not null references public.servers(id) on delete cascade,
  tag_id uuid not null references public.server_tags(id) on delete cascade,
  primary key (server_id, tag_id)
);

create table public.server_images (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers(id) on delete cascade,
  storage_path text not null,
  alt_text text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.server_statistics (
  id bigint generated always as identity primary key,
  server_id uuid not null references public.servers(id) on delete cascade,
  current_players integer,
  max_players integer,
  is_online boolean,
  source text not null default 'cfx',
  checked_at timestamptz not null default now(),
  error_code text,
  constraint stats_players_nonnegative check (current_players is null or current_players >= 0)
);
create index server_statistics_latest_idx on public.server_statistics(server_id, checked_at desc);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  title text,
  body text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (server_id, user_id)
);

create table public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  server_id uuid not null references public.servers(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, server_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  server_id uuid references public.servers(id) on delete cascade,
  review_id uuid references public.reviews(id) on delete cascade,
  reason text not null,
  details text,
  status public.report_status not null default 'open',
  moderator_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  constraint report_target check (num_nonnulls(server_id, review_id) = 1)
);

create table public.server_verifications (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers(id) on delete cascade,
  submitted_by uuid not null references public.profiles(id) on delete cascade,
  status public.server_review_status not null default 'pending',
  evidence text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  review_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers(id) on delete cascade,
  tier public.subscription_tier not null default 'free',
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  is_active boolean not null default true
);

create table public.advertisements (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers(id) on delete cascade,
  title text not null,
  placement text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  constraint ad_dates check (ends_at > starts_at)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- Helper: privileged roles are read from the protected profiles table, never user-editable user_metadata.
create or replace function public.has_staff_role()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('moderator', 'admin', 'super_admin')
  );
$$;

alter table public.profiles enable row level security;
alter table public.server_categories enable row level security;
alter table public.servers enable row level security;
alter table public.server_tags enable row level security;
alter table public.server_tag_links enable row level security;
alter table public.server_images enable row level security;
alter table public.server_statistics enable row level security;
alter table public.reviews enable row level security;
alter table public.favorites enable row level security;
alter table public.reports enable row level security;
alter table public.server_verifications enable row level security;
alter table public.subscriptions enable row level security;
alter table public.advertisements enable row level security;
alter table public.notifications enable row level security;

-- Profiles: public read of basic profile fields; only the owner can edit their own row.
create policy "profiles are readable" on public.profiles for select using (true);
create policy "users update own profile" on public.profiles for update
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id and role = (select p.role from public.profiles p where p.id = (select auth.uid())));

-- Public directory can read published servers. Owners can read their own drafts; staff can read all.
create policy "published servers are public" on public.servers for select
  using (visibility = 'published' or owner_id = (select auth.uid()) or (select public.has_staff_role()));
create policy "owners create servers" on public.servers for insert
  with check (owner_id = (select auth.uid()));
create policy "owners update own servers" on public.servers for update
  using (owner_id = (select auth.uid()) or (select public.has_staff_role()))
  with check (owner_id = (select auth.uid()) or (select public.has_staff_role()));
create policy "owners delete own servers" on public.servers for delete
  using (owner_id = (select auth.uid()) or (select public.has_staff_role()));

create policy "categories public read" on public.server_categories for select using (true);
create policy "tags public read" on public.server_tags for select using (true);
create policy "tag links public read" on public.server_tag_links for select using (
  exists (select 1 from public.servers s where s.id = server_id and s.visibility = 'published')
  or exists (select 1 from public.servers s where s.id = server_id and s.owner_id = (select auth.uid()))
  or (select public.has_staff_role())
);
create policy "owners manage tag links" on public.server_tag_links for all
  using (exists (select 1 from public.servers s where s.id = server_id and s.owner_id = (select auth.uid())) or (select public.has_staff_role()))
  with check (exists (select 1 from public.servers s where s.id = server_id and s.owner_id = (select auth.uid())) or (select public.has_staff_role()));

create policy "published server images public" on public.server_images for select using (
  exists (select 1 from public.servers s where s.id = server_id and s.visibility = 'published')
  or exists (select 1 from public.servers s where s.id = server_id and s.owner_id = (select auth.uid()))
  or (select public.has_staff_role())
);
create policy "owners manage server images" on public.server_images for all
  using (exists (select 1 from public.servers s where s.id = server_id and s.owner_id = (select auth.uid())) or (select public.has_staff_role()))
  with check (exists (select 1 from public.servers s where s.id = server_id and s.owner_id = (select auth.uid())) or (select public.has_staff_role()));

create policy "published server stats public" on public.server_statistics for select using (
  exists (select 1 from public.servers s where s.id = server_id and s.visibility = 'published')
  or exists (select 1 from public.servers s where s.id = server_id and s.owner_id = (select auth.uid()))
  or (select public.has_staff_role())
);
-- Writes to statistics are intentionally reserved for trusted server-side service role jobs.

create policy "published server reviews public" on public.reviews for select using (
  exists (select 1 from public.servers s where s.id = server_id and s.visibility = 'published')
  or user_id = (select auth.uid()) or (select public.has_staff_role())
);
create policy "authenticated users create own review" on public.reviews for insert
  with check (user_id = (select auth.uid()) and exists (select 1 from public.servers s where s.id = server_id and s.visibility = 'published'));
create policy "users update own review" on public.reviews for update
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "users delete own review" on public.reviews for delete using (user_id = (select auth.uid()));

create policy "users read own favorites" on public.favorites for select using (user_id = (select auth.uid()));
create policy "users manage own favorites" on public.favorites for all
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "reporters and staff read reports" on public.reports for select
  using (reporter_id = (select auth.uid()) or (select public.has_staff_role()));
create policy "authenticated users submit reports" on public.reports for insert
  with check (reporter_id = (select auth.uid()));
create policy "staff update reports" on public.reports for update
  using ((select public.has_staff_role())) with check ((select public.has_staff_role()));

create policy "submitters and staff read verification" on public.server_verifications for select
  using (submitted_by = (select auth.uid()) or (select public.has_staff_role()));
create policy "owners submit verification" on public.server_verifications for insert
  with check (submitted_by = (select auth.uid()) and exists (select 1 from public.servers s where s.id = server_id and s.owner_id = (select auth.uid())));
create policy "staff review verification" on public.server_verifications for update
  using ((select public.has_staff_role())) with check ((select public.has_staff_role()));

create policy "owners and staff read subscriptions" on public.subscriptions for select
  using (exists (select 1 from public.servers s where s.id = server_id and s.owner_id = (select auth.uid())) or (select public.has_staff_role()));
create policy "active ads public read" on public.advertisements for select using (is_active and now() between starts_at and ends_at);
create policy "owners and staff read own ads" on public.advertisements for select
  using (exists (select 1 from public.servers s where s.id = server_id and s.owner_id = (select auth.uid())) or (select public.has_staff_role()));
create policy "owners create ads" on public.advertisements for insert
  with check (exists (select 1 from public.servers s where s.id = server_id and s.owner_id = (select auth.uid())));
create policy "owners update ads" on public.advertisements for update
  using (exists (select 1 from public.servers s where s.id = server_id and s.owner_id = (select auth.uid())) or (select public.has_staff_role()))
  with check (exists (select 1 from public.servers s where s.id = server_id and s.owner_id = (select auth.uid())) or (select public.has_staff_role()));

create policy "users read own notifications" on public.notifications for select using (user_id = (select auth.uid()));
create policy "users mark own notifications read" on public.notifications for update
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create index servers_directory_idx on public.servers(visibility, category_id, created_at desc);
create index servers_owner_idx on public.servers(owner_id);
create index reviews_server_idx on public.reviews(server_id, created_at desc);
create index notifications_user_idx on public.notifications(user_id, created_at desc);
