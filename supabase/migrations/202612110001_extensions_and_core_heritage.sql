-- =============================================================================
-- CultureLens Migration 001: Extensions, Roles, Provenance, Traditions & RLS
-- =============================================================================

create extension if not exists pgcrypto;
create extension if not exists vector;

-- Preserve existing KV table while enforcing RLS
create table if not exists public.kv_store_a8c183a3 (
  key text not null primary key,
  value jsonb not null
);

alter table public.kv_store_a8c183a3 enable row level security;

drop policy if exists "kv_public_read_festivals" on public.kv_store_a8c183a3;
create policy "kv_public_read_festivals"
  on public.kv_store_a8c183a3
  for select
  to anon, authenticated
  using (key = 'festivals:all' or key like 'festival:%');

drop policy if exists "kv_moderator_write" on public.kv_store_a8c183a3;
create policy "kv_moderator_write"
  on public.kv_store_a8c183a3
  for all
  to authenticated
  using (
    exists (
      select 1 from public.user_roles ur
      where ur.user_id = auth.uid() and ur.role in ('moderator', 'admin')
    )
  )
  with check (
    exists (
      select 1 from public.user_roles ur
      where ur.user_id = auth.uid() and ur.role in ('moderator', 'admin')
    )
  );

-- User Roles (Authoritative server-side role assignments)
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('contributor', 'moderator', 'admin')) default 'contributor',
  assigned_at timestamptz not null default now()
);

alter table public.user_roles enable row level security;

create or replace function public.is_moderator(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = uid
      and role in ('moderator', 'admin')
  );
$$;

drop policy if exists "roles_read_own" on public.user_roles;
create policy "roles_read_own"
  on public.user_roles
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_moderator(auth.uid()));

-- Sources & Citation Registry
create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  source_code text unique,
  title text not null,
  source_type text not null check (
    source_type in ('verified_record', 'oral_history', 'academic_archive', 'community_panchang', 'museum_record', 'official_gazetteer')
  ),
  url text,
  publisher text,
  publication_date date,
  access_date date not null default current_date,
  source_language text not null default 'en-IN',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.sources enable row level security;

drop policy if exists "sources_public_read" on public.sources;
create policy "sources_public_read"
  on public.sources
  for select
  to anon, authenticated
  using (true);

drop policy if exists "sources_auth_insert" on public.sources;
create policy "sources_auth_insert"
  on public.sources
  for insert
  to authenticated
  with check (auth.uid() = created_by or public.is_moderator(auth.uid()));

