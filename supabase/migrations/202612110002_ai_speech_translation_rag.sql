-- =============================================================================
-- CultureLens Migration 002: Audio Assets, Transcripts, Translations,
-- Content Chunks, pgvector Embeddings (1024-dim), AI Jobs & Hybrid Search RPC
-- =============================================================================

-- Private Audio Asset Registry (Original audio is never overwritten)
create table if not exists public.audio_assets (
  id uuid primary key default gen_random_uuid(),
  contribution_id uuid references public.contributions(id) on delete set null,
  contributor_id uuid not null references auth.users(id) on delete cascade,
  storage_bucket text not null default 'cultural-audio-private',
  storage_path text not null,
  original_filename text not null,
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 52428800),
  duration_seconds numeric(10, 2) not null check (duration_seconds > 0 and duration_seconds <= 7200),
  consent_granted boolean not null default false,
  consent_reference text,
  attribution_preference text not null default 'named_contributor',
  reuse_permission text not null default 'archive_and_education',
  visibility text not null check (visibility in ('PUBLIC', 'COMMUNITY_ONLY', 'RESTRICTED')) default 'RESTRICTED',
  created_at timestamptz not null default now()
);

alter table public.audio_assets enable row level security;

drop policy if exists "audio_owner_or_mod_select" on public.audio_assets;
create policy "audio_owner_or_mod_select"
  on public.audio_assets
  for select
  to authenticated
  using (auth.uid() = contributor_id or public.is_moderator(auth.uid()));

drop policy if exists "audio_owner_insert" on public.audio_assets;
create policy "audio_owner_insert"
  on public.audio_assets
  for insert
  to authenticated
  with check (auth.uid() = contributor_id and consent_granted = true);

-- ASR Transcripts (Sarvam Saaras v4)
create table if not exists public.transcripts (
  id uuid primary key default gen_random_uuid(),
  contribution_id uuid references public.contributions(id) on delete set null,
  audio_asset_id uuid not null references public.audio_assets(id) on delete cascade,
  contributor_id uuid not null references auth.users(id) on delete cascade,
  language_code text not null default 'unknown',
  detected_language text,
  raw_transcript text,
  transcript_text text,
  provider text not null default 'sarvam',
  model text not null default 'saaras:v4',
  processing_status text not null check (
    processing_status in ('uploaded', 'queued', 'processing', 'transcribed', 'needs_correction', 'confirmed', 'failed')
  ) default 'uploaded',
  error_metadata jsonb,
  confirmed_by uuid references auth.users(id) on delete set null,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.transcripts enable row level security;

drop policy if exists "transcripts_owner_or_mod_select" on public.transcripts;
create policy "transcripts_owner_or_mod_select"
  on public.transcripts
  for select
  to authenticated
  using (auth.uid() = contributor_id or public.is_moderator(auth.uid()));

drop policy if exists "transcripts_owner_update" on public.transcripts;
create policy "transcripts_owner_update"
  on public.transcripts
  for update
  to authenticated
  using (auth.uid() = contributor_id or public.is_moderator(auth.uid()))
  with check (auth.uid() = contributor_id or public.is_moderator(auth.uid()));

-- Multilingual Translations & Review History (Sarvam Translate v1)
create table if not exists public.translations (
  id uuid primary key default gen_random_uuid(),
  original_record_id text not null,
  original_record_type text not null check (original_record_type in ('tradition', 'transcript', 'rag_answer', 'contribution')),
  source_language text not null,
  target_language text not null,
  original_content text not null,
  translated_text text,
  glossary_terms_preserved jsonb not null default '[]'::jsonb,
  provider text not null default 'sarvam',
  model text not null default 'sarvam-translate:v1',
  is_machine_generated boolean not null default true,
  review_status text not null check (
    review_status in ('pending', 'translated', 'needs_review', 'approved', 'rejected', 'failed')
  ) default 'pending',
  reviewed_by uuid references auth.users(id) on delete set null,
  requested_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_translations_record_lang
  on public.translations (original_record_id, target_language, review_status);

alter table public.translations enable row level security;

drop policy if exists "translations_public_read_approved" on public.translations;
create policy "translations_public_read_approved"
  on public.translations
  for select
  to anon, authenticated
  using (
    review_status in ('translated', 'approved')
    or auth.uid() = requested_by
    or public.is_moderator(auth.uid())
  );

drop policy if exists "translations_auth_request" on public.translations;
create policy "translations_auth_request"
  on public.translations
  for insert
  to authenticated
  with check (auth.uid() = requested_by or public.is_moderator(auth.uid()));

drop policy if exists "translations_moderator_review" on public.translations;
create policy "translations_moderator_review"
  on public.translations
  for update
  to authenticated
  using (public.is_moderator(auth.uid()))
  with check (public.is_moderator(auth.uid()));

-- RAG Content Chunks (Idempotent hashing, strictly indexed only for eligible records)
create table if not exists public.content_chunks (
  id uuid primary key default gen_random_uuid(),
  tradition_id text references public.traditions(id) on delete cascade,
  story_id uuid references public.contributions(id) on delete set null,
  source_id uuid references public.sources(id) on delete set null,
  chunk_index integer not null default 0,
  chunk_text text not null,
  token_estimate integer not null default 0,
  language_code text not null default 'en-IN',
  verification_status text not null check (
    verification_status in ('draft', 'submitted', 'under_review', 'needs_correction', 'approved', 'rejected', 'published')
  ) default 'published',
  visibility text not null check (visibility in ('PUBLIC', 'COMMUNITY_ONLY', 'RESTRICTED')) default 'PUBLIC',
  content_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tradition_id, chunk_index, content_hash)
);

create index if not exists idx_content_chunks_tradition on public.content_chunks (tradition_id, verification_status, visibility);

alter table public.content_chunks enable row level security;

drop policy if exists "chunks_public_published_only" on public.content_chunks;
create policy "chunks_public_published_only"
  on public.content_chunks
  for select
  to anon, authenticated
  using (
    (verification_status = 'published' and visibility = 'PUBLIC')
    or (auth.uid() is not null and verification_status = 'published' and visibility = 'COMMUNITY_ONLY')
    or public.is_moderator(auth.uid())
  );

drop policy if exists "chunks_moderator_manage" on public.content_chunks;
create policy "chunks_moderator_manage"
  on public.content_chunks
  for all
  to authenticated
  using (public.is_moderator(auth.uid()))
  with check (public.is_moderator(auth.uid()));

-- Vector Embeddings (1024-dim for BAAI/bge-m3 and Matryoshka gemini-embedding-001)
create table if not exists public.content_embeddings (
  id uuid primary key default gen_random_uuid(),
  chunk_id uuid not null references public.content_chunks(id) on delete cascade,
  embedding vector(1024) not null,
  embedding_model text not null,
  embedding_version text not null default 'v1',
  created_at timestamptz not null default now(),
  unique (chunk_id, embedding_model, embedding_version)
);

create index if not exists idx_content_embeddings_hnsw
  on public.content_embeddings using hnsw (embedding vector_cosine_ops);

alter table public.content_embeddings enable row level security;

drop policy if exists "embeddings_read_with_published_chunk" on public.content_embeddings;
create policy "embeddings_read_with_published_chunk"
  on public.content_embeddings
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.content_chunks c
      where c.id = chunk_id
        and c.verification_status = 'published'
        and (
          c.visibility = 'PUBLIC'
          or (auth.uid() is not null and c.visibility = 'COMMUNITY_ONLY')
        )
    )
    or public.is_moderator(auth.uid())
  );

