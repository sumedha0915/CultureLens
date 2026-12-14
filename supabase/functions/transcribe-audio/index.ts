import {
  CORS_HEADERS,
  jsonResponse,
  createServiceClient,
  getAuthenticatedUser,
  checkRateLimit,
  fetchWithTimeoutAndRetry,
} from "../_shared/security.ts";

// Official Sarvam Saaras v4 BCP-47 language codes + "unknown" for auto-detection
const SAARAS_V4_LANGUAGES = new Set([
  "unknown",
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

const SYNC_DURATION_LIMIT_SECONDS = 30;
const ALLOWED_AUDIO_MIMES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/aac",
]);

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
  if (!checkRateLimit(`asr:${user.id}`, 12, 60_000)) {
    return jsonResponse({ error: "Rate limit exceeded for transcription" }, 429);
  }

  const sarvamKey = Deno.env.get("SARVAM_API_KEY");
  if (!sarvamKey) {
    return jsonResponse({ error: "SARVAM_API_KEY is not configured in Supabase secrets" }, 503);
  }

  const service = createServiceClient();
  const model = Deno.env.get("SARVAM_ASR_MODEL") || "saaras:v4";

  try {
    const body = await req.json();
    const action = body?.action || "transcribe";

    // Handle job status polling for asynchronous >30s recordings
    if (action === "status") {
      const jobId = String(body?.job_id || "");
      const { data: job } = await service
        .from("ai_processing_jobs")
        .select("*")
        .eq("id", jobId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (!job) {
        return jsonResponse({ error: "Transcription job not found" }, 404);
      }

      if (job.status === "processing" && job.provider_job_id) {
        const pollRes = await fetchWithTimeoutAndRetry(
          `https://api.sarvam.ai/speech-to-text/job/v1/${encodeURIComponent(job.provider_job_id)}/status`,
          { headers: { "api-subscription-key": sarvamKey } },
          15_000,
          1
        );
        if (pollRes.ok) {
          const pollData = await pollRes.json();
          const state = String(pollData?.job_state || "").toLowerCase();
          if (state === "completed" && pollData?.transcript) {
            await service
              .from("ai_processing_jobs")
              .update({ status: "completed", updated_at: new Date().toISOString() })
              .eq("id", job.id);
            await service
              .from("transcripts")
              .update({
                raw_transcript: pollData.transcript,
                transcript_text: pollData.transcript,
                detected_language: pollData.language_code || null,
                processing_status: "transcribed",
                updated_at: new Date().toISOString(),
              })
              .eq("audio_asset_id", job.source_record_id);
          } else if (state === "failed") {
            await service
              .from("ai_processing_jobs")
              .update({
                status: "failed",
                error_message: pollData?.error_message || "Batch ASR job failed",
                updated_at: new Date().toISOString(),
              })
              .eq("id", job.id);
          }
        }
      }

      const { data: refreshed } = await service
        .from("ai_processing_jobs")
        .select("*, transcripts(*)")
        .eq("id", jobId)
        .maybeSingle();

      return jsonResponse({ job: refreshed || job });
    }

    const audioAssetId = String(body?.audio_asset_id || "").trim();
    const languageCode = String(body?.language_code || "unknown").trim();

    if (!audioAssetId) {
      return jsonResponse({ error: "audio_asset_id is required" }, 400);
    }
    if (!SAARAS_V4_LANGUAGES.has(languageCode)) {
      return jsonResponse({ error: `Unsupported Saaras v4 language_code: ${languageCode}` }, 400);
    }

    const { data: asset } = await service
      .from("audio_assets")
      .select("*")
      .eq("id", audioAssetId)
      .maybeSingle();

    if (!asset || asset.contributor_id !== user.id) {
      return jsonResponse({ error: "Audio asset not found or access denied" }, 403);
    }
    if (!asset.consent_granted) {
      return jsonResponse({ error: "Explicit contributor consent is required prior to processing" }, 400);
    }
    if (!ALLOWED_AUDIO_MIMES.has(asset.mime_type)) {
      return jsonResponse({ error: `Unsupported audio MIME type: ${asset.mime_type}` }, 400);
    }

    // Prevent duplicate transcription jobs for the same audio + language
    const idempotencyKey = `asr:${audioAssetId}:${languageCode}:${model}`;
    const { data: existingJob } = await service
      .from("ai_processing_jobs")
      .select("*")
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();

    if (existingJob && (existingJob.status === "processing" || existingJob.status === "completed")) {
      const { data: existingTranscript } = await service
        .from("transcripts")
        .select("*")
        .eq("audio_asset_id", audioAssetId)
        .maybeSingle();
      return jsonResponse({ job: existingJob, transcript: existingTranscript, deduplicated: true });
    }

    // Ensure transcript row exists in 'queued' state
    const { data: transcriptRow, error: trErr } = await service
      .from("transcripts")
      .insert({
        contribution_id: asset.contribution_id,
        audio_asset_id: asset.id,
        contributor_id: user.id,
        language_code: languageCode,
        provider: "sarvam",
        model,
        processing_status: "queued",
      })
      .select()
      .single();

    if (trErr) {
      return jsonResponse({ error: `Failed to initialize transcript record: ${trErr.message}` }, 500);
    }

    const durationSec = Number(asset.duration_seconds || 0);
    const { data: jobRow } = await service
      .from("ai_processing_jobs")
      .upsert({
        user_id: user.id,
        job_type: durationSec > SYNC_DURATION_LIMIT_SECONDS ? "asr_batch" : "asr_sync",
        source_record_id: asset.id,
        idempotency_key: idempotencyKey,
        status: "processing",
      })
      .select()
      .single();

    // Enforce Sarvam 30s synchronous REST limit strictly
    if (durationSec > SYNC_DURATION_LIMIT_SECONDS) {
      const { data: signed } = await service.storage
        .from(asset.storage_bucket)
        .createSignedUrl(asset.storage_path, 900);

      let providerJobId: string | null = null;
      if (signed?.signedUrl) {
        const batchRes = await fetchWithTimeoutAndRetry(
          "https://api.sarvam.ai/speech-to-text/job/v1",
          {
            method: "POST",
            headers: {
              "api-subscription-key": sarvamKey,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              job_parameters: {
                model,
                language_code: languageCode,
              },
              file_urls: [signed.signedUrl],
            }),
          },
          20_000,
          1
        );
        if (batchRes.ok) {
          const batchPayload = await batchRes.json();
          providerJobId = batchPayload?.job_id || null;
        }
      }

      await service
        .from("ai_processing_jobs")
        .update({ provider_job_id: providerJobId, status: "processing" })
        .eq("id", jobRow.id);
      await service
        .from("transcripts")
        .update({ processing_status: "processing" })
        .eq("id", transcriptRow.id);

      return jsonResponse({
        mode: "async_batch",
        message: "Recording exceeds 30s REST limit; queued via Sarvam Batch API",
        job: { ...jobRow, provider_job_id: providerJobId },
        transcript: { ...transcriptRow, processing_status: "processing" },
      }, 202);
    }

    // Synchronous REST <= 30s
    const { data: fileBlob, error: dlErr } = await service.storage
      .from(asset.storage_bucket)
      .download(asset.storage_path);

    if (dlErr || !fileBlob) {
      await service
        .from("transcripts")
        .update({ processing_status: "failed", error_metadata: { message: dlErr?.message || "Storage read failed" } })
        .eq("id", transcriptRow.id);
      return jsonResponse({ error: "Failed to download uploaded audio for transcription" }, 500);
    }

    const form = new FormData();
    form.append("file", fileBlob, asset.original_filename);
    form.append("model", model);
    form.append("language_code", languageCode);

    const asrRes = await fetchWithTimeoutAndRetry(
      "https://api.sarvam.ai/speech-to-text",
      {
        method: "POST",
        headers: { "api-subscription-key": sarvamKey },
        body: form,
      },
      25_000,
      2
    );

    if (!asrRes.ok) {
      const errBody = await asrRes.text();
      await service
        .from("transcripts")
        .update({ processing_status: "failed", error_metadata: { status: asrRes.status, detail: errBody.slice(0, 300) } })
        .eq("id", transcriptRow.id);
      await service
        .from("ai_processing_jobs")
        .update({ status: "failed", error_message: `Sarvam HTTP ${asrRes.status}` })
        .eq("id", jobRow.id);
      return jsonResponse({ error: `Sarvam Saaras v4 failed with HTTP ${asrRes.status}` }, 502);
    }

    const asrData = await asrRes.json();
    const transcriptText = String(asrData?.transcript || "").trim();
    const detectedLanguage = asrData?.language_code || languageCode;

    const { data: finalTranscript } = await service
      .from("transcripts")
      .update({
        raw_transcript: transcriptText,
        transcript_text: transcriptText,
        detected_language: detectedLanguage,
        processing_status: "transcribed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", transcriptRow.id)
      .select()
      .single();

    await service
      .from("ai_processing_jobs")
      .update({ status: "completed", updated_at: new Date().toISOString() })
      .eq("id", jobRow.id);

    return jsonResponse({
      mode: "sync",
      model,
      transcript: finalTranscript,
      job: { ...jobRow, status: "completed" },
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : "ASR processing error" }, 500);
  }
});
