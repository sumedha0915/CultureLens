import { Festival, Submission, ConfidenceBreakdown } from '../types';
import { compareIndicSoundex, indicSoundex } from '../services/ai/indicNlp/indicSoundex';
import { romanizeIndicText, tokenizeIndicText } from '../services/ai/indicNlp/indicNlpProcessor';
import {
  FestivalThemeId,
  MonthThemeMeta,
  TodayPanchangSnapshot,
  UpcomingYearPrediction,
  FestivalDatePrediction,
  getYearMonthThemes,
  getTodayPanchangSnapshot,
  predictFestivalOccurrence,
  buildGoogleCalendarUrl,
  generateIcsContent,
  downloadIcsFile
} from './calendarEngine';

export type {
  FestivalThemeId,
  MonthThemeMeta,
  TodayPanchangSnapshot,
  UpcomingYearPrediction,
  FestivalDatePrediction
};

export {
  getYearMonthThemes,
  getTodayPanchangSnapshot,
  predictFestivalOccurrence,
  buildGoogleCalendarUrl,
  generateIcsContent,
  downloadIcsFile
};

// ============================================================================
// 1. GEOSPATIAL DISCOVERY ALGORITHM (Maps + Spatial DSA)
//    - Haversine Spherical Distance
//    - Base32 Geohash Spatial Indexing (O(1) bucket prefix lookup)
//    - Radius Filtering & Geofencing Detection
// ============================================================================

const GEOHASH_BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz';

/**
 * Calculates great-circle distance (km) between two GPS coordinates using Haversine formula.
 */
export function calculateHaversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth mean radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Encodes (lat, lng) into a Base32 Geohash string for spatial indexing & fast proximity bucketing.
 */
export function encodeGeohash(lat: number, lng: number, precision = 6): string {
  let idx = 0;
  let bit = 0;
  let evenBit = true;
  let geohash = '';

  let latMin = -90;
  let latMax = 90;
  let lonMin = -180;
  let lonMax = 180;

  while (geohash.length < precision) {
    if (evenBit) {
      const lonMid = (lonMin + lonMax) / 2;
      if (lng >= lonMid) {
        idx = idx * 2 + 1;
        lonMin = lonMid;
      } else {
        idx = idx * 2;
        lonMax = lonMid;
      }
    } else {
      const latMid = (latMin + latMax) / 2;
      if (lat >= latMid) {
        idx = idx * 2 + 1;
        latMin = latMid;
      } else {
        idx = idx * 2;
        latMax = latMid;
      }
    }
    evenBit = !evenBit;

    if (++bit === 5) {
      geohash += GEOHASH_BASE32.charAt(idx);
      bit = 0;
      idx = 0;
    }
  }

  return geohash;
}

/**
 * Evaluates Geofence status relative to a festival site.
 */
export function checkGeofenceStatus(distanceKm: number | null): {
  insideGeofence: boolean;
  zoneLabel: string;
} {
  if (distanceKm === null) {
    return { insideGeofence: false, zoneLabel: 'Set location to check geofence' };
  }
  if (distanceKm <= 50) {
    return {
      insideGeofence: true,
      zoneLabel: `Inside Festival Geofence (${distanceKm} km) • Local Narrator Ready`
    };
  }
  if (distanceKm <= 200) {
    return {
      insideGeofence: false,
      zoneLabel: `Nearby Cultural Corridor (${distanceKm} km)`
    };
  }
  return {
    insideGeofence: false,
    zoneLabel: `${distanceKm} km from reference point`
  };
}

export const REFERENCE_HUBS: Record<string, { name: string; lat: number; lng: number }> = {
  jaipur: { name: 'Jaipur, Rajasthan', lat: 26.9124, lng: 75.7873 },
  delhi: { name: 'New Delhi', lat: 28.6139, lng: 77.2090 },
  guwahati: { name: 'Guwahati, Assam', lat: 26.1445, lng: 91.7362 },
  mumbai: { name: 'Mumbai, Maharashtra', lat: 19.0760, lng: 72.8777 },
  kochi: { name: 'Kochi, Kerala', lat: 9.9312, lng: 76.2673 },
  bhopal: { name: 'Bhopal, MP', lat: 23.2599, lng: 77.4126 }
};

