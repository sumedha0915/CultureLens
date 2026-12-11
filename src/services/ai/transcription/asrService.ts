import {
  AudioTranscriptionResult,
  PrivacyVisibility,
  SUPPORTED_INDIC_LANGUAGES
} from '../../../types/ai';
import { getSupabaseClient, getSupabaseConfig } from '../../../utils/supabase/client';

export const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/aac'
]);

export const MAX_AUDIO_FILE_BYTES = 50 * 1024 * 1024; // 50 MB
export const SARVAM_SYNC_MAX_SECONDS = 30;

export interface AudioValidationResult {
  valid: boolean;
  error?: string;
  durationSeconds: number;
  requiresBatchApi: boolean;
}

/**
 * Validates audio MIME type, byte size, and measures actual playback duration cleanly
 * before uploading, enforcing Sarvam Saaras v4's 30s REST vs async Batch limit.
 */
export async function validateAudioFile(file: File): Promise<AudioValidationResult> {
  const mime = (file.type || '').toLowerCase();
  const extOk = /\.(mp3|wav|webm|ogg|m4a|mp4|aac)$/i.test(file.name);
  if (mime && !ALLOWED_AUDIO_MIME_TYPES.has(mime) && !extOk) {
    return {
      valid: false,
      error: `Unsupported audio type (${mime}). Use MP3, WAV, WebM, OGG, M4A, or AAC.`,
      durationSeconds: 0,
      requiresBatchApi: false
    };
  }

  if (file.size <= 0 || file.size > MAX_AUDIO_FILE_BYTES) {
    return {
      valid: false,
      error: `Audio file must be between 1 KB and 50 MB (received ${(file.size / 1024 / 1024).toFixed(1)} MB).`,
      durationSeconds: 0,
      requiresBatchApi: false
    };
  }

  const durationSeconds = await readAudioDurationSeconds(file);
  if (durationSeconds <= 0) {
    return {
      valid: true,
      durationSeconds: 15, // Conservative estimate if browser codec lacks metadata
      requiresBatchApi: false
    };
  }

  return {
    valid: true,
    durationSeconds: Number(durationSeconds.toFixed(2)),
    requiresBatchApi: durationSeconds > SARVAM_SYNC_MAX_SECONDS
  };
}

function readAudioDurationSeconds(file: File): Promise<number> {
  if (typeof Audio === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
    return Promise.resolve(0);
  }
  return new Promise((resolve) => {
    const objUrl = URL.createObjectURL(file);
    const audio = new Audio();
    const timer = window.setTimeout(() => {
      URL.revokeObjectURL(objUrl);
      resolve(0);
    }, 3000);

    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const d = Number.isFinite(audio.duration) ? audio.duration : 0;
      URL.revokeObjectURL(objUrl);
      resolve(d);
    };
    audio.onerror = () => {
      window.clearTimeout(timer);
      URL.revokeObjectURL(objUrl);
      resolve(0);
    };
    audio.src = objUrl;
  });
}

export function isSupportedAsrLanguage(code: string): boolean {
  if (code === 'unknown') return true;
  return SUPPORTED_INDIC_LANGUAGES.some((l) => l.code === code);
}

/**
 * Uploads audio to private Supabase Storage (`cultural-audio-private`), records an `audio_assets`
 * row with explicit consent/privacy settings, and invokes `transcribe-audio` (`saaras:v4`).
 */
