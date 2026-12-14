-- =============================================================================
-- CultureLens Migration 004: Firebase Auth Community Profiles
-- Stores verified Firebase Auth users (Google OAuth & Phone SMS OTP) synced by
-- /api/auth/login after Firebase Admin ID-token verification.
-- =============================================================================

create table if not exists public.community_profiles (
  id uuid primary key default gen_random_uuid(),
  firebase_uid text not null unique,
  auth_method text not null check (auth_method in ('google', 'phone')),
  email text,
  phone text,
  display_name text not null,
  handle text not null,
  avatar_url text,
  last_login_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_community_profiles_uid
  on public.community_profiles (firebase_uid);

create index if not exists idx_community_profiles_handle
  on public.community_profiles (handle);

alter table public.community_profiles enable row level security;

drop policy if exists "community_profiles_public_read" on public.community_profiles;
create policy "community_profiles_public_read"
  on public.community_profiles
  for select
  to anon, authenticated
  using (true);

-- Note: Direct anonymous inserts/updates are intentionally NOT permitted;
-- /api/auth/login verifies Firebase ID tokens via firebase-admin before upserting
-- with server-side credentials.