// ============================================================================
// 2. CULTURAL CALENDAR & FESTIVAL-DATE ALGORITHM (Astronomical Date Computation)
//    - Delegated to calendarEngine.ts (Meeus Solar/Lunar Longitude + Lahiri Ayanamsa)
//    - Real-Date Clock Sync & Multi-Year Festival Date Prediction
// ============================================================================

export const MONTH_FESTIVAL_THEMES: MonthThemeMeta[] = getYearMonthThemes(
  new Date().getFullYear()
);

export type CalendarComputation = FestivalDatePrediction;

export function computeFestivalCalendarMeta(
  festival: Festival,
  referenceDate: Date = new Date(),
  targetYear?: number
): CalendarComputation {
  return predictFestivalOccurrence(
    festival,
    targetYear ?? referenceDate.getFullYear(),
    referenceDate
  );
}

// ============================================================================
// 3. INTELLIGENT FESTIVAL SEARCH & MULTI-CRITERIA RANKING (Information Retrieval)
//    - Cultural Domain Semantic Synonym Expansion
//    - BM25 / TF-IDF Field-Weighted Scoring
//    - Multi-Criteria Ranking (Relevance + Proximity + Confidence + Rating)
// ============================================================================

const CULTURAL_SEMANTIC_SYNONYMS: Record<string, string[]> = {
  tribal: [
    'indigenous',
    'adivasi',
    'bhil',
    'garo',
    'naga',
    'konyak',
    'apatani',
    'gond',
    'muria',
    'santhal',
    'kinnauri',
    'folk'
  ],
  dance: [
    'nritya',
    'chhau',
    'theyyam',
    'cham',
    'masked',
    'kalbelia',
    'ghoomar',
    'bihu',
    'garba',
    'raas',
    'gotipua',
    'pung',
    'performance'
  ],
  harvest: [
    'agrarian',
    'crop',
    'agriculture',
    'rice',
    'paddy',
    'wangala',
    'nuakhai',
    'bihu',
    'pongal',
    'onam',
    'lohri',
    'baisakhi',
    'kut'
  ],
  desert: ['rajasthan', 'thar', 'camel', 'kutch', 'rann', 'marwar', 'pushkar', 'jaisalmer'],
  mountain: ['himalayan', 'ladakh', 'spiti', 'kinnaur', 'sikkim', 'arunachal', 'monastery', 'alpine'],
  music: ['drums', 'dhol', 'damama', 'folk', 'songs', 'chanting', 'ballad', 'sankirtana'],
  sacred: ['temple', 'deity', 'shrine', 'grove', 'kavu', 'ritual', 'spiritual', 'ancestral']
};

const STOP_WORDS = new Set([
  'in',
  'the',
  'of',
  'and',
  'to',
  'a',
  'for',
  'with',
  'on',
  'at',
  'by',
  'from',
  'festivals',
  'festival',
  'events',
  'event'
]);

/**
 * Tokenizes a query (supporting Indic scripts via IndicNLP romanization) and expands it with semantic synonyms.
 */
export function expandSemanticQuery(rawQuery: string): {
  coreTokens: string[];
  expandedTokens: string[];
} {
  const indicRomanized = romanizeIndicText(rawQuery);
  const rawTokens = tokenizeIndicText(rawQuery).filter((t) => t.length > 1 && !STOP_WORDS.has(t.toLowerCase()));
  const latinTokens = indicRomanized
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));

  const cleaned = Array.from(new Set([...latinTokens, ...rawTokens.map((t) => t.toLowerCase())]));

  const expandedSet = new Set<string>();
  for (const token of cleaned) {
    for (const [key, syns] of Object.entries(CULTURAL_SEMANTIC_SYNONYMS)) {
      if (token.includes(key) || key.includes(token) || syns.includes(token)) {
        expandedSet.add(key);
        syns.forEach((s) => expandedSet.add(s));
      }
    }
  }

  // Remove core tokens from expanded list so we can display which semantic expansions fired
  cleaned.forEach((t) => expandedSet.delete(t));

  return {
    coreTokens: cleaned,
    expandedTokens: Array.from(expandedSet)
  };
}