export async function uploadAndTranscribeAudio(params: {
  file: File;
  languageCode: string;
  consentGranted: boolean;
  attributionPreference: 'named_contributor' | 'community_collective' | 'anonymous';
  reusePermission: 'archive_and_education' | 'non_commercial_share' | 'community_view_only';
  visibility: PrivacyVisibility;
}): Promise<AudioTranscriptionResult> {
  if (!params.consentGranted) {
    throw new Error('Explicit contributor recording consent is required before uploading audio.');
  }
  if (!isSupportedAsrLanguage(params.languageCode)) {
    throw new Error(`Unsupported ASR language code: ${params.languageCode}`);
  }

  const validation = await validateAudioFile(params.file);
  if (!validation.valid) {
    throw new Error(validation.error || 'Audio file validation failed.');
  }

  const supabase = getSupabaseClient();
  const cfg = getSupabaseConfig();
  const { data: sessionData } = await supabase.auth.getSession();
  const session = sessionData?.session;

  if (!session?.user?.id || !session.access_token) {
    throw new Error(
      'Authenticated Supabase session required to upload private audio and invoke Saaras v4.'
    );
  }

  const safeName = params.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${session.user.id}/${Date.now()}-${safeName}`;

  const { error: uploadErr } = await supabase.storage
    .from('cultural-audio-private')
    .upload(storagePath, params.file, {
      contentType: params.file.type || 'audio/wav',
      upsert: false
    });

  if (uploadErr) {
    throw new Error(`Storage upload failed: ${uploadErr.message}`);
  }

  const { data: asset, error: assetErr } = await supabase
    .from('audio_assets')
    .insert({
      contributor_id: session.user.id,
      storage_bucket: 'cultural-audio-private',
      storage_path: storagePath,
      original_filename: params.file.name,
      mime_type: params.file.type || 'audio/wav',
      file_size_bytes: params.file.size,
      duration_seconds: validation.durationSeconds,
      consent_granted: true,
      consent_reference: `UI-CONSENT-${new Date().toISOString()}`,
      attribution_preference: params.attributionPreference,
      reuse_permission: params.reusePermission,
      visibility: params.visibility
    })
    .select()
    .single();

  if (assetErr || !asset) {
    throw new Error(`Audio registry insert failed: ${assetErr?.message || 'unknown error'}`);
  }

  const asrRes = await fetch(`${cfg.projectUrl}/functions/v1/transcribe-audio`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: cfg.anonKey,
      Authorization: `Bearer ${session.access_token}`
    },
    body: JSON.stringify({
      action: 'transcribe',
      audio_asset_id: asset.id,
      language_code: params.languageCode
    })
  });

  const payload = await asrRes.json();
  if (!asrRes.ok) {
    throw new Error(payload?.error || `Saaras v4 transcription failed (HTTP ${asrRes.status})`);
  }

  return {
    audioAssetId: asset.id,
    transcriptId: payload?.transcript?.id || '',
    jobId: payload?.job?.id,
    provider: 'sarvam',
    model: 'saaras:v4',
    mode: validation.requiresBatchApi ? 'async_batch' : 'sync',
    languageCode: params.languageCode,
    detectedLanguage: payload?.transcript?.detected_language || null,
    rawTranscript: payload?.transcript?.raw_transcript || '',
    transcriptText: payload?.transcript?.transcript_text || '',
    durationSeconds: validation.durationSeconds,
    status: payload?.transcript?.processing_status || 'transcribed'
  };
}

export async function pollTranscriptionJobStatus(jobId: string): Promise<AudioTranscriptionResult | null> {
  const supabase = getSupabaseClient();
  const cfg = getSupabaseConfig();
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData?.session?.access_token;
  if (!token) return null;

  const res = await fetch(`${cfg.projectUrl}/functions/v1/transcribe-audio`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: cfg.anonKey,
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ action: 'status', job_id: jobId })
  });
  if (!res.ok) return null;
  const payload = await res.json();
  const tr = payload?.job?.transcripts?.[0] || payload?.job?.transcripts;
  if (!tr) return null;

  return {
    audioAssetId: tr.audio_asset_id,
    transcriptId: tr.id,
    jobId,
    provider: 'sarvam',
    model: 'saaras:v4',
    mode: 'async_batch',
    languageCode: tr.language_code,
    detectedLanguage: tr.detected_language,
    rawTranscript: tr.raw_transcript || '',
    transcriptText: tr.transcript_text || '',
    durationSeconds: 0,
    status: tr.processing_status
  };
}

export async function confirmEditedTranscript(params: {
  transcriptId: string;
  editedText: string;
}): Promise<boolean> {
  try {
    const supabase = getSupabaseClient();
    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData?.session?.user?.id;
    if (!uid || !params.transcriptId) return false;

    const { error } = await supabase
      .from('transcripts')
      .update({
        transcript_text: params.editedText.trim(),
        processing_status: 'confirmed',
        confirmed_by: uid,
        confirmed_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', params.transcriptId);

    return !error;
  } catch {
    return false;
  }
}
