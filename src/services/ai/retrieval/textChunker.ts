import { CulturalChunk } from '../../../types/ai';

export interface ChunkerConfig {
  targetTokens?: number; // 500-800 recommended
  overlapTokens?: number; // 80-120 recommended
}

/**
 * Estimates tokens conservatively across Latin and Indic Unicode scripts
 * (Indic scripts average fewer words per token due to conjuncts/matras).
 */
export function estimateTokenCount(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const wordCount = trimmed.split(/\s+/).length;
  const hasIndic = /[\u0900-\u0D7F]/.test(trimmed);
  return Math.max(1, Math.round(wordCount * (hasIndic ? 1.85 : 1.3)));
}

/**
 * Splits normalized Unicode text cleanly at sentence/clause boundaries (`।`, `.`, `!`, `?`)
 * with overlapping context windows safe for multilingual & Indic scripts.
 */
export function chunkTextWithOverlap(
  traditionId: string,
  sourceId: string,
  languageCode: string,
  text: string,
  config: ChunkerConfig = {}
): CulturalChunk[] {
  const targetTokens = Math.min(800, Math.max(120, config.targetTokens ?? 550));
  const overlapTokens = Math.min(200, Math.max(20, config.overlapTokens ?? 90));

  const normalized = text.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').trim();
  if (!normalized) return [];

  // Split safely on sentence endings including Devanagari danda (।) & newlines
  const units = normalized
    .split(/(?<=[।.!?\n])\s+/)
    .map((u) => u.trim())
    .filter(Boolean);

  const chunks: CulturalChunk[] = [];
  let currentUnits: string[] = [];
  let currentTokens = 0;

  const pushChunk = (idx: number, content: string) => {
    const clean = content.trim();
    if (!clean) return;
    let hash = 2166136261;
    const hashInput = `${traditionId}|${idx}|${clean}`;
    for (let i = 0; i < hashInput.length; i++) {
      hash ^= hashInput.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    chunks.push({
      traditionId,
      sourceId,
      chunkIndex: idx,
      chunkText: clean,
      tokenEstimate: estimateTokenCount(clean),
      languageCode,
      contentHash: '0x' + (hash >>> 0).toString(16).padStart(8, '0')
    });
  };

  for (const unit of units) {
    const unitTokens = estimateTokenCount(unit);
    if (currentTokens + unitTokens > targetTokens && currentUnits.length > 0) {
      pushChunk(chunks.length, currentUnits.join(' '));

      // Keep trailing overlap units up to overlapTokens
      const overlapSlice: string[] = [];
      let overlapSum = 0;
      for (let i = currentUnits.length - 1; i >= 0; i--) {
        const t = estimateTokenCount(currentUnits[i]);
        if (overlapSum + t > overlapTokens) break;
        overlapSlice.unshift(currentUnits[i]);
        overlapSum += t;
      }
      currentUnits = [...overlapSlice, unit];
      currentTokens = overlapSum + unitTokens;
    } else {
      currentUnits.push(unit);
      currentTokens += unitTokens;
    }
  }

  if (currentUnits.length > 0) {
    pushChunk(chunks.length, currentUnits.join(' '));
  }

  return chunks;
}