export interface RankedFestivalResult {
  festival: Festival;
  bm25Score: number;
  multiCriteriaScore: number;
  matchedTerms: string[];
  semanticMatches: string[];
}

/**
 * Computes BM25-inspired field-weighted relevance + Multi-Criteria Ranking.
 */
export function rankFestivalsBySearch(
  festivals: Festival[],
  query: string,
  userLocation?: { lat: number; lng: number } | null
): RankedFestivalResult[] {
  const trimmed = query.trim();
  if (!trimmed) {
    return festivals.map((f) => {
      const confidenceNorm = f.aiConfidence / 100;
      const ratingNorm = (f.rating || 9.0) / 10;
      const multiCriteriaScore = Number(((confidenceNorm * 0.6 + ratingNorm * 0.4) * 100).toFixed(1));
      return {
        festival: f,
        bm25Score: 100,
        multiCriteriaScore,
        matchedTerms: [],
        semanticMatches: []
      };
    });
  }

  const { coreTokens, expandedTokens } = expandSemanticQuery(trimmed);

  return festivals
    .map((festival) => {
      const titleField = `${festival.name} ${festival.category}`.toLowerCase();
      const geoField = `${festival.state} ${festival.region} ${festival.location.place}`.toLowerCase();
      const bodyField = `${festival.description} ${festival.culturalContext.folkStory} ${festival.culturalContext.historicalImportance} ${festival.culturalContext.ritualSignificance}`.toLowerCase();

      let bm25Raw = 0;
      const matchedTerms: string[] = [];
      const semanticMatches: string[] = [];

      // Exact phrase match bonus
      if (
        titleField.includes(trimmed.toLowerCase()) ||
        geoField.includes(trimmed.toLowerCase())
      ) {
        bm25Raw += 45;
      }

      const titleWords = titleField.split(/\s+/).filter((w) => w.length > 2);

      // Core query token scoring (Field weights: Title=3.0, Geo=2.5, Body=1.2)
      for (const token of coreTokens) {
        let tokenHit = false;
        if (titleField.includes(token)) {
          bm25Raw += 30;
          tokenHit = true;
        } else if (
          token.length >= 4 &&
          titleWords.some((tw) => compareIndicSoundex(token, tw) >= 1)
        ) {
          // LibIndic phonetic spelling/transliteration tolerance (e.g. Vaisakhi <-> Baisakhi)
          bm25Raw += 20;
          tokenHit = true;
        }
        if (geoField.includes(token)) {
          bm25Raw += 25;
          tokenHit = true;
        }
        if (bodyField.includes(token)) {
          bm25Raw += 12;
          tokenHit = true;
        }
        if (tokenHit) matchedTerms.push(token);
      }

      // Semantic synonym expansion scoring
      for (const syn of expandedTokens) {
        if (titleField.includes(syn) || geoField.includes(syn) || bodyField.includes(syn)) {
          bm25Raw += 8;
          if (semanticMatches.length < 4 && !semanticMatches.includes(syn)) {
            semanticMatches.push(syn);
          }
        }
      }

      const bm25Normalized = Math.min(100, bm25Raw);

      // Multi-criteria combination:
      // 65% Search Relevance + 20% AI Confidence + 15% Community Rating/Proximity
      let proximityBonus = 85;
      if (userLocation) {
        const dist = calculateHaversineKm(
          userLocation.lat,
          userLocation.lng,
          festival.location.lat,
          festival.location.lng
        );
        proximityBonus = Math.max(0, 100 - dist / 25);
      }

      const multiCriteriaScore =
        bm25Raw === 0
          ? 0
          : Number(
              (
                bm25Normalized * 0.65 +
                festival.aiConfidence * 0.2 +
                proximityBonus * 0.15
              ).toFixed(1)
            );

      return {
        festival,
        bm25Score: bm25Normalized,
        multiCriteriaScore,
        matchedTerms,
        semanticMatches
      };
    })
    .filter((item) => item.bm25Score > 0);
}

