import { getSupabaseConfig } from '../../../utils/supabase/client';

export interface SemanticChunkMatch {
  chunk_id: string;
  tradition_id: string;
  source_id: string | null;
  chunk_text: string;
  language_code: string;
  similarity: number;
  tradition_name: string;
  region: string;
  state: string;
  category: string;
  embedding_model: string;
}

export interface SemanticSearchResponse {
  available: boolean;
  embeddingModel?: string;
  matches: SemanticChunkMatch[];
}

/**
 * Calls server-side Supabase Edge Function `semantic-search` to compute a query embedding
 * (e.g. BAAI/bge-m3 1024-dim) and execute pgvector `match_cultural_chunks` RPC.
 * Never fabricates client-side fake embeddings.
 */
export async function querySemanticChunks(params: {
  query: string;
  matchCount?: number;
  minSimilarity?: number;
  language?: string;
  region?: string;
  category?: string;
}): Promise<SemanticSearchResponse> {
  const trimmed = params.query.trim();
  if (!trimmed) {
    return { available: false, matches: [] };
  }

  try {
    const cfg = getSupabaseConfig();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(`${cfg.projectUrl}/functions/v1/semantic-search`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: cfg.anonKey,
        Authorization: `Bearer ${cfg.anonKey}`
      },
      body: JSON.stringify({
        query: trimmed,
        match_count: params.matchCount ?? 10,
        min_similarity: params.minSimilarity ?? 0.35,
        language: params.language || null,
        region: params.region || null,
        category: params.category || null
      }),
      signal: controller.signal
    });
    clearTimeout(timer);

    if (!res.ok) {
      return { available: false, matches: [] };
    }

    const data = await res.json();
    return {
      available: true,
      embeddingModel: data?.embedding_model,
      matches: Array.isArray(data?.matches) ? data.matches : []
    };
  } catch {
    return { available: false, matches: [] };
  }
}
