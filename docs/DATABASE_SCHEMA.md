# CultureLens Database Schema & Migrations

Migrations live under `supabase/migrations/` and target PostgreSQL 15+ with `pgcrypto` and `pgvector`.

## Migration Order
1. `202612110001_extensions_and_core_heritage.sql` — Extensions (`pgcrypto`, `vector`), `user_roles`, `is_moderator()`, `sources`, `traditions`, `tradition_sources`, `contributions` (with status-guard trigger), `verification_votes` (unique per user & contribution), `contribution_notes`, `moderation_reviews`, and RLS policies.
2. `202612110002_ai_speech_translation_rag.sql` — `audio_assets`, `transcripts` (`saaras:v4`), `translations` (`sarvam-translate:v1`), `content_chunks`, `content_embeddings` (`vector(1024)` + HNSW cosine index + `embedding_model`/`embedding_version`), `ai_processing_jobs` (idempotent key uniqueness), `ai_interactions`, `match_cultural_chunks(...)` RPC, and `deactivate_tradition_index(...)`.
3. `202612110003_storage_buckets.sql` — Private buckets `cultural-audio-private` and `cultural-media-private` with owner-scoped storage RLS.

## Vector Dimension Selection
- **`vector(1024)`**: Native dimension for **`BAAI/bge-m3`** dense multilingual embeddings, and directly compatible with **`gemini-embedding-001`** configured with `outputDimensionality = 1024`.
- All queries inside `match_cultural_chunks` filter explicitly on `embedding_model = active_embedding_model` so incompatible embedding models are never compared.

## Deployment Note
Local migrations have **not** been pushed automatically to the remote Supabase project in this session. Apply them cleanly after authenticating CLI access:

```bash
supabase link --project-ref rrxkapyrjwjgpmvhbtup
supabase db push
```
