import { Festival } from '../../../types';
import {
  rankFestivalsBySearch,
  RankedFestivalResult,
  calculateHaversineKm
} from '../../../utils/algorithms';
import { querySemanticChunks, SemanticChunkMatch } from './embeddingService';

export interface HybridSearchConfig {
  rrfK?: number; // Standard RRF constant k=60
  bm25Weight?: number;
  vectorWeight?: number;
  exactBoostWeight?: number;
  minVectorSimilarity?: number;
}

export interface HybridFestivalResult extends RankedFestivalResult {
  vectorSimilarity: number;
  hybridRrfScore: number;
  retrievalMode: 'hybrid_rrf' | 'bm25_baseline';
  matchedExcerpt?: string;
}

const DEFAULT_CONFIG: Required<HybridSearchConfig> = {
  rrfK: 60,
  bm25Weight: 1.0,
  vectorWeight: 1.15,
  exactBoostWeight: 0.35,
  minVectorSimilarity: 0.35
};

/**
 * Pure synchronous Reciprocal Rank Fusion combiner (reusable in both browser & Vitest / evaluation).
 */
export function fuseBM25AndVectorResults(
  festivals: Festival[],
  query: string,
  vectorMatches: SemanticChunkMatch[],
  userLocation?: { lat: number; lng: number } | null,
  config: HybridSearchConfig = {}
): HybridFestivalResult[] {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const trimmed = query.trim().toLowerCase();

  // Reuse existing BM25 ranking without altering its scoring logic
  const bm25Ranked = rankFestivalsBySearch(festivals, query, userLocation);
  const bm25RankMap = new Map<string, { rank: number; item: RankedFestivalResult }>();
  bm25Ranked.forEach((item, idx) => {
    bm25RankMap.set(item.festival.id, { rank: idx + 1, item });
  });

  // Deduplicate vector chunks per tradition_id using highest similarity chunk
  const bestVectorByTradition = new Map<string, { rank: number; match: SemanticChunkMatch }>();
  const sortedVectors = [...vectorMatches]
    .filter((m) => m.similarity >= cfg.minVectorSimilarity)
    .sort((a, b) => b.similarity - a.similarity);

  let vecRank = 0;
  for (const m of sortedVectors) {
    if (!bestVectorByTradition.has(m.tradition_id)) {
      vecRank += 1;
      bestVectorByTradition.set(m.tradition_id, { rank: vecRank, match: m });
    }
  }

  const retrievalMode: 'hybrid_rrf' | 'bm25_baseline' =
    bestVectorByTradition.size > 0 ? 'hybrid_rrf' : 'bm25_baseline';

  const eligibleFestivals = festivals.filter((f) => f.verified === true);
  const candidateIds = new Set<string>([
    ...bm25RankMap.keys(),
    ...bestVectorByTradition.keys()
  ]);

  const fused: HybridFestivalResult[] = [];

  for (const fid of candidateIds) {
    const fest = eligibleFestivals.find((f) => f.id === fid) || festivals.find((f) => f.id === fid);
    if (!fest || !fest.verified) continue;

    const bmEntry = bm25RankMap.get(fid);
    const vecEntry = bestVectorByTradition.get(fid);

    const bmRrf = bmEntry ? cfg.bm25Weight / (cfg.rrfK + bmEntry.rank) : 0;
    const vecRrf = vecEntry ? cfg.vectorWeight / (cfg.rrfK + vecEntry.rank) : 0;

    // Exact festival name or regional phrase term boost
    const hasExactPhrase =
      trimmed.length > 0 &&
      (fest.name.toLowerCase().includes(trimmed) ||
        fest.state.toLowerCase().includes(trimmed) ||
        fest.culturalContext.regionalPhrases.some((p) =>
          p.phrase.toLowerCase().includes(trimmed)
        ));
    const exactBoost = hasExactPhrase ? cfg.exactBoostWeight / (cfg.rrfK + 1) : 0;

    let rrfTotal = bmRrf + vecRrf + exactBoost;
    if (userLocation) {
      const distKm = calculateHaversineKm(
        userLocation.lat,
        userLocation.lng,
        fest.location.lat,
        fest.location.lng
      );
      if (distKm <= 150) rrfTotal += 0.0025;
    }

    const hybridScore100 = Number(Math.min(100, rrfTotal * 3200).toFixed(1));

    fused.push({
      festival: fest,
      bm25Score: bmEntry?.item.bm25Score ?? 0,
      multiCriteriaScore:
        retrievalMode === 'hybrid_rrf'
          ? hybridScore100
          : bmEntry?.item.multiCriteriaScore ?? hybridScore100,
      matchedTerms: bmEntry?.item.matchedTerms ?? [],
      semanticMatches: bmEntry?.item.semanticMatches ?? (vecEntry ? ['pgvector'] : []),
      vectorSimilarity: vecEntry ? Number(vecEntry.match.similarity.toFixed(3)) : 0,
      hybridRrfScore: Number(rrfTotal.toFixed(5)),
      retrievalMode,
      matchedExcerpt: vecEntry?.match.chunk_text
    });
  }

  return fused.sort((a, b) => {
    if (retrievalMode === 'hybrid_rrf') {
      return b.hybridRrfScore - a.hybridRrfScore;
    }
    return b.multiCriteriaScore - a.multiCriteriaScore;
  });
}

/**
 * Full hybrid search orchestrator: executes BM25 + server-side pgvector RPC in parallel.
 */
export async function executeHybridCulturalSearch(params: {
  festivals: Festival[];
  query: string;
  region?: string;
  category?: string;
  language?: string;
  userLocation?: { lat: number; lng: number } | null;
  config?: HybridSearchConfig;
}): Promise<{
  results: HybridFestivalResult[];
  mode: 'hybrid_rrf' | 'bm25_baseline';
  embeddingModel?: string;
}> {
  if (!params.query.trim()) {
    const baseline = rankFestivalsBySearch(params.festivals, '', params.userLocation).map((r) => ({
      ...r,
      vectorSimilarity: 0,
      hybridRrfScore: 0,
      retrievalMode: 'bm25_baseline' as const
    }));
    return { results: baseline, mode: 'bm25_baseline' };
  }

  const semanticRes = await querySemanticChunks({
    query: params.query,
    region: params.region || undefined,
    category: params.category || undefined,
    language: params.language || undefined,
    minSimilarity: params.config?.minVectorSimilarity ?? 0.35
  });

  const fused = fuseBM25AndVectorResults(
    params.festivals,
    params.query,
    semanticRes.matches,
    params.userLocation,
    params.config
  );

  return {
    results: fused,
    mode: semanticRes.matches.length > 0 ? 'hybrid_rrf' : 'bm25_baseline',
    embeddingModel: semanticRes.embeddingModel
  };
}