-- Core Published & In-Review Traditions Table
create table if not exists public.traditions (
  id text primary key,
  name text not null,
  region text not null,
  state text not null,
  district text,
  place_name text not null,
  lat double precision,
  lng double precision,
  approximate_lat double precision,
  approximate_lng double precision,
  geohash text,
  category text not null,
  dates text not null,
  description text not null,
  folk_story text not null,
  historical_importance text not null,
  ritual_significance text not null,
  etiquette jsonb not null default '[]'::jsonb,
  regional_phrases jsonb not null default '[]'::jsonb,
  image_url text,
  primary_language text not null default 'en-IN',
  visibility text not null check (visibility in ('PUBLIC', 'COMMUNITY_ONLY', 'RESTRICTED')) default 'PUBLIC',
  publication_status text not null check (
    publication_status in ('draft', 'submitted', 'under_review', 'needs_correction', 'approved', 'rejected', 'published')
  ) default 'published',
  source_provenance_verified boolean not null default false,
  consent_verified boolean not null default true,
  community_corroborated boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_traditions_pub_vis on public.traditions (publication_status, visibility);
create index if not exists idx_traditions_region_state on public.traditions (region, state);

alter table public.traditions enable row level security;

drop policy if exists "traditions_public_select" on public.traditions;
create policy "traditions_public_select"
  on public.traditions
  for select
  to anon, authenticated
  using (
    (publication_status = 'published' and visibility = 'PUBLIC')
    or (auth.uid() is not null and publication_status = 'published' and visibility = 'COMMUNITY_ONLY')
    or auth.uid() = created_by
    or public.is_moderator(auth.uid())
  );

drop policy if exists "traditions_moderator_manage" on public.traditions;
create policy "traditions_moderator_manage"
  on public.traditions
  for all
  to authenticated
  using (public.is_moderator(auth.uid()))
  with check (public.is_moderator(auth.uid()));

-- Tradition <-> Source Provenance Links
create table if not exists public.tradition_sources (
  id uuid primary key default gen_random_uuid(),
  tradition_id text not null references public.traditions(id) on delete cascade,
  source_id uuid not null references public.sources(id) on delete cascade,
  relationship_type text not null check (relationship_type in ('primary_record', 'oral_corroboration', 'calendar_reference', 'historical_text')) default 'primary_record',
  review_status text not null check (review_status in ('pending', 'verified', 'disputed', 'rejected')) default 'verified',
  created_at timestamptz not null default now(),
  unique (tradition_id, source_id)
);

alter table public.tradition_sources enable row level security;

drop policy if exists "tradition_sources_public_read" on public.tradition_sources;
create policy "tradition_sources_public_read"
  on public.tradition_sources
  for select
  to anon, authenticated
  using (review_status = 'verified' or public.is_moderator(auth.uid()));

drop policy if exists "tradition_sources_moderator_write" on public.tradition_sources;
create policy "tradition_sources_moderator_write"
  on public.tradition_sources
  for all
  to authenticated
  using (public.is_moderator(auth.uid()))
  with check (public.is_moderator(auth.uid()));

-- Community Contributions (Moderation & Evidence Lifecycle)
create table if not exists public.contributions (
  id uuid primary key default gen_random_uuid(),
  contributor_id uuid references auth.users(id) on delete set null,
  contributor_name text not null,
  festival_name text not null,
  region text not null,
  location_place text not null,
  dates text,
  submission_type text not null check (submission_type in ('audio', 'image', 'text')),
  language_code text not null default 'en-IN',
  description text,
  status text not null check (
    status in ('draft', 'submitted', 'under_review', 'needs_correction', 'approved', 'rejected', 'published')
  ) default 'submitted',
  visibility text not null check (visibility in ('PUBLIC', 'COMMUNITY_ONLY', 'RESTRICTED')) default 'PUBLIC',
  consent_granted boolean not null default false,
  attribution_preference text not null check (attribution_preference in ('named_contributor', 'community_collective', 'anonymous')) default 'named_contributor',
  reuse_permission text not null check (reuse_permission in ('archive_and_education', 'non_commercial_share', 'community_view_only')) default 'archive_and_education',
  has_source_citation boolean not null default false,
  duplicate_similarity double precision not null default 0,
  matched_tradition_id text references public.traditions(id) on delete set null,
  extracted_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_contributions_status on public.contributions (status, created_at desc);

alter table public.contributions enable row level security;

-- Enforce that non-moderators cannot promote their own status to approved/published
create or replace function public.guard_contribution_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_moderator(auth.uid()) then
    if tg_op = 'INSERT' and new.status not in ('draft', 'submitted') then
      raise exception 'Contributors can only create draft or submitted contributions';
    end if;
    if tg_op = 'UPDATE' then
      if new.status <> old.status and new.status not in ('draft', 'submitted') then
        raise exception 'Only authorized moderators may approve, reject, or publish contributions';
      end if;
      if new.contributor_id is distinct from old.contributor_id then
        raise exception 'Contributor ownership cannot be reassigned';
      end if;
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_guard_contribution_status on public.contributions;
create trigger trg_guard_contribution_status
  before insert or update on public.contributions
  for each row execute function public.guard_contribution_status();

drop policy if exists "contributions_select_policy" on public.contributions;
create policy "contributions_select_policy"
  on public.contributions
  for select
  to anon, authenticated
  using (
    (status in ('submitted', 'under_review', 'approved', 'published') and visibility = 'PUBLIC')
    or (auth.uid() is not null and visibility = 'COMMUNITY_ONLY' and status <> 'draft')
    or auth.uid() = contributor_id
    or public.is_moderator(auth.uid())
  );

drop policy if exists "contributions_insert_own" on public.contributions;
create policy "contributions_insert_own"
  on public.contributions
  for insert
  to authenticated
  with check (
    auth.uid() = contributor_id
    and consent_granted = true
    and status in ('draft', 'submitted')
  );

drop policy if exists "contributions_update_own_drafts" on public.contributions;
create policy "contributions_update_own_drafts"
  on public.contributions
  for update
  to authenticated
  using (
    (auth.uid() = contributor_id and status in ('draft', 'needs_correction'))
    or public.is_moderator(auth.uid())
  )
  with check (
    (auth.uid() = contributor_id and status in ('draft', 'submitted'))
    or public.is_moderator(auth.uid())
  );

-- Public Verification Votes (One vote per user per contribution)
create table if not exists public.verification_votes (
  id uuid primary key default gen_random_uuid(),
  contribution_id uuid not null references public.contributions(id) on delete cascade,
  voter_id uuid not null references auth.users(id) on delete cascade,
  direction text not null check (direction in ('up', 'down')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (contribution_id, voter_id)
);

alter table public.verification_votes enable row level security;

drop policy if exists "votes_read_all" on public.verification_votes;
create policy "votes_read_all"
  on public.verification_votes
  for select
  to anon, authenticated
  using (true);

drop policy if exists "votes_manage_own" on public.verification_votes;
create policy "votes_manage_own"
  on public.verification_votes
  for all
  to authenticated
  using (auth.uid() = voter_id)
  with check (auth.uid() = voter_id);

-- Community Reply / Vouch Notes
create table if not exists public.contribution_notes (
  id uuid primary key default gen_random_uuid(),
  contribution_id uuid not null references public.contributions(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null,
  author_handle text not null,
  note_text text not null,
  created_at timestamptz not null default now()
);

alter table public.contribution_notes enable row level security;

drop policy if exists "notes_read_public" on public.contribution_notes;
create policy "notes_read_public"
  on public.contribution_notes
  for select
  to anon, authenticated
  using (true);

drop policy if exists "notes_insert_own" on public.contribution_notes;
create policy "notes_insert_own"
  on public.contribution_notes
  for insert
  to authenticated
  with check (auth.uid() = author_id);

-- Moderator Audit Log (Immutable Review History)
create table if not exists public.moderation_reviews (
  id uuid primary key default gen_random_uuid(),
  contribution_id uuid not null references public.contributions(id) on delete cascade,
  reviewer_id uuid not null references auth.users(id) on delete restrict,
  decision text not null check (decision in ('under_review', 'needs_correction', 'approved', 'rejected', 'published')),
  notes text,
  evidence_checked boolean not null default false,
  consent_checked boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.moderation_reviews enable row level security;

drop policy if exists "moderation_reviews_read" on public.moderation_reviews;
create policy "moderation_reviews_read"
  on public.moderation_reviews
  for select
  to authenticated
  using (
    public.is_moderator(auth.uid())
    or exists (
      select 1 from public.contributions c
      where c.id = contribution_id and c.contributor_id = auth.uid()
    )
  );

drop policy if exists "moderation_reviews_insert_mod" on public.moderation_reviews;
create policy "moderation_reviews_insert_mod"
  on public.moderation_reviews
  for insert
  to authenticated
  with check (public.is_moderator(auth.uid()) and auth.uid() = reviewer_id);
