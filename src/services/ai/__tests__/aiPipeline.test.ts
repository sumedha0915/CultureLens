import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mockFestivals } from '../../../data/mockData';
import { Festival } from '../../../types';
import {
  chunkTextWithOverlap,
  estimateTokenCount
} from '../retrieval/textChunker';
import { normalizeEligibleFestivalDocuments } from '../retrieval/documentProcessor';
import { fuseBM25AndVectorResults } from '../retrieval/hybridSearch';
import {
  queryCulturalRAG,
  validateCitationsAgainstRetrieved
} from '../retrieval/contextBuilder';
import {
  validateAudioFile,
  isSupportedAsrLanguage
} from '../transcription/asrService';
import {
  extractGlossaryTermsPresent,
  translateCulturalContent
} from '../translation/translationService';
import { speakWithSarvamBulbulV4 } from '../../../utils/sarvamVoice';
import { rankFestivalsBySearch, encodeGeohash, calculateHaversineKm } from '../../../utils/algorithms';

describe('CultureLens AI Upgrade Suite (Mocked Providers + Deterministic Core)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. Geospatial & BM25 Preservation', () => {
    it('preserves Haversine distance, Geohash encoding, and BM25 rankFestivalsBySearch', () => {
      expect(calculateHaversineKm(26.1445, 91.7362, 26.1445, 91.7362)).toBe(0);
      expect(encodeGeohash(26.1445, 91.7362, 6)).toHaveLength(6);

      const results = rankFestivalsBySearch(mockFestivals, 'tribal dance festivals in Rajasthan');
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].bm25Score).toBeGreaterThan(0);
    });
  });

  describe('2. Indic Text Chunking & Eligible Document Normalization', () => {
    it('chunks Indic & English text cleanly with overlap and estimates higher tokens for Indic script', () => {
      const hindiText = Array.from({ length: 45 }, (_, i) => `यह बिहू पर्व का पारंपरिक गीत संख्या ${i + 1} है।`).join(' ');
      expect(estimateTokenCount('बिहू उत्सव')).toBeGreaterThan(2);

      const chunks = chunkTextWithOverlap('1', 'CL-1', 'hi-IN', hindiText, {
        targetTokens: 150,
        overlapTokens: 30
      });
      expect(chunks.length).toBeGreaterThan(1);
      expect(chunks[0].contentHash).toMatch(/^0x[0-9a-f]{8}$/);
      expect(chunks[0].languageCode).toBe('hi-IN');
    });

    it('excludes unverified drafts from public RAG knowledge indexing', () => {
      const unverifiedDraft: Festival = {
        ...mockFestivals[0],
        id: 'draft-999',
        name: 'Unverified Draft Tradition',
        verified: false
      };
      const docs = normalizeEligibleFestivalDocuments([unverifiedDraft, mockFestivals[0]]);
      expect(docs.map((d) => d.traditionId)).not.toContain('draft-999');
      expect(docs.map((d) => d.traditionId)).toContain(mockFestivals[0].id);
    });
  });

  describe('3. Hybrid Search RRF Fusion & Citation Validation', () => {
    it('combines BM25 ranking with pgvector semantic results via RRF without leaking unverified entries', () => {
      const bihu = mockFestivals.find((f) => f.name.toLowerCase().includes('bihu')) || mockFestivals[0];
      const wangala = mockFestivals.find((f) => f.name.toLowerCase().includes('wangala')) || mockFestivals[1];

      const fused = fuseBM25AndVectorResults(
        mockFestivals,
        'harvest agrarian celebration',
        [
          {
            chunk_id: 'c1',
            tradition_id: wangala.id,
            source_id: null,
            chunk_text: 'Wangala 100 Drums post-harvest festival in Meghalaya',
            language_code: 'en-IN',
            similarity: 0.89,
            tradition_name: wangala.name,
            region: wangala.region,
            state: wangala.state,
            category: wangala.category,
            embedding_model: 'BAAI/bge-m3'
          },
          {
            chunk_id: 'c2',
            tradition_id: bihu.id,
            source_id: null,
            chunk_text: 'Bohag Bihu Assamese agrarian new year',
            language_code: 'en-IN',
            similarity: 0.82,
            tradition_name: bihu.name,
            region: bihu.region,
            state: bihu.state,
            category: bihu.category,
            embedding_model: 'BAAI/bge-m3'
          }
        ]
      );

      expect(fused.length).toBeGreaterThan(0);
      expect(fused[0].retrievalMode).toBe('hybrid_rrf');
      expect(fused.some((f) => f.festival.id === wangala.id && f.vectorSimilarity === 0.89)).toBe(true);
    });

    it('strips fabricated source_ids not grounded in retrieved records', () => {
      const filtered = validateCitationsAgainstRetrieved(
        [
          { source_id: 'CL-1', tradition_id: '1', title: 'Verified Bihu', source_type: 'verified_record' },
          { source_id: 'FAKE-999', tradition_id: 'nonexistent', title: 'Invented Source', source_type: 'verified_record' }
        ],
        new Set(['1'])
      );
      expect(filtered).toHaveLength(1);
      expect(filtered[0].source_id).toBe('CL-1');
    });

    it('returns insufficient_evidence for out-of-scope non-Indian queries', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Offline')));
      const res = await queryCulturalRAG({
        question: 'Tell me about Oktoberfest and Eiffel Tower',
        festivals: mockFestivals,
        focusedFestival: mockFestivals[0]
      });
      expect(res.evidence_status).toBe('insufficient_evidence');
      expect(res.sources).toHaveLength(0);
    });
  });

  describe('4. Audio Validation (Sarvam Saaras v4) & Translation (Sarvam Translate v1)', () => {
    it('rejects non-audio MIME types and checks supported BCP-47 language codes', async () => {
      const fakePdf = new File(['%PDF-1.4'], 'notes.pdf', { type: 'application/pdf' });
      const res = await validateAudioFile(fakePdf);
      expect(res.valid).toBe(false);
      expect(res.error).toContain('Unsupported audio type');

      expect(isSupportedAsrLanguage('hi-IN')).toBe(true);
      expect(isSupportedAsrLanguage('unknown')).toBe(true);
      expect(isSupportedAsrLanguage('xx-XX')).toBe(false);
    });

    it('preserves cultural glossary terms and rejects unsupported translation target codes', async () => {
      const present = extractGlossaryTermsPresent(
        'During Bohag Bihu, elders play Pepa and wear Gamosa.',
        ['Bohag Bihu', 'Pepa', 'Gamosa', 'Hornbill']
      );
      expect(present).toEqual(['Bohag Bihu', 'Pepa', 'Gamosa']);

      await expect(
        translateCulturalContent({
          recordId: '1',
          recordType: 'tradition',
          sourceLanguageCode: 'en-IN',
          targetLanguageCode: 'klingon',
          inputText: 'Test'
        })
      ).rejects.toThrow(/Unsupported language pair/);
    });

    it('calls server-side translate-content Edge Function cleanly when mocked', async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          translation: {
            id: 'tr-1',
            original_record_id: '1',
            source_language: 'en-IN',
            target_language: 'hi-IN',
            original_content: 'Bihu celebrates the Assamese harvest.',
            translated_text: 'बिहू असम की फसल का उत्सव मनाता है।',
            glossary_terms_preserved: ['Bihu'],
            provider: 'sarvam',
            model: 'sarvam-translate:v1',
            is_machine_generated: true,
            review_status: 'translated'
          }
        })
      });
      vi.stubGlobal('fetch', fetchMock);

      const translated = await translateCulturalContent({
        recordId: '1',
        recordType: 'tradition',
        sourceLanguageCode: 'en-IN',
        targetLanguageCode: 'hi-IN',
        inputText: 'Bihu celebrates the Assamese harvest.',
        glossaryTerms: ['Bihu']
      });

      expect(translated.translatedText).toContain('बिहू');
      expect(translated.originalContent).toBe('Bihu celebrates the Assamese harvest.');
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('5. Voice Security & Bulbul V4 Flash Fallback', () => {
    it('routes TTS through Edge Function synthesize-speech and falls back safely when unavailable', async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: false,
        status: 503
      });
      vi.stubGlobal('fetch', fetchMock);

      const engine = await speakWithSarvamBulbulV4({
        text: 'Namaskar from CultureLens.',
        languageCode: 'en-IN'
      });

      expect(engine).toBe('browser-fallback');
      expect(String(fetchMock.mock.calls[0]?.[0] || '')).toContain('/functions/v1/synthesize-speech');
    });
  });
});
