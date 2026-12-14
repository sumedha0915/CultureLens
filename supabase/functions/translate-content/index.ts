import {
  CORS_HEADERS,
  jsonResponse,
  createServiceClient,
  getAuthenticatedUser,
  checkRateLimit,
  getCallerKey,
  fetchWithTimeoutAndRetry,
} from "../_shared/security.ts";

// Official Sarvam Translate v1 language codes (22 Indian languages + English)
const SARVAM_TRANSLATE_LANGUAGES = new Set([
  "en-IN",
  "hi-IN",
  "bn-IN",
  "gu-IN",
  "kn-IN",
  "ml-IN",
  "mr-IN",
  "od-IN",
  "pa-IN",
  "ta-IN",
  "te-IN",
  "as-IN",
  "brx-IN",
  "doi-IN",
  "kok-IN",
  "ks-IN",
  "mai-IN",
  "mni-IN",
  "ne-IN",
  "sa-IN",
  "sat-IN",
  "sd-IN",
  "ur-IN",
]);

function chunkTextPreservingParagraphs(text: string, maxChars = 1900): string[] {
  if (text.length <= maxChars) return [text];
  const paragraphs = text.split(/\n\s*\n/);
  const chunks: string[] = [];
  let buffer = "";

  for (const para of paragraphs) {
    if (para.length > maxChars) {
      if (buffer) {
        chunks.push(buffer);
        buffer = "";
      }
      const sentences = para.split(/(?<=[।.!?])\s+/);
      let sBuf = "";
      for (const s of sentences) {
        if ((sBuf + " " + s).trim().length > maxChars) {
          if (sBuf) chunks.push(sBuf.trim());
          sBuf = s.slice(0, maxChars);
        } else {
          sBuf = (sBuf + " " + s).trim();
        }
      }
      if (sBuf) chunks.push(sBuf.trim());
    } else if ((buffer ? buffer + "\n\n" + para : para).length > maxChars) {
      if (buffer) chunks.push(buffer);
      buffer = para;
    } else {
      buffer = buffer ? `${buffer}\n\n${para}` : para;
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const { user } = await getAuthenticatedUser(req);
  const callerKey = getCallerKey(req, user?.id);
  if (!checkRateLimit(`translate:${callerKey}`, 20, 60_000)) {
    return jsonResponse({ error: "Rate limit exceeded for translation" }, 429);
  }

  const sarvamKey = Deno.env.get("SARVAM_API_KEY");
  if (!sarvamKey) {
    return jsonResponse({ error: "SARVAM_API_KEY is not configured in Supabase secrets" }, 503);
  }

  try {
    const body = await req.json();
    const recordId = String(body?.original_record_id || `ad-hoc-${Date.now()}`);
    const recordType = String(body?.original_record_type || "tradition");
    const sourceLang = String(body?.source_language_code || "en-IN");
    const targetLang = String(body?.target_language_code || "hi-IN");
    const inputText = String(body?.input || "").trim();
    const glossaryTerms: string[] = Array.isArray(body?.glossary_terms) ? body.glossary_terms : [];
    const model = Deno.env.get("SARVAM_TRANSLATION_MODEL") || "sarvam-translate:v1";

    if (!inputText) {
      return jsonResponse({ error: "input text is required" }, 400);
    }
    if (!SARVAM_TRANSLATE_LANGUAGES.has(sourceLang) || !SARVAM_TRANSLATE_LANGUAGES.has(targetLang)) {
      return jsonResponse({ error: `Unsupported translation language pair ${sourceLang} -> ${targetLang}` }, 400);
    }
    if (sourceLang === targetLang) {
      return jsonResponse({
        translated_text: inputText,
        source_language_code: sourceLang,
        target_language_code: targetLang,
        model,
        is_machine_generated: false,
      });
    }

    const service = createServiceClient();

    // Reuse cached approved/translated record if identical input already exists for this record + language pair
    if (body?.retry !== true && body?.original_record_id) {
      const { data: existing } = await service
        .from("translations")
        .select("*")
        .eq("original_record_id", recordId)
        .eq("source_language", sourceLang)
        .eq("target_language", targetLang)
        .in("review_status", ["approved", "translated"])
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existing?.translated_text && existing.original_content === inputText) {
        return jsonResponse({ translation: existing, cached: true });
      }
    }

    const { data: pendingRow } = await service
      .from("translations")
      .insert({
        original_record_id: recordId,
        original_record_type: recordType,
        source_language: sourceLang,
        target_language: targetLang,
        original_content: inputText,
        glossary_terms_preserved: glossaryTerms,
        provider: "sarvam",
        model,
        is_machine_generated: true,
        review_status: "pending",
        requested_by: user?.id || null,
      })
      .select()
      .single();

    // Respect Sarvam Translate v1 2,000-character limit per request
    const segments = chunkTextPreservingParagraphs(inputText, 1900);
    const translatedSegments: string[] = [];

    for (const seg of segments) {
      const res = await fetchWithTimeoutAndRetry(
        "https://api.sarvam.ai/translate",
        {
          method: "POST",
          headers: {
            "api-subscription-key": sarvamKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            input: seg,
            source_language_code: sourceLang,
            target_language_code: targetLang,
            model,
          }),
        },
        18_000,
        2
      );

      if (!res.ok) {
        if (pendingRow?.id) {
          await service
            .from("translations")
            .update({ review_status: "failed", updated_at: new Date().toISOString() })
            .eq("id", pendingRow.id);
        }
        return jsonResponse({ error: `Sarvam Translate returned HTTP ${res.status}`, retryable: true }, 502);
      }

      const data = await res.json();
      translatedSegments.push(String(data?.translated_text || ""));
    }

    const combined = translatedSegments.join("\n\n").trim();

    if (pendingRow?.id) {
      const { data: updated } = await service
        .from("translations")
        .update({
          translated_text: combined,
          review_status: "translated",
          updated_at: new Date().toISOString(),
        })
        .eq("id", pendingRow.id)
        .select()
        .single();

      return jsonResponse({ translation: updated });
    }

    return jsonResponse({
      translation: {
        original_record_id: recordId,
        source_language: sourceLang,
        target_language: targetLang,
        original_content: inputText,
        translated_text: combined,
        glossary_terms_preserved: glossaryTerms,
        provider: "sarvam",
        model,
        is_machine_generated: true,
        review_status: "translated",
      },
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : "Translation error" }, 500);
  }
});
