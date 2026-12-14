# CultureLens AI Upgrade — Repository Inspection & Security Audit

Generated prior to implementation based on direct inspection of the CultureLens repository (`c:\Desktop\projects-2026\cultureLens`).

---

## 1. Existing Architecture Overview

| Layer | Observed Implementation | File(s) |
|---|---|---|
| **Build & Runtime** | React `18.3.1`, Vite `6.3.5`, TypeScript, Lucide React `0.487.0` | `package.json`, `vite.config.ts` |
| **App Shell & Routing** | State-driven SPA navigation (`home`, `map`, `calendar`, `contribute`, `dashboard`, `discovery`) | `src/App.tsx`, `src/components/Navigation.tsx` |
| **Visual System** | Living Atlas cotton-paper theme (`Cormorant Garamond`, `Lora`, `PeanutButter`, `MilkyMatcha`, custom SVG/PNG stickers & avatars) | `src/styles/atlas.css`, `public/` |
| **Maps & Geolocation** | Google Maps integration + client-side Haversine & Base32 Geohash spatial indexing | `src/components/MapDiscovery.tsx`, `src/utils/algorithms.ts` |
| **Search & Recommendations** | Client-side field-weighted BM25 (`rankFestivalsBySearch`), static synonym dictionary (`expandSemanticQuery`), BFS graph (`findRelatedFestivalsBFS`), trigram similarity (`detectDuplicateFestival`) | `src/utils/algorithms.ts`, `src/components/DiscoveryEngine.tsx` |
| **Calendar & Motifs** | 12-month Ritu & Hindu Lunar Masa grid with inline SVG seasonal motifs (`MonthMotifSvg`) | `src/components/CalendarView.tsx` |
| **Field Guide & Voice** | Floating & header drawer (`RealtimeCulturalAgent.tsx`) + `sarvamVoice.ts` (`bulbul:v4-flash` REST call with `window.speechSynthesis` fallback) | `src/components/RealtimeCulturalAgent.tsx`, `src/utils/sarvamVoice.ts` |
| **Auth & Community** | Google OAuth / Email + Phone OTP modal (`AuthModal.tsx`), Twitter-style vote/reply feed (`VerificationDashboard.tsx`), Contributor Studio (`ContributorUpload.tsx`) | `src/components/AuthModal.tsx`, `src/components/VerificationDashboard.tsx`, `src/components/ContributorUpload.tsx` |
| **Supabase & Persistence** | `@jsr/supabase__supabase-js`, `kv_store_a8c183a3` wrapper + `localKV` (`localStorage`) + starter Hono Edge server (`src/supabase/functions/server/`) | `src/utils/supabase/client.ts`, `src/utils/supabase/info.tsx`, `src/supabase/functions/server/` |

---

## 2. Gap Analysis (Implemented vs. Demo vs. Missing)

### Fully Implemented Locally (Preserve Intact)
- Responsive UI, 4-tab masthead, Living Atlas styling, custom fonts, stickers, illustrated avatars.
- Haversine distance calculation, Base32 geohash encoding, BFS cultural graph, trigram duplicate similarity, calendar lunar classification, and BM25 baseline (`rankFestivalsBySearch`).
- Festival catalog (`25` curated records in `src/data/mockData.ts`) and local fallback persistence (`localKV`).
- Offline Web Speech fallback (`window.speechSynthesis`).

### Partially Implemented / Frontend-Only Demonstrations
1. **Field Guide (`RealtimeCulturalAgent.tsx`)**:
   - Currently builds responses from static template interpolation over `Festival` fields unless a user pastes a raw `geminiApiKey` into the browser.
   - No real hybrid vector+BM25 retrieval over verified chunks, no citation ID validation, no explicit `evidence_status` enum, no audio question input (`saaras:v4`), no multilingual translation.
2. **Sarvam Voice (`sarvamVoice.ts`)**:
   - Calls `https://api.sarvam.ai/text-to-speech` directly from browser JS using `VITE_SARVAM_API_KEY` or `localStorage`. Must move server-side into a Supabase Edge Function.
   - Needs chunking for long texts (`> 2,500` chars).
3. **Contributor Studio (`ContributorUpload.tsx`)**:
   - File picker only records filename (`selectedFileName`); does not validate MIME type/size/duration, upload to private Supabase Storage, run `saaras:v4` transcription, handle `> 30s` audio asynchronously, track job states, or expose editable transcript verification and recording consent/privacy visibility controls.
4. **Discovery Search (`DiscoveryEngine.tsx`)**:
   - Relies strictly on English keyword BM25 + static synonym table; no multilingual embeddings (`pgvector`) or hybrid Reciprocal Rank Fusion (RRF).
5. **Multilingual Support**:
   - No integration with `sarvam-translate:v1` (`POST /translate`), translation history, glossary/cultural-term preservation, or reviewer approval states.
6. **Verification & Trust (`VerificationDashboard.tsx`)**:
   - Votes & submissions live primarily in `localKV`; lacks database-backed moderation audit trail, evidence-aware quorum checks (preventing vote-only auto-publication), and RLS enforcement.
7. **Testing & Evaluation**:
   - Zero unit/integration tests (`vitest` not configured yet) and no IR/ASR/RAG/Translation evaluation suite.

---

## 3. Critical Security Findings (Immediate Remediation Required)

