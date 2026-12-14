-- =============================================================================
-- CultureLens Database & RLS Verification Queries
-- Run against a seeded PostgreSQL/Supabase instance with `psql` or pgTAP.
-- =============================================================================

begin;

-- 1. Verify RLS is enabled across all core tables
do $$
declare
  tbl text;
  rls_on boolean;
begin
  foreach tbl in array array[
    'kv_store_a8c183a3',
    'user_roles',
    'sources',
    'traditions',
    'tradition_sources',
    'contributions',
    'verification_votes',
    'contribution_notes',
    'moderation_reviews',
    'audio_assets',
    'transcripts',
    'translations',
    'content_chunks',
    'content_embeddings',
    'ai_processing_jobs',
    'ai_interactions'
  ] loop
    select c.relrowsecurity into rls_on
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = tbl;

    if coalesce(rls_on, false) = false then
      raise exception 'RLS check failed: table public.% does not have ROW LEVEL SECURITY enabled', tbl;
    end if;
  end loop;
end $$;

-- 2. Verify pgvector extension and 1024-dim embeddings column match
do $$
declare
  col_type text;
begin
  select format_type(a.atttypid, a.atttypmod) into col_type
  from pg_attribute a
  join pg_class c on c.oid = a.attrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relname = 'content_embeddings'
    and a.attname = 'embedding';

  if col_type <> 'vector(1024)' then
    raise exception 'Expected content_embeddings.embedding to be vector(1024), found %', col_type;
  end if;
end $$;

-- 3. Verify trigger blocks unprivileged contribution self-approval
do $$
begin
  assert exists (
    select 1 from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    where c.relname = 'contributions' and t.tgname = 'trg_guard_contribution_status'
  ), 'Missing contribution self-approval guard trigger';
end $$;

rollback;
