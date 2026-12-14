# CultureLens Security, Privacy & Cultural Sensitivity Guide

## 1. Secret Management
- Removed `VITE_SARVAM_API_KEY`, client-side `localStorage` key prompts, and browser calls to `generativelanguage.googleapis.com` / `api.sarvam.ai`.
- Configure server-side secrets solely via Supabase Vault/Secrets:
  ```bash
  supabase secrets set SARVAM_API_KEY="..." GEMINI_API_KEY="..." EMBEDDING_PROVIDER_API_KEY="..."
  ```
- Browser env uses only public Supabase URL & publishable key (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`).

## 2. Database & Storage Access Control
- Every table under `public` enforces Row Level Security (`supabase/tests/rls_security_checks.sql`).
- `trg_guard_contribution_status` blocks non-moderator accounts from approving, rejecting, or publishing their own contributions (`public.is_moderator(auth.uid())` checked via `user_roles`).
- `verification_votes` restricts each authenticated user to one vote record per contribution (`unique (contribution_id, voter_id)`).
- Unpublished contributor recordings reside in private `cultural-audio-private` storage (`public = false`) under `{auth.uid()}/...` paths.

## 3. Consent & Cultural Sensitivity
- Explicit contributor consent (`consent_granted = true`) is required prior to audio asset registration and upload.
- Supports visibility tiers (`PUBLIC`, `COMMUNITY_ONLY`, `RESTRICTED`), attribution preferences (`named_contributor`, `community_collective`, `anonymous`), and archive-only vs reuse permissions (separate from unrestricted model training).
- Retrieved archival chunks are enclosed inside `<retrieved_evidence>` tags and treated strictly as untrusted data to mitigate indirect prompt injection.
