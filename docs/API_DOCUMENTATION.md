# CultureLens API & Edge Function Reference

All third-party AI calls are proxied through Supabase Edge Functions (`supabase/functions/`):

| Endpoint (`/functions/v1/...`) | Auth Required | Backing Model | Notes |
|---|---|---|---|
| `POST /cultural-narrator` | Optional Bearer (Rate-limited) | Configured LLM (`gemini-2.5-flash`) + `match_cultural_chunks` | Returns `{ answer, language, evidence_status, sources, related_records }`. Validates source citations and prevents unpublished leakage. |
| `POST /transcribe-audio` | Required User JWT | `saaras:v4` | Validates MIME, consent, duration (`<=30s` sync REST, `>30s` async Batch API). Supports `action: "status"` polling. |
| `POST /translate-content` | Optional Bearer (Rate-limited) | `sarvam-translate:v1` | Translates across documented BCP-47 languages, chunking <= 1,900 chars/segment and caching in `translations`. |
| `POST /semantic-search` | Public/Anon (Rate-limited) | `BAAI/bge-m3` / MRL 1024 + pgvector RPC | Returns published-only `content_chunks` similarity matches. |
| `POST /index-cultural-content` | Moderator JWT | Configured 1024-dim embedder | Idempotently indexes `published` traditions or de-indexes on `action: "deindex"`. |
| `POST /synthesize-speech` | Public/Anon (Rate-limited) | `bulbul:v4-flash` | Segments long scripts (<= 2,400 chars/call) and returns base64 `audios[]`. |