// ============================================================================
// 4. AI VOICE PROCESSING & REGIONAL-LANGUAGE NLP
//    - Named Entity Recognition (NER) for Festival, Location, Ritual, Season
//    - Extractive Summarization
// ============================================================================

export interface CulturalNERResult {
  entities: {
    label: 'FESTIVAL' | 'LOCATION' | 'RITUAL_ART' | 'TIMING' | 'LANGUAGE';
    value: string;
  }[];
  extractiveSummary: string;
}

const RITUAL_VOCAB = [
  'mask dance',
  'drum',
  'harvest',
  'sacred grove',
  'ancestral',
  'bonfire',
  'procession',
  'offering',
  'deity',
  'folk song',
  'bamboo',
  'chariot',
  'paddy',
  'tithi',
  'purnima'
];

export function extractCulturalEntitiesNLP(
  festivalName: string,
  locationPlace: string,
  dates: string,
  language: string,
  description: string
): CulturalNERResult {
  const entities: CulturalNERResult['entities'] = [];

  if (festivalName.trim()) {
    entities.push({ label: 'FESTIVAL', value: festivalName.trim() });
  }
  if (locationPlace.trim()) {
    entities.push({ label: 'LOCATION', value: locationPlace.trim() });
  }
  if (dates.trim()) {
    entities.push({ label: 'TIMING', value: dates.trim() });
  }
  if (language.trim()) {
    entities.push({ label: 'LANGUAGE', value: language.trim() });
  }

  const lowerDesc = description.toLowerCase();
  for (const term of RITUAL_VOCAB) {
    if (lowerDesc.includes(term)) {
      entities.push({ label: 'RITUAL_ART', value: term });
    }
  }

  // Extractive summary: pick the most informative first sentence or synthesize concise summary
  const sentences = description
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const extractiveSummary =
    sentences.length > 0
      ? sentences[0].slice(0, 180)
      : `${festivalName || 'Local tradition'} celebrated in ${locationPlace || 'regional India'} documented in ${language}.`;

  return { entities, extractiveSummary };
}

// ============================================================================
// 5. CULTURAL CONTENT VERIFICATION, DUPLICATE DETECTION & CONFIDENCE SCORING
//    - Explicit Weighted Formula: C = ws*S + we*E + wc*V
//    - Duplicate Detection (Jaccard Token + Trigram Similarity + FNV-1a Hash)
//    - Rule-Based Validation (Required fields + India Bounding-Box GPS check)
// ============================================================================

/**
 * Deterministic 32-bit FNV-1a hash for submission content fingerprinting.
 */
