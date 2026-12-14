# CultureLens Evaluation Methodology

Benchmark datasets and deterministic evaluation utilities reside under `research/evaluation/`.

## 1. Information Retrieval (`cultural_queries.json`)
- Metrics: **Precision@5**, **Recall@5**, **MRR**, and **nDCG@10**.
- Compares existing BM25 + cultural synonym expansion (`rankFestivalsBySearch`) against Hybrid Reciprocal Rank Fusion (`fuseBM25AndVectorResults`).
- Verified locally on curated catalog via `npx vitest run`.

## 2. RAG Grounding & Abstention (`rag_eval_cases.json`)
- Tests factual grounding, citation ID filtering (`validateCitationsAgainstRetrieved`), exclusion of unverified records, and strict `insufficient_evidence` handling on out-of-scope queries.

## 3. ASR & Translation (`asr_translation_fixtures.json` + `metrics.mjs`)
- ASR metrics: Word Error Rate (`wordErrorRate`) and Character Error Rate (`charErrorRate`).
- Translation metrics: Cultural glossary term preservation (`extractGlossaryTermsPresent`), paragraph structure integrity, and non-destructive original retention.
- Note: Live provider ASR/Translation accuracy benchmarks on held-out audio corpora require live `SARVAM_API_KEY` credentials in Supabase Edge secrets and audio recordings.
