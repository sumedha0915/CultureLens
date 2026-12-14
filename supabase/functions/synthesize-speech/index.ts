import {
  CORS_HEADERS,
  jsonResponse,
  checkRateLimit,
  getCallerKey,
  fetchWithTimeoutAndRetry,
} from "../_shared/security.ts";

const SUPPORTED_TTS_LANGUAGES = new Set([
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
]);

const DEFAULT_SPEAKERS: Record<string, string> = {
  "en-IN": "simran_en_customer",
  "hi-IN": "kavya_hi_conversational",
  "bn-IN": "simran_en_customer",
  "gu-IN": "simran_en_customer",
  "ta-IN": "simran_en_customer",
  "te-IN": "simran_en_customer",
  "ml-IN": "simran_en_customer",
  "kn-IN": "simran_en_customer",
  "mr-IN": "simran_en_customer",
  "od-IN": "simran_en_customer",
  "pa-IN": "simran_en_customer",
};

function splitTextForBulbul(text: string, maxChars = 2400): string[] {
  const cleaned = text.replace(/[*#_`~•]/g, "").replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxChars) return [cleaned];

  const sentences = cleaned.split(/(?<=[।.!?])\s+/);
  const chunks: string[] = [];
  let current = "";
  for (const s of sentences) {
    if ((current + " " + s).trim().length > maxChars) {
      if (current.trim()) chunks.push(current.trim());
      current = s.slice(0, maxChars);
    } else {
      current = (current + " " + s).trim();
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const callerKey = getCallerKey(req);
  if (!checkRateLimit(`tts:${callerKey}`, 25, 60_000)) {
    return jsonResponse({ error: "Rate limit exceeded for speech synthesis" }, 429);
  }

  const sarvamKey = Deno.env.get("SARVAM_API_KEY");
  if (!sarvamKey) {
    return jsonResponse(
      {
        error: "SARVAM_API_KEY is not configured in Supabase secrets",
        fallback_recommended: true,
      },
      503
    );
  }

  try {
    const body = await req.json();
    const rawText = typeof body?.text === "string" ? body.text.trim() : "";
    const languageCode = typeof body?.language_code === "string" ? body.language_code : "en-IN";
    const model = Deno.env.get("SARVAM_TTS_MODEL") || "bulbul:v4-flash";

    if (!rawText) {
      return jsonResponse({ error: "text is required" }, 400);
    }
    if (!SUPPORTED_TTS_LANGUAGES.has(languageCode)) {
      return jsonResponse({ error: `Unsupported TTS language_code: ${languageCode}` }, 400);
    }

    const speaker =
      typeof body?.speaker === "string" && body.speaker.trim()
        ? body.speaker.trim()
        : DEFAULT_SPEAKERS[languageCode] || "simran_en_customer";
    const pace = typeof body?.pace === "number" ? Math.min(1.5, Math.max(0.6, body.pace)) : 0.98;

    const segments = splitTextForBulbul(rawText, 2400).slice(0, 4);
    const audios: string[] = [];

    for (const seg of segments) {
      const upstream = await fetchWithTimeoutAndRetry(
        "https://api.sarvam.ai/text-to-speech",
        {
          method: "POST",
          headers: {
            "api-subscription-key": sarvamKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: seg,
            language_code: languageCode,
            model,
            speaker,
            pace,
          }),
        },
        18_000,
        1
      );

      if (!upstream.ok) {
        return jsonResponse(
          { error: `Sarvam Bulbul TTS returned HTTP ${upstream.status}`, fallback_recommended: true },
          502
        );
      }

      const payload = await upstream.json();
      if (Array.isArray(payload?.audios) && payload.audios[0]) {
        audios.push(payload.audios[0]);
      }
    }

    if (audios.length === 0) {
      return jsonResponse({ error: "Empty audio payload", fallback_recommended: true }, 502);
    }

    return jsonResponse({
      provider: "sarvam",
      model,
      language_code: languageCode,
      speaker,
      segments_synthesized: audios.length,
      audios,
    });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : "Speech synthesis error", fallback_recommended: true },
      500
    );
  }
});
