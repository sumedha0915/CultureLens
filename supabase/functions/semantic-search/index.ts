import {
  CORS_HEADERS,
  jsonResponse,
  createServiceClient,
  checkRateLimit,
  getCallerKey,
  generateEmbeddingVector,
} from "../_shared/security.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const caller = getCallerKey(req);
  if (!checkRateLimit(`semantic:${caller}`, 30, 60_000)) {
    return jsonResponse({ error: "Rate limit exceeded for semantic search" }, 429);
  }

  try {
    const body = await req.json();
    const query = String(body?.query || "").trim();
    if (!query) {
      return jsonResponse({ error: "query is required" }, 400);
    }

    const matchCount = Math.min(25, Math.max(1, Number(body?.match_count || 10)));
    const minSimilarity = Math.min(0.95, Math.max(0.1, Number(body?.min_similarity ?? 0.35)));
    const filterLanguage = body?.language ? String(body.language) : null;
    const filterRegion = body?.region ? String(body.region) : null;
    const filterCategory = body?.category ? String(body.category) : null;

    const { vector, model, version } = await generateEmbeddingVector(query);
    const service = createServiceClient();

    const { data, error } = await service.rpc("match_cultural_chunks", {
      query_embedding: `[${vector.join(",")}]`,
      match_count: matchCount,
      min_similarity: minSimilarity,
      filter_language: filterLanguage,
      filter_region: filterRegion,
      filter_category: filterCategory,
      active_embedding_model: model,
    });

    if (error) {
      return jsonResponse({ error: `pgvector RPC failed: ${error.message}` }, 500);
    }

    return jsonResponse({
      query,
      embedding_model: model,
      embedding_version: version,
      count: Array.isArray(data) ? data.length : 0,
      matches: data || [],
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : "Semantic search error" }, 500);
  }
});
