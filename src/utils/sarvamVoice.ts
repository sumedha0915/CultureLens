import { getSupabaseClient, getSupabaseConfig } from './supabase/client';

export const SARVAM_BULBUL_MODEL = 'bulbul:v4-flash';

export interface SarvamSpeakOptions {
  text: string;
  languageCode?: string;
  speaker?: string;
  onStart?: (engine: 'bulbul-v4-flash' | 'browser-fallback') => void;
  onEnd?: () => void;
  onError?: (reason: string) => void;
}

let activeAudioEl: HTMLAudioElement | null = null;

export function stopSarvamVoice(): void {
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // Ignore audio teardown errors
    }
    activeAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function speakBrowserFallback(
  cleanText: string,
  languageCode: string,
  onStart?: (engine: 'bulbul-v4-flash' | 'browser-fallback') => void,
  onEnd?: () => void
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = languageCode;
  utterance.rate = 0.98;
  utterance.onstart = () => onStart?.('browser-fallback');
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  onStart?.('browser-fallback');
  window.speechSynthesis.speak(utterance);
}

async function playAudioSequence(
  audiosB64: string[],
  onStart?: () => void,
  onEnd?: () => void
): Promise<void> {
  if (audiosB64.length === 0) {
    onEnd?.();
    return;
  }
  onStart?.();
  for (let i = 0; i < audiosB64.length; i++) {
    const b64 = audiosB64[i];
    const mime = b64.startsWith('UklGR') ? 'audio/wav' : 'audio/mpeg';
    const audio = new Audio(`data:${mime};base64,${b64}`);
    activeAudioEl = audio;
    await new Promise<void>((resolve, reject) => {
      audio.onended = () => resolve();
      audio.onerror = () => reject(new Error('Audio segment playback failed'));
      audio.play().catch(reject);
    });
  }
  activeAudioEl = null;
  onEnd?.();
}

/**
 * Speaks text cleanly via the server-side Supabase Edge Function `synthesize-speech`
 * (`bulbul:v4-flash`) so SARVAM_API_KEY never touches browser code or localStorage.
 * Automatically falls back to Web Speech API if Edge TTS is offline or unconfigured.
 */
export async function speakWithSarvamBulbulV4({
  text,
  languageCode = 'en-IN',
  speaker,
  onStart,
  onEnd,
  onError
}: SarvamSpeakOptions): Promise<'bulbul-v4-flash' | 'browser-fallback'> {
  stopSarvamVoice();
  const cleanText = text.replace(/[*#_`~•]/g, '').replace(/\s+/g, ' ').trim();
  if (!cleanText) {
    onEnd?.();
    return 'browser-fallback';
  }

  try {
    const cfg = getSupabaseConfig();
    const supabase = getSupabaseClient();
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token || cfg.anonKey;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const response = await fetch(`${cfg.projectUrl}/functions/v1/synthesize-speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: cfg.anonKey,
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        text: cleanText,
        language_code: languageCode,
        speaker
      }),
      signal: controller.signal
    });
    clearTimeout(timer);

    if (!response.ok) {
      throw new Error(`Edge TTS HTTP ${response.status}`);
    }

    const data = await response.json();
    const audios: string[] = Array.isArray(data?.audios) ? data.audios : [];
    if (audios.length === 0) {
      throw new Error('Edge TTS returned empty audio segments');
    }

    await playAudioSequence(audios, () => onStart?.('bulbul-v4-flash'), onEnd);
    return 'bulbul-v4-flash';
  } catch (err: any) {
    onError?.(err?.message || 'Edge Bulbul V4 Flash unavailable; using Web Speech fallback');
    speakBrowserFallback(cleanText, languageCode, onStart, onEnd);
    return 'browser-fallback';
  }
}