-- Async AI Processing Jobs (ASR Batch, Indexing, Translation Retry)
create table if not exists public.ai_processing_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  job_type text not null check (job_type in ('asr_sync', 'asr_batch', 'translate', 'index_embeddings', 'deindex')),
  source_record_id text not null,
  idempotency_key text unique,
  status text not null check (status in ('uploaded', 'queued', 'processing', 'completed', 'failed')) default 'queued',
  provider_job_id text,
  retry_count integer not null default 0,
  error_message text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.ai_processing_jobs enable row level security;

drop policy if exists "jobs_owner_or_mod" on public.ai_processing_jobs;
create policy "jobs_owner_or_mod"
  on public.ai_processing_jobs
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_moderator(auth.uid()));

-- AI Interaction Telemetry (Minimal non-PII logging)
create table if not exists public.ai_interactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  query text not null,
  response_language text not null default 'en-IN',
  evidence_status text not null check (
    evidence_status in ('evidence_sufficient', 'partial_evidence', 'conflicting_sources', 'insufficient_evidence')
  ),
  model text not null,
  source_ids text[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.ai_interactions enable row level security;

drop policy if exists "ai_interactions_own_read" on public.ai_interactions;
create policy "ai_interactions_own_read"
  on public.ai_interactions
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_moderator(auth.uid()));

-- Semantic Similarity RPC Function (Enforces published status, visibility & model match)
create or replace function public.match_cultural_chunks(
  query_embedding vector(1024),
  match_count integer default 8,
  min_similarity double precision default 0.35,
  filter_language text default null,
  filter_region text default null,
  filter_category text default null,
  active_embedding_model text default 'BAAI/bge-m3'
)
returns table (
  chunk_id uuid,
  tradition_id text,
  source_id uuid,
  chunk_text text,
  language_code text,
  similarity double precision,
  tradition_name text,
  region text,
  state text,
  category text,
  embedding_model text
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    c.id as chunk_id,
    c.tradition_id,
    c.source_id,
    c.chunk_text,
    c.language_code,
    (1 - (e.embedding <=> query_embedding))::double precision as similarity,
    t.name as tradition_name,
    t.region,
    t.state,
    t.category,
    e.embedding_model
  from public.content_embeddings e
  join public.content_chunks c on c.id = e.chunk_id
  join public.traditions t on t.id = c.tradition_id
  where c.verification_status = 'published'
    and t.publication_status = 'published'
    and (
      t.visibility = 'PUBLIC'
      or (auth.uid() is not null and t.visibility = 'COMMUNITY_ONLY')
    )
    and e.embedding_model = active_embedding_model
    and (filter_language is null or c.language_code = filter_language)
    and (filter_region is null or t.region = filter_region)
    and (filter_category is null or t.category = filter_category)
    and (1 - (e.embedding <=> query_embedding)) >= min_similarity
  order by e.embedding <=> query_embedding asc
  limit greatest(1, least(match_count, 50));
$$;

-- Immediate De-indexing Helper when a Tradition is Unpublished or Deleted
create or replace function public.deactivate_tradition_index(target_tradition_id text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  removed_count integer;
begin
  if not public.is_moderator(auth.uid()) then
    raise exception 'Only moderators may deindex traditions';
  end if;

  delete from public.content_embeddings e
  using public.content_chunks c
  where e.chunk_id = c.id
    and c.tradition_id = target_tradition_id;

  update public.content_chunks
  set verification_status = 'under_review',
      updated_at = now()
  where tradition_id = target_tradition_id;

  get diagnostics removed_count = row_count;
  return removed_count;
end;
$$;
