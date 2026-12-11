import { Festival } from '../../../types';
import { CulturalChunk } from '../../../types/ai';
import { chunkTextWithOverlap, ChunkerConfig } from './textChunker';

export interface NormalizedCulturalDocument {
  traditionId: string;
  sourceId: string;
  title: string;
  region: string;
  state: string;
  category: string;
  languageCode: string;
  verificationStatus: 'published' | 'unpublished';
  normalizedText: string;
}

/**
 * Normalizes ONLY verified & eligible Festival records for public RAG indexing.
 * Unverified / pending / rejected records are explicitly excluded.
 */
export function normalizeEligibleFestivalDocuments(
  festivals: Festival[]
): NormalizedCulturalDocument[] {
  return festivals
    .filter((f) => f.verified === true)
    .map((f) => {
      const phrasesText = (f.culturalContext?.regionalPhrases || [])
        .map((p) => `"${p.phrase}" (${p.pronunciation}): ${p.translation}`)
        .join('; ');
      const etiquetteText = (f.culturalContext?.etiquette || []).join('; ');

      const normalizedText = [
        `Tradition: ${f.name}. Category: ${f.category}.`,
        `Location: ${f.location.place}, ${f.state}, ${f.region} India.`,
        `Dates & Timing: ${f.dates}.`,
        `Overview: ${f.description}`,
        `Folk Narrative: ${f.culturalContext?.folkStory || ''}`,
        `Ritual Practices: ${f.culturalContext?.ritualSignificance || ''}`,
        `Historical Context: ${f.culturalContext?.historicalImportance || ''}`,
        etiquetteText ? `Visitor Etiquette: ${etiquetteText}.` : '',
        phrasesText ? `Regional Lexicon & Terms: ${phrasesText}.` : ''
      ]
        .filter(Boolean)
        .join('\n');

      return {
        traditionId: f.id,
        sourceId: `CL-${f.id}`,
        title: f.name,
        region: f.region,
        state: f.state,
        category: f.category,
        languageCode: 'en-IN',
        verificationStatus: 'published',
        normalizedText
      };
    });
}

export function buildVerifiedCulturalChunks(
  festivals: Festival[],
  config?: ChunkerConfig
): CulturalChunk[] {
  const docs = normalizeEligibleFestivalDocuments(festivals);
  return docs.flatMap((doc) =>
    chunkTextWithOverlap(doc.traditionId, doc.sourceId, doc.languageCode, doc.normalizedText, config)
  );
}
