import fs from 'node:fs';
import path from 'node:path';

/**
 * CultureLens Scientific Evaluation Utilities (Pure ES Module):
 * - IR: Precision@k, Recall@k, MRR, nDCG@k
 * - ASR: Word Error Rate (WER), Character Error Rate (CER)
 */

export function precisionAtK(predicted, relevant, k = 5) {
  const top = predicted.slice(0, k);
  if (top.length === 0) return 0;
  const hits = top.filter((item) => relevant.has(item.toLowerCase())).length;
  return hits / k;
}

export function recallAtK(predicted, relevant, k = 5) {
  if (relevant.size === 0) return 0;
  const top = predicted.slice(0, k);
  const hits = top.filter((item) => relevant.has(item.toLowerCase())).length;
  return hits / relevant.size;
}

export function reciprocalRank(predicted, relevant) {
  for (let i = 0; i < predicted.length; i++) {
    if (relevant.has(predicted[i].toLowerCase())) {
      return 1 / (i + 1);
    }
  }
  return 0;
}

export function ndcgAtK(predicted, relevant, k = 10) {
  const top = predicted.slice(0, k);
  let dcg = 0;
  for (let i = 0; i < top.length; i++) {
    if (relevant.has(top[i].toLowerCase())) {
      dcg += 1 / Math.log2(i + 2);
    }
  }
  let idcg = 0;
  const idealHits = Math.min(relevant.size, k);
  for (let i = 0; i < idealHits; i++) {
    idcg += 1 / Math.log2(i + 2);
  }
  return idcg === 0 ? 0 : dcg / idcg;
}

function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[a.length][b.length];
}

export function wordErrorRate(reference, hypothesis) {
  const refWords = reference.trim().split(/\s+/).filter(Boolean);
  const hypWords = hypothesis.trim().split(/\s+/).filter(Boolean);
  if (refWords.length === 0) return hypWords.length === 0 ? 0 : 1;
  return levenshtein(refWords, hypWords) / refWords.length;
}

export function charErrorRate(reference, hypothesis) {
  const refChars = Array.from(reference.trim());
  const hypChars = Array.from(hypothesis.trim());
  if (refChars.length === 0) return hypChars.length === 0 ? 0 : 1;
  return levenshtein(refChars, hypChars) / refChars.length;
}

if (process.argv[1] && process.argv[1].endsWith('metrics.mjs')) {
  const datasetPath = path.resolve(process.cwd(), 'research/evaluation/datasets/cultural_queries.json');
  const mockDataPath = path.resolve(process.cwd(), 'src/data/mockData.ts');
  const queries = JSON.parse(fs.readFileSync(datasetPath, 'utf8'));
  const mockRaw = fs.readFileSync(mockDataPath, 'utf8');
  const nameMatches = Array.from(mockRaw.matchAll(/name:\s*'([^']+)'/g)).map((m) => m[1]);

  console.log(`Loaded ${queries.length} benchmark queries across ${nameMatches.length} indexed traditions.`);
}