| Severity | Finding | Location | Remediation |
|---|---|---|---|
| **HIGH** | Provider API secrets (`VITE_SARVAM_API_KEY`, Gemini API key) referenced in client code and stored in `localStorage` / React state | `src/utils/sarvamVoice.ts`, `src/components/RealtimeCulturalAgent.tsx`, `README.md` | Remove `VITE_SARVAM_API_KEY` and browser key storage; route all Sarvam, Gemini, and Embedding calls through authenticated Supabase Edge Functions (`Deno.env.get(...)`). |
| **HIGH** | Direct client call to `generativelanguage.googleapis.com` passing API key in URL query string | `src/components/RealtimeCulturalAgent.tsx` | Proxy all LLM requests through `supabase/functions/cultural-narrator`. Keep Key/Settings icon strictly for safe non-secret preferences & backend status. |
| **HIGH** | Missing PostgreSQL schema migrations, `pgvector` index, and strict Row Level Security (RLS) | Repository (`supabase/migrations/` missing) | Author full SQL migrations with strict RLS across traditions, sources, contributions, audio assets, transcripts, translations, chunks, embeddings, votes, jobs, and moderation logs. |
| **MEDIUM** | Missing audio consent, attribution, private unpublished media bucket, and coordinate sensitivity controls | `ContributorUpload.tsx`, `types/index.ts` | Add `PRIVACY` visibility (`PUBLIC`, `COMMUNITY_ONLY`, `RESTRICTED`), explicit recording consent & reuse flags, and private signed-URL storage bucket policies. |

---

## 4. Target Database & Backend Additions

- **New SQL Migrations (`supabase/migrations/`)**:
  1. `001_extensions_and_core_heritage.sql`: Enable `pgcrypto`, `vector` (`pgvector`); normalized `traditions`, `sources`, `tradition_sources`, `contributions`, `verification_votes`, `moderation_reviews`, visibility (`PUBLIC` / `COMMUNITY_ONLY` / `RESTRICTED`), privacy & consent metadata.
  2. `002_ai_speech_translation_rag.sql`: `audio_assets`, `transcripts` (`saaras:v4`), `translations` (`sarvam-translate:v1`), `content_chunks`, `content_embeddings` (`vector(1024)` + `embedding_model` + `embedding_version` + HNSW/IVFFlat index), `ai_processing_jobs` (idempotent & batch support), `ai_interactions`, privacy-preserving RLS policies, and `match_cultural_chunks` RPC filtering strictly to `published` / eligible `PUBLIC` records.
  3. `003_storage_buckets.sql`: Private `cultural-audio-private` and `cultural-media-private` buckets with contributor-owner upload and signed URL policies.
- **New Supabase Edge Functions (`supabase/functions/`)**:
  - `cultural-narrator` (RAG + citations + strict cultural grounding prompt + Gemini/configurable LLM + evidence status enum)
  - `transcribe-audio` (`saaras:v4` sync for `<= 30s`, Batch API job creation + status polling for `> 30s`, retries, ownership & MIME validation)
  - `translate-content` (`sarvam-translate:v1` across supported BCP-47 languages, chunking `<= 2,000` chars cleanly, glossary preservation, translation DB history)
  - `semantic-search` (Query embedding + `match_cultural_chunks` pgvector RPC)
  - `index-cultural-content` (Idempotent chunking, hashing, embedding & de-indexing on unpublish/delete)
  - `synthesize-speech` (`bulbul:v4-flash` proxy returning base64 audio segments without exposing `SARVAM_API_KEY`)

---

## 5. Planned Implementation Sequence (Preserving Existing UI)

1. **Audit & Security Cleanup**: Remove browser secrets (`VITE_SARVAM_API_KEY`, `localStorage` API keys), write `.env.example`.
2. **Supabase Foundation**: Author versioned SQL migrations, `pgvector` RPC, and strict RLS policies.
3. **Edge Functions**: Build shared CORS/auth/validation helpers (`_shared/`) and the 6 server-side AI functions.
4. **Client AI Services & Hooks**: Build `src/services/ai/*` (`retrieval/`, `transcription/`, `translation/`, `speech/`, `indexing/`) and hooks (`useTranscription.ts`, `useTranslation.ts`, `useCulturalSearch.ts`) preserving `algorithms.ts` & `localKV` as safe UI cache.
5. **Existing Component Integration (UI Preserved)**:
   - `src/utils/sarvamVoice.ts` -> call Edge Function `synthesize-speech` cleanly with existing Web Speech fallback.
   - `src/components/RealtimeCulturalAgent.tsx` -> connect audio Q&A (`saaras:v4`), RAG service (`cultural-narrator`), response translation, and verified source badges without altering layout/colors.
   - `src/components/ContributorUpload.tsx` -> add audio MIME/duration validation, upload/job status feedback, editable transcript review before submission, and recording consent/visibility controls.
   - `src/components/DiscoveryEngine.tsx` -> combine `rankFestivalsBySearch()` with semantic pgvector search via RRF hybrid search.
   - `src/components/VerificationDashboard.tsx` & `FestivalDetail.tsx` -> enforce evidence-aware verification gates (votes + sources + consent + duplicate check) and on-demand translation toggle while keeping existing cards intact.
6. **Tests, Evaluation & Docs**: Add Vitest suite (mocking external AI providers), `research/evaluation/` datasets & evaluation runner (Precision@5, Recall@5, MRR, nDCG@10, WER/CER, RAG faithfulness, translation preservation), and `docs/` (`AI_ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `EVALUATION_METHODOLOGY.md`) + `README.md`.
