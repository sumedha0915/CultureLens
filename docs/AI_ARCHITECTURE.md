# CultureLens AI Architecture

## 1. End-to-End Hybrid System Design

CultureLens combines existing client-side cultural algorithms (`src/utils/algorithms.ts`) with a secure Supabase backend (`supabase/migrations/` + `supabase/functions/`) so external AI credentials never reach the browser.

### Core Pipelines

1. **Retrieval-Augmented Generation (`cultural-narrator`)**
   - Query → Language preference → Parallel pgvector RPC (`match_cultural_chunks`) + verified `traditions` fallback → Retrieved excerpts fenced inside `<retrieved_evidence>` → Configurable LLM (`gemini-2.5-flash` via `GEMINI_API_KEY`) → Citation validation against actual retrieved `tradition_id` / `source_id` → Explicit `evidence_status` enum (`evidence_sufficient`, `partial_evidence`, `conflicting_sources`, `insufficient_evidence`).
2. **Speech-to-Text (`transcribe-audio`)**
   - Contributor selects recording → Client validates MIME type, size (`<= 50MB`), and measures duration → Private bucket upload (`cultural-audio-private/{uid}/...`) + explicit consent & privacy visibility recorded in `audio_assets` → Server routes `<= 30s` audio synchronously to `POST https://api.sarvam.ai/speech-to-text` (`model = "saaras:v4"`) and `> 30s` audio asynchronously to Sarvam Batch API with tracked `ai_processing_jobs` → Editable transcript review and confirmation (`transcribed` → `confirmed`).
3. **Multilingual Translation (`translate-content`)**
   - Preserves original cultural texts untouched → Chunks long text safely within `sarvam-translate:v1` 2,000-character limits across paragraphs → Stores translation history & cultural glossary term checks in `translations` (`review_status`: `pending`, `translated`, `needs_review`, `approved`, `rejected`, `failed`).
4. **Text-to-Speech (`synthesize-speech`)**
   - Calls `https://api.sarvam.ai/text-to-speech` (`model = "bulbul:v4-flash"`) cleanly on the server, splitting >2,400-character stories cleanly at sentence boundaries and returning playable base64 audio segments; browser automatically falls back to `window.speechSynthesis` (`en-IN`) when offline or unconfigured.
5. **Hybrid Search (`semantic-search` + `hybridSearch.ts`)**
   - Preserves `rankFestivalsBySearch()` BM25 ranking intact and fuses pgvector semantic results via Reciprocal Rank Fusion (`rrfScore = wBm25/(k+r1) + wVec/(k+r2) + exactBoost`).
6. **Indexing & De-indexing (`index-cultural-content`)**
   - Moderator-only Edge Function indexing published, eligible `traditions` with Indic-aware overlapping chunking, deterministic SHA-256 content hashes (idempotent re-indexing), and 1024-dim embeddings (`BAAI/bge-m3` or Matryoshka `gemini-embedding-001`), plus immediate de-indexing on unpublish/deletion.
