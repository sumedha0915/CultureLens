import { useState, useEffect, useMemo } from 'react';
import { Festival } from '../types';
import { rankFestivalsBySearch } from '../utils/algorithms';
import {
  executeHybridCulturalSearch,
  HybridFestivalResult
} from '../services/ai/retrieval/hybridSearch';

export function useCulturalSearch(params: {
  festivals: Festival[];
  query: string;
  region?: string;
  category?: string;
}) {
  const { festivals, query, region, category } = params;

  // Immediate synchronous BM25 baseline so UI never flickers or blocks on typing
  const bm25Baseline = useMemo<HybridFestivalResult[]>(() => {
    return rankFestivalsBySearch(festivals, query).map((r) => ({
      ...r,
      vectorSimilarity: 0,
      hybridRrfScore: 0,
      retrievalMode: 'bm25_baseline' as const
    }));
  }, [festivals, query]);

  const [hybridState, setHybridState] = useState<{
    query: string;
    results: HybridFestivalResult[];
    mode: 'hybrid_rrf' | 'bm25_baseline';
    embeddingModel?: string;
  } | null>(null);
  const [isSearchingSemantic, setIsSearchingSemantic] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setHybridState(null);
      setIsSearchingSemantic(false);
      return;
    }

    let cancelled = false;
    const handle = window.setTimeout(async () => {
      setIsSearchingSemantic(true);
      try {
        const out = await executeHybridCulturalSearch({
          festivals,
          query: trimmed,
          region,
          category
        });
        if (!cancelled) {
          setHybridState({
            query: trimmed,
            results: out.results,
            mode: out.mode,
            embeddingModel: out.embeddingModel
          });
        }
      } finally {
        if (!cancelled) setIsSearchingSemantic(false);
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [festivals, query, region, category]);

  const activeResults =
    hybridState && hybridState.query === query.trim() ? hybridState.results : bm25Baseline;

  return {
    results: activeResults,
    retrievalMode:
      hybridState && hybridState.query === query.trim() ? hybridState.mode : 'bm25_baseline',
    embeddingModel: hybridState?.embeddingModel,
    isSearchingSemantic
  };
}
