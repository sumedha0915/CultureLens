export type EvidenceStatus =
  | 'evidence_sufficient'
  | 'partial_evidence'
  | 'conflicting_sources'
  | 'insufficient_evidence';

export interface ValidatedSourceRef {
  source_id: string;
  tradition_id: string;
  title: string;
  source_type: string;
}

export interface RAGResponse {
  answer: string;
  language: string;
  evidence_status: EvidenceStatus;
  sources: ValidatedSourceRef[];
  related_records: string[];
  mode: 'edge_rag' | 'grounded_local_archive';
}

export interface SupportedLanguageOption {
  code: string;
  label: string;
  nativeName: string;
  ttsSupported: boolean;
}

// Documented Sarvam Saaras v4 / Translate v1 BCP-47 language support catalog
export const SUPPORTED_INDIC_LANGUAGES: SupportedLanguageOption[] = [
  { code: 'en-IN', label: 'English (India)', nativeName: 'English', ttsSupported: true },
  { code: 'hi-IN', label: 'Hindi', nativeName: 'हिन्दी', ttsSupported: true },
  { code: 'bn-IN', label: 'Bengali', nativeName: 'বাংলা', ttsSupported: true },
  { code: 'gu-IN', label: 'Gujarati', nativeName: 'ગુજરાતી', ttsSupported: true },
  { code: 'mr-IN', label: 'Marathi', nativeName: 'मराठी', ttsSupported: true },
  { code: 'ta-IN', label: 'Tamil', nativeName: 'தமிழ்', ttsSupported: true },
  { code: 'te-IN', label: 'Telugu', nativeName: 'తెలుగు', ttsSupported: true },
  { code: 'kn-IN', label: 'Kannada', nativeName: 'ಕನ್ನಡ', ttsSupported: true },
  { code: 'ml-IN', label: 'Malayalam', nativeName: 'മലയാളം', ttsSupported: true },
  { code: 'pa-IN', label: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', ttsSupported: true },
  { code: 'od-IN', label: 'Odia', nativeName: 'ଓଡ଼ିଆ', ttsSupported: true },
  { code: 'as-IN', label: 'Assamese', nativeName: 'অসমীয়া', ttsSupported: false },
  { code: 'mni-IN', label: 'Manipuri (Meitei)', nativeName: 'ꯃꯩꯇꯩꯂꯣꯟ', ttsSupported: false },
  { code: 'ne-IN', label: 'Nepali', nativeName: 'नेपाली', ttsSupported: false },
  { code: 'kok-IN', label: 'Konkani', nativeName: 'कोंकणी', ttsSupported: false },
  { code: 'mai-IN', label: 'Maithili', nativeName: 'मैथिली', ttsSupported: false },
  { code: 'brx-IN', label: 'Bodo', nativeName: 'बड़ो', ttsSupported: false },
  { code: 'doi-IN', label: 'Dogri', nativeName: 'डोगरी', ttsSupported: false },
  { code: 'ks-IN', label: 'Kashmiri', nativeName: 'कॉशुर', ttsSupported: false },
  { code: 'sa-IN', label: 'Sanskrit', nativeName: 'संस्कृतम्', ttsSupported: false },
  { code: 'sat-IN', label: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', ttsSupported: false },
  { code: 'sd-IN', label: 'Sindhi', nativeName: 'سنڌي', ttsSupported: false },
  { code: 'ur-IN', label: 'Urdu', nativeName: 'اردو', ttsSupported: false }
];

export type TranscriptionProcessingStatus =
  | 'uploaded'
  | 'queued'
  | 'processing'
  | 'transcribed'
  | 'needs_correction'
  | 'confirmed'
  | 'failed';

export interface AudioTranscriptionResult {
  audioAssetId: string;
  transcriptId: string;
  jobId?: string;
  provider: 'sarvam';
  model: 'saaras:v4';
  mode: 'sync' | 'async_batch';
  languageCode: string;
  detectedLanguage?: string | null;
  rawTranscript: string;
  transcriptText: string;
  durationSeconds: number;
  status: TranscriptionProcessingStatus;
  errorMessage?: string;
}

export type TranslationReviewStatus =
  | 'pending'
  | 'translated'
  | 'needs_review'
  | 'approved'
  | 'rejected'
  | 'failed';

export interface TranslationResult {
  id?: string;
  originalRecordId: string;
  sourceLanguage: string;
  targetLanguage: string;
  originalContent: string;
  translatedText: string;
  preservedTerms: string[];
  provider: 'sarvam';
  model: 'sarvam-translate:v1';
  isMachineGenerated: boolean;
  reviewStatus: TranslationReviewStatus;
  cached?: boolean;
}

export type PrivacyVisibility = 'PUBLIC' | 'COMMUNITY_ONLY' | 'RESTRICTED';

export interface CulturalChunk {
  traditionId: string;
  sourceId: string;
  chunkIndex: number;
  chunkText: string;
  tokenEstimate: number;
  languageCode: string;
  contentHash: string;
}
