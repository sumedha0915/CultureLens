import {
  CORS_HEADERS,
  jsonResponse,
  createServiceClient,
  getAuthenticatedUser,
  isModeratorUser,
  sha256Hex,
  generateEmbeddingVector,
} from "../_shared/security.ts";

function chunkNormalizedText(text: string, targetWords = 450, overlapWords = 80): string[] {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return [];
  const words = normalized.split(" ");
  if (words.length <= targetWords) return [normalized];

  const chunks: string[] = [];
  const step = Math.max(100, targetWords - overlapWords);
  for (let start = 0; start < words.length; start += step) {
    const slice = words.slice(start, start + targetWords).join(" ").trim();
    if (slice) chunks.push(slice);
    if (start + targetWords >= words.length) break;
  }
  return chunks;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const { user, error: authErr } = await getAuthenticatedUser(req);
  if (!user) {
    return jsonResponse({ error: authErr || "Authentication required" }, 401);
  }

  const service = createServiceClient();
  const isMod = await isModeratorUser(service, user.id);
  if (!isMod) {
    return jsonResponse({ error: "Moderator authorization required for indexing" }, 403);
  }

  try {
    const body = await req.json();
    const traditionId = String(body?.tradition_id || "").trim();
    const action = body?.action === "deindex" ? "deindex" : "index";

    if (!traditionId) {
      return jsonResponse({ error: "tradition_id is required" }, 400);
    }

    if (action === "deindex") {
      await service
        .from("content_chunks")
        .delete()
        .eq("tradition_id", traditionId);

      await service.from("ai_processing_jobs").insert({
        user_id: user.id,
        job_type: "deindex",
        source_record_id: traditionId,
        idempotency_key: `deindex:${traditionId}:${Date.now()}`,
        status: "completed",
      });

      return jsonResponse({ status: "deindexed", tradition_id: traditionId });
    }

    const { data: tradition } = await service
      .from("traditions")
      .select("*")
      .eq("id", traditionId)
      .maybeSingle();

    if (!tradition) {
      return jsonResponse({ error: "Tradition not found" }, 404);
    }

    // Refuse indexing unapproved/unpublished or non-public restricted records into public chunks
    if (tradition.publication_status !== "published") {
      return jsonResponse(
        { error: `Cannot index tradition with status '${tradition.publication_status}'` },
        400
      );
    }

    const { data: linkedSources } = await service
      .from("tradition_sources")
      .select("source_id, relationship_type")
      .eq("tradition_id", traditionId)
      .eq("review_status", "verified")
      .limit(1);

    const primarySourceId = linkedSources?.[0]?.source_id || null;

    const fullDoc = [
      `Tradition: ${tradition.name} (${tradition.category})`,
      `Location: ${tradition.place_name}, ${tradition.state} (${tradition.region} India)`,
      `Dates: ${tradition.dates}`,
      `Description: ${tradition.description}`,
      `Folk Narrative: ${tradition.folk_story}`,
      `Ritual Significance: ${tradition.ritual_significance}`,
      `Historical Context: ${tradition.historical_importance}`,
      Array.isArray(tradition.etiquette) && tradition.etiquette.length > 0
        ? `Visitor Etiquette: ${tradition.etiquette.join("; ")}`
        : "",
      Array.isArray(tradition.regional_phrases) && tradition.regional_phrases.length > 0
        ? `Regional Phrases: ${tradition.regional_phrases
            .map((p: { phrase: string; pronunciation: string; translation: string }) =>
              `${p.phrase} (${p.pronunciation}) - ${p.translation}`
            )
            .join("; ")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    const chunks = chunkNormalizedText(fullDoc, 450, 80);
    let embeddedCount = 0;
    let skippedCount = 0;

    for (let i = 0; i < chunks.length; i++) {
      const chunkText = chunks[i];
      const contentHash = await sha256Hex(`${traditionId}|${i}|${chunkText}`);

      // Idempotent check: skip re-embedding if chunk hash + model already exist
      const { data: existingChunk } = await service
        .from("content_chunks")
        .select("id")
        .eq("tradition_id", traditionId)
        .eq("chunk_index", i)
        .eq("content_hash", contentHash)
        .maybeSingle();

      if (existingChunk?.id) {
        const expectedModel = Deno.env.get("EMBEDDING_MODEL") || "BAAI/bge-m3";
        const { data: existingEmb } = await service
          .from("content_embeddings")
          .select("id")
          .eq("chunk_id", existingChunk.id)
          .eq("embedding_model", expectedModel)
          .maybeSingle();
        if (existingEmb?.id) {
          skippedCount++;
          continue;
        }
      }

      const { data: chunkRow } = await service
        .from("content_chunks")
        .upsert(
          {
            tradition_id: traditionId,
            source_id: primarySourceId,
            chunk_index: i,
            chunk_text: chunkText,
            token_estimate: Math.round(chunkText.split(/\s+/).length * 1.3),
            language_code: tradition.primary_language || "en-IN",
            verification_status: tradition.publication_status,
            visibility: tradition.visibility || "PUBLIC",
            content_hash: contentHash,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "tradition_id,chunk_index,content_hash" }
        )
        .select()
        .single();

      const { vector, model, version } = await generateEmbeddingVector(chunkText);
      await service.from("content_embeddings").upsert(
        {
          chunk_id: chunkRow.id,
          embedding: `[${vector.join(",")}]`,
          embedding_model: model,
          embedding_version: version,
        },
        { onConflict: "chunk_id,embedding_model,embedding_version" }
      );
      embeddedCount++;
    }

    // Remove obsolete higher chunk indexes if text shrank
    await service
      .from("content_chunks")
      .delete()
      .eq("tradition_id", traditionId)
      .gte("chunk_index", chunks.length);

    await service.from("ai_processing_jobs").upsert({
      user_id: user.id,
      job_type: "index_embeddings",
      source_record_id: traditionId,
      idempotency_key: `index:${traditionId}:${chunks.length}:${embeddedCount}`,
      status: "completed",
    });

    return jsonResponse({
      tradition_id: traditionId,
      chunks_total: chunks.length,
      embedded: embeddedCount,
      unchanged_skipped: skippedCount,
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : "Indexing failed" }, 500);
  }
});
