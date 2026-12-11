import { SUPPORTED_INDIC_LANGUAGES, TranslationResult } from '../../../types/ai';
import { getSupabaseClient, getSupabaseConfig } from '../../../utils/supabase/client';

/**
 * Protects regional cultural glossary tokens around translation by recording which key
 * heritage phrases/names appeared in the source so reviewers can inspect term preservation.
 */
export function extractGlossaryTermsPresent(
  text: string,
  candidateTerms: string[] = []
): string[] {
  const lower = text.toLowerCase();
  return Array.from(
    new Set(
      candidateTerms.filter(
        (term) => term.trim().length > 1 && lower.includes(term.toLowerCase())
      )
    )
  );
}

/**
 * Translates text via the secure Supabase Edge Function `translate-content`
 * using `sarvam-translate:v1`, never overwriting original cultural text.
 */
export async function translateCulturalContent(params: {
  recordId: string;
  recordType: 'tradition' | 'transcript' | 'rag_answer' | 'contribution';
  sourceLanguageCode: string;
  targetLanguageCode: string;
  inputText: string;
  glossaryTerms?: string[];
  retry?: boolean;
}): Promise<TranslationResult> {
  const sourceSupported = SUPPORTED_INDIC_LANGUAGES.some((l) => l.code === params.sourceLanguageCode);
  const targetSupported = SUPPORTED_INDIC_LANGUAGES.some((l) => l.code === params.targetLanguageCode);
  if (!sourceSupported || !targetSupported) {
    throw new Error(
      `Unsupported language pair: ${params.sourceLanguageCode} -> ${params.targetLanguageCode}`
    );
  }

  const trimmed = params.inputText.trim();
  if (!trimmed) {
    throw new Error('Cannot translate empty content');
  }

  const preservedTerms = extractGlossaryTermsPresent(trimmed, params.glossaryTerms);

  if (params.sourceLanguageCode === params.targetLanguageCode) {
    return {
      originalRecordId: params.recordId,
      sourceLanguage: params.sourceLanguageCode,
      targetLanguage: params.targetLanguageCode,
      originalContent: trimmed,
      translatedText: trimmed,
      preservedTerms,
      provider: 'sarvam',
      model: 'sarvam-translate:v1',
      isMachineGenerated: false,
      reviewStatus: 'approved'
    };
  }

  const cfg = getSupabaseConfig();
  const supabase = getSupabaseClient();
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData?.session?.access_token || cfg.anonKey;

  const res = await fetch(`${cfg.projectUrl}/functions/v1/translate-content`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: cfg.anonKey,
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      original_record_id: params.recordId,
      original_record_type: params.recordType,
      source_language_code: params.sourceLanguageCode,
      target_language_code: params.targetLanguageCode,
      input: trimmed,
      glossary_terms: preservedTerms,
      retry: params.retry === true
    })
  });

  const payload = await res.json();
  if (!res.ok) {
    throw new Error(payload?.error || `Translation service failed (HTTP ${res.status})`);
  }

  const row = payload?.translation || payload;
  return {
    id: row?.id,
    originalRecordId: row?.original_record_id || params.recordId,
    sourceLanguage: row?.source_language || params.sourceLanguageCode,
    targetLanguage: row?.target_language || params.targetLanguageCode,
    originalContent: row?.original_content || trimmed,
    translatedText: row?.translated_text || '',
    preservedTerms: Array.isArray(row?.glossary_terms_preserved)
      ? row.glossary_terms_preserved
      : preservedTerms,
    provider: 'sarvam',
    model: 'sarvam-translate:v1',
    isMachineGenerated: row?.is_machine_generated ?? true,
    reviewStatus: row?.review_status || 'translated',
    cached: Boolean(payload?.cached)
  };
}