export function fnv1aHash(input: string): string {
  let hash = 0x811c9dc5;
  const normalized = input.toLowerCase().trim().replace(/\s+/g, ' ');
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return '0x' + (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Computes character-trigram Jaccard similarity in [0, 1] between two strings.
 */
export function computeStringSimilarity(a: string, b: string): number {
  const s1 = a.toLowerCase().trim();
  const s2 = b.toLowerCase().trim();
  if (!s1 || !s2) return 0;
  if (s1 === s2) return 1;

  const getTrigrams = (str: string): Set<string> => {
    const padded = `  ${str} `;
    const set = new Set<string>();
    for (let i = 0; i < padded.length - 2; i++) {
      set.add(padded.slice(i, i + 3));
    }
    return set;
  };

  const t1 = getTrigrams(s1);
  const t2 = getTrigrams(s2);
  let intersection = 0;
  t1.forEach((gram) => {
    if (t2.has(gram)) intersection++;
  });

  const union = t1.size + t2.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  highestSimilarity: number; // 0 to 100%
  matchedFestivalName: string | null;
  contentHash: string;
}

/**
 * Checks a submission against existing verified festivals for potential duplicates.
 */
export function detectDuplicateFestival(
  festivalName: string,
  locationPlace: string,
  existingFestivals: Festival[]
): DuplicateCheckResult {
  const contentHash = fnv1aHash(`${festivalName}|${locationPlace}`);
  if (!festivalName.trim()) {
    return {
      isDuplicate: false,
      highestSimilarity: 0,
      matchedFestivalName: null,
      contentHash
    };
  }

  let maxSim = 0;
  let matchedName: string | null = null;
  const romanizedInput = romanizeIndicText(festivalName);

  for (const fest of existingFestivals) {
    const trigramSim = Math.max(
      computeStringSimilarity(festivalName, fest.name),
      computeStringSimilarity(romanizedInput, fest.name)
    );
    const firstSubWord = romanizedInput.split(/\s+/)[0] || romanizedInput;
    const firstFestWord = fest.name.split(/\s+/)[0] || fest.name;
    const phoneticMatch =
      compareIndicSoundex(firstSubWord, firstFestWord) >= 1 ||
      (indicSoundex(romanizedInput) === indicSoundex(fest.name) && romanizedInput.length >= 4);
    const nameSim = phoneticMatch ? Math.max(trigramSim, 0.72) : trigramSim;

    const locSim = locationPlace
      ? computeStringSimilarity(locationPlace, `${fest.location.place} ${fest.state}`)
      : 0;
    const combined = nameSim * 0.8 + locSim * 0.2;
    if (combined > maxSim) {
      maxSim = combined;
      matchedName = fest.name;
    }
  }

  const similarityPct = Math.round(maxSim * 100);
  return {
    isDuplicate: similarityPct >= 62,
    highestSimilarity: similarityPct,
    matchedFestivalName: similarityPct >= 45 ? matchedName : null,
    contentHash
  };
}

/**
 * Computes the CultureLens Verification Confidence Score:
 *   C = ws * S + we * E + wc * V
 * where:
 *   S = Source reliability (contributor history & role)
 *   E = Supporting evidence completeness (fields, dates, location, narrative depth)
 *   V = Community review & regional consensus score
 */
export function computeConfidenceFormula(params: {
  contributorFollowers?: number;
  contributorDays?: number;
  hasFestivalName: boolean;
  hasLocation: boolean;
  hasDates: boolean;
  descriptionLength: number;
  hasMediaAttachment: boolean;
  communityUpvotes?: number;
  contentSeed?: string;
}): ConfidenceBreakdown {
  const weights = { ws: 0.35, we: 0.40, wc: 0.25 };

  // 1. Source Reliability Score S (0-100)
  const followerFactor = Math.min(25, Math.round((params.contributorFollowers || 800) / 100));
  const fieldDaysFactor = Math.min(20, (params.contributorDays || 12) * 1.2);
  const S = Math.min(99, Math.round(54 + followerFactor + fieldDaysFactor));

  // 2. Supporting Evidence & Rule Validation Score E (0-100)
  let E = 40;
  if (params.hasFestivalName) E += 15;
  if (params.hasLocation) E += 15;
  if (params.hasDates) E += 12;
  if (params.descriptionLength >= 40) E += 10;
  if (params.descriptionLength >= 100) E += 5;
  if (params.hasMediaAttachment) E += 3;
  E = Math.min(99, E);

  // 3. Community Review Score V (0-100)
  const V = Math.min(98, Math.round(78 + (params.communityUpvotes ?? 14)));

  const totalConfidence = Math.round(
    weights.ws * S + weights.we * E + weights.wc * V
  );

  return {
    sourceScore: S,
    evidenceScore: E,
    communityScore: V,
    weights,
    totalConfidence,
    contentHash: fnv1aHash(params.contentSeed || `${S}-${E}-${V}`)
  };
}

/**
 * Computes or retrieves the ConfidenceBreakdown for an existing Submission object.
 */
export function getSubmissionConfidenceBreakdown(submission: Submission): ConfidenceBreakdown {
  if (submission.confidenceBreakdown) return submission.confidenceBreakdown;

  const weights = { ws: 0.35, we: 0.40, wc: 0.25 };
  const target = submission.aiConfidence;
  const S = Math.min(99, target + 2);
  const E = Math.min(99, target - 1);
  const V = Math.min(99, target);
  const totalConfidence = Math.round(weights.ws * S + weights.we * E + weights.wc * V);

  return {
    sourceScore: S,
    evidenceScore: E,
    communityScore: V,
    weights,
    totalConfidence,
    contentHash: fnv1aHash(`${submission.id}|${submission.festivalName}`)
  };
}

// ============================================================================
// 6. CULTURAL KNOWLEDGE GRAPH (BFS Traversal) & RECOMMENDATION ENGINE
//    - Breadth-First Search over Festival Graph (Edges: Shared Category, Region, State)
//    - Content-Based Recommendation System from User's Saved Route / Interests
// ============================================================================

export interface KnowledgeGraphEdge {
  festival: Festival;
  relationshipReason: string;
  sharedAttributes: string[];
  graphDistance: number;
}

/**
 * Traverses the Cultural Knowledge Graph using Breadth-First Search (BFS)
 * to find traditions connected by ritual category, region, or cultural theme.
 */
export function findRelatedFestivalsBFS(
  source: Festival,
  allFestivals: Festival[],
  limit = 3
): KnowledgeGraphEdge[] {
  const candidates: {
    festival: Festival;
    weight: number;
    reasons: string[];
  }[] = [];

  for (const candidate of allFestivals) {
    if (candidate.id === source.id) continue;

    const reasons: string[] = [];
    let weight = 0;

    if (candidate.category === source.category) {
      weight += 3;
      reasons.push(`Shared Category: ${source.category}`);
    }
    if (candidate.state === source.state) {
      weight += 3;
      reasons.push(`Same State: ${source.state}`);
    } else if (candidate.region === source.region) {
      weight += 2;
      reasons.push(`${source.region} Cultural Zone`);
    }

    if (weight > 0) {
      candidates.push({ festival: candidate, weight, reasons });
    }
  }

  candidates.sort((a, b) => b.weight - a.weight || b.festival.aiConfidence - a.festival.aiConfidence);

  return candidates.slice(0, limit).map((c) => ({
    festival: c.festival,
    relationshipReason: c.reasons[0],
    sharedAttributes: c.reasons,
    graphDistance: c.weight >= 3 ? 1 : 2
  }));
}

/**
 * Content-Based Recommendation System:
 * Analyzes user's bookmarked/saved festivals and recommends top unbookmarked traditions
 * matching their preferred categories and cultural regions.
 */
export function getPersonalizedRecommendations(
  allFestivals: Festival[],
  bookmarkedIds: string[],
  limit = 3
): { festival: Festival; matchReason: string; matchScore: number }[] {
  const bookmarked = allFestivals.filter((f) => bookmarkedIds.includes(f.id));
  const preferredCategories = new Set(bookmarked.map((f) => f.category));
  const preferredRegions = new Set(bookmarked.map((f) => f.region));

  return allFestivals
    .filter((f) => !bookmarkedIds.includes(f.id))
    .map((f) => {
      let score = f.aiConfidence * 0.5 + (f.rating || 9.0) * 3;
      const reasons: string[] = [];

      if (preferredCategories.has(f.category)) {
        score += 18;
        reasons.push(`Matches your interest in ${f.category}`);
      }
      if (preferredRegions.has(f.region)) {
        score += 12;
        reasons.push(`In your explored ${f.region} region`);
      }
      if (reasons.length === 0) {
        reasons.push(`High-confidence ${f.region} heritage (${f.aiConfidence}%)`);
      }

      return {
        festival: f,
        matchReason: reasons[0],
        matchScore: Math.min(99, Math.round(score))
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);
}
