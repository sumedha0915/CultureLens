import { describe, it, expect } from 'vitest';
import { mockFestivals } from '../../../data/mockData';
import { rankFestivalsBySearch } from '../../../utils/algorithms';
import { fuseBM25AndVectorResults } from '../retrieval/hybridSearch';
import { queryCulturalRAG } from '../retrieval/contextBuilder';
import queries from '../../../../research/evaluation/datasets/cultural_queries.json';
import ragCases from '../../../../research/evaluation/datasets/rag_eval_cases.json';
import asrTransFixtures from '../../../../research/evaluation/datasets/asr_translation_fixtures.json';
import {
  precisionAtK,
  recallAtK,
  reciprocalRank,
  ndcgAtK,
  wordErrorRate,
  charErrorRate
} from '../../../../research/evaluation/metrics.mjs';

describe('CultureLens Empirical Evaluation Benchmark (Local Catalog + Deterministic Metrics)', () => {
  it('computes BM25 baseline IR metrics (Precision@5, Recall@5, MRR, nDCG@10) across cultural_queries.json', () => {
    let p5Sum = 0;
    let r5Sum = 0;
    let mrrSum = 0;
    let ndcgSum = 0;

    for (const q of queries) {
      const relevant = new Set(q.relevant_names.map((n: string) => n.toLowerCase()));
      const bm25 = rankFestivalsBySearch(mockFestivals, q.query).map((r) => r.festival.name);
      p5Sum += precisionAtK(bm25, relevant, 5);
      r5Sum += recallAtK(bm25, relevant, 5);
      mrrSum += reciprocalRank(bm25, relevant);
      ndcgSum += ndcgAtK(bm25, relevant, 10);
    }

    const n = queries.length;
    const metrics = {
      queries: n,
      precisionAt5: Number((p5Sum / n).toFixed(3)),
      recallAt5: Number((r5Sum / n).toFixed(3)),
      mrr: Number((mrrSum / n).toFixed(3)),
      ndcgAt10: Number((ndcgSum / n).toFixed(3))
    };

    console.info('[EVAL][BM25 Baseline]', JSON.stringify(metrics));
    expect(metrics.mrr).toBeGreaterThan(0.5);
    expect(metrics.recallAt5).toBeGreaterThan(0.5);
  });

  it('verifies Hybrid RRF metric utility improves or matches BM25 Recall@5 when semantic candidates are supplied', () => {
    const q = queries[0];
    const relevant = new Set(q.relevant_names.map((n: string) => n.toLowerCase()));
    const targetFestivals = mockFestivals.filter((f) =>
      relevant.has(f.name.toLowerCase())
    );
    const mockSemanticCandidates = targetFestivals.map((f, idx) => ({
      chunk_id: `eval-chunk-${idx}`,
      tradition_id: f.id,
      source_id: null,
      chunk_text: f.description,
      language_code: 'en-IN',
      similarity: 0.9 - idx * 0.05,
      tradition_name: f.name,
      region: f.region,
      state: f.state,
      category: f.category,
      embedding_model: 'BAAI/bge-m3'
    }));

    const bm25Names = rankFestivalsBySearch(mockFestivals, q.query).map((r) => r.festival.name);
    const hybridNames = fuseBM25AndVectorResults(
      mockFestivals,
      q.query,
      mockSemanticCandidates
    ).map((r) => r.festival.name);

    const recallBm25 = recallAtK(bm25Names, relevant, 5);
    const recallHybrid = recallAtK(hybridNames, relevant, 5);
    expect(recallHybrid).toBeGreaterThanOrEqual(recallBm25);
    expect(recallHybrid).toBe(1);
  });

  it('computes real WER / CER metrics on ASR fixture and verifies cultural RAG insufficient_evidence boundary', async () => {
    const asrSample = asrTransFixtures.find((x: any) => x.id === 'asr-1') as any;
    const wer = wordErrorRate(asrSample.reference_transcript, asrSample.hypothesis_transcript);
    const cer = charErrorRate(asrSample.reference_transcript, asrSample.hypothesis_transcript);

    expect(wer).toBeGreaterThanOrEqual(0);
    expect(cer).toBeGreaterThanOrEqual(0);
    expect(cer).toBeLessThan(wer + 0.01);

    const oosCase = ragCases.find((c: any) => c.expected_evidence_status === 'insufficient_evidence');
    if (oosCase) {
      const res = await queryCulturalRAG({
        question: oosCase.question,
        festivals: mockFestivals
      });
      expect(res.evidence_status).toBe('insufficient_evidence');
      expect(res.sources).toHaveLength(0);
    }
  });
});
