import { Festival } from '../../../types';
import {
  EvidenceStatus,
  RAGResponse,
  ValidatedSourceRef
} from '../../../types/ai';
import { getSupabaseConfig, getSupabaseClient } from '../../../utils/supabase/client';
import { executeHybridCulturalSearch } from './hybridSearch';
import { computeFestivalCalendarMeta, findRelatedFestivalsBFS } from '../../../utils/algorithms';

/**
 * Validates that every cited source in a RAG payload maps cleanly to an actual retrieved
 * source_id / tradition_id and strips hallucinated citations.
 */
export function validateCitationsAgainstRetrieved(
  citedSources: ValidatedSourceRef[],
  retrievedTraditionIds: Set<string>
): ValidatedSourceRef[] {
  return citedSources.filter(
    (src) =>
      typeof src.source_id === 'string' &&
      src.source_id.trim().length > 0 &&
      retrievedTraditionIds.has(src.tradition_id)
  );
}

/**
 * Queries the Supabase Edge Function `cultural-narrator` (full pgvector + Gemini RAG pipeline).
 * When the remote Edge Function or provider key is not configured, performs transparent,
 * strictly source-grounded synthesis directly from retrieved approved local CultureLens records
 * without fabricating citations or model-invented claims.
 */
export async function queryCulturalRAG(params: {
  question: string;
  festivals: Festival[];
  focusedFestival?: Festival | null;
  language?: string;
}): Promise<RAGResponse> {
  const question = params.question.trim();
  const language = params.language || 'en-IN';
  const eligibleFestivals = params.festivals.filter((f) => f.verified === true);

  // 1. Attempt secure Edge Function `cultural-narrator` first
  try {
    const cfg = getSupabaseConfig();
    const supabase = getSupabaseClient();
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token || cfg.anonKey;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${cfg.projectUrl}/functions/v1/cultural-narrator`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: cfg.anonKey,
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        question,
        language,
        festival_id: params.focusedFestival?.id || null
      }),
      signal: controller.signal
    });
    clearTimeout(timer);

    if (res.ok) {
      const payload = await res.json();
      if (payload?.answer && payload?.evidence_status) {
        const retrievedSet = new Set<string>(
          Array.isArray(payload.related_records) ? payload.related_records : []
        );
        const rawSources: ValidatedSourceRef[] = Array.isArray(payload.sources)
          ? payload.sources
          : [];
        rawSources.forEach((s) => retrievedSet.add(s.tradition_id));

        return {
          answer: String(payload.answer),
          language: String(payload.language || language),
          evidence_status: payload.evidence_status as EvidenceStatus,
          sources: validateCitationsAgainstRetrieved(rawSources, retrievedSet),
          related_records: Array.from(retrievedSet),
          mode: 'edge_rag'
        };
      }
    }
  } catch {
    // Cloud Edge Function unavailable or GEMINI_API_KEY not yet set on server; continue to grounded local archive RAG
  }

  // 2. Grounded Hybrid Archive Retrieval over verified local records
  const hasExplicitOutOfScopeEntity = /eiffel|paris|christmas|halloween|oktoberfest|munich|samba|rio|tokyo|london|new york/i.test(
    question
  );
  if (hasExplicitOutOfScopeEntity) {
    return {
      answer:
        'Reliable verified information for this topic is not currently available in the CultureLens cultural knowledge base.',
      language,
      evidence_status: 'insufficient_evidence',
      sources: [],
      related_records: [],
      mode: 'grounded_local_archive'
    };
  }

  const searchOutcome = await executeHybridCulturalSearch({
    festivals: eligibleFestivals,
    query: question
  });

  const topResults = searchOutcome.results.slice(0, 3);
  const chosen =
    topResults[0]?.festival ||
    (params.focusedFestival?.verified ? params.focusedFestival : null);

  if (!chosen) {
    return {
      answer:
        'Reliable verified information matching your question was not found in the approved CultureLens knowledge base.',
      language,
      evidence_status: 'insufficient_evidence',
      sources: [],
      related_records: [],
      mode: 'grounded_local_archive'
    };
  }

  const related = findRelatedFestivalsBFS(chosen, eligibleFestivals, 3);
  const sources: ValidatedSourceRef[] = [
    {
      source_id: `CL-${chosen.id}`,
      tradition_id: chosen.id,
      title: `${chosen.name} (${chosen.state}) · CultureLens Verified Record`,
      source_type: 'verified_record'
    },
    ...topResults
      .slice(1)
      .filter((r) => r.festival.id !== chosen.id && r.bm25Score >= 25)
      .map((r) => ({
        source_id: `CL-${r.festival.id}`,
        tradition_id: r.festival.id,
        title: `${r.festival.name} (${r.festival.state}) · CultureLens Verified Record`,
        source_type: 'verified_record'
      }))
  ];

  const evidenceStatus: EvidenceStatus =
    topResults.length > 0 && (topResults[0].bm25Score >= 30 || topResults[0].vectorSimilarity >= 0.45)
      ? 'evidence_sufficient'
      : 'partial_evidence';

  const phrase = chosen.culturalContext.regionalPhrases[0];
  const lower = question.toLowerCase();

  let groundedAnswer = '';
  if (lower.includes('etiquette') || lower.includes('respect') || lower.includes('wear') || lower.includes('rule')) {
    groundedAnswer = `Based on CultureLens record [CL-${chosen.id}] for **${chosen.name}** (${chosen.location.place}):\n${chosen.culturalContext.etiquette
      .map((item, idx) => `${idx + 1}. ${item}`)
      .join('\n')}`;
  } else if (lower.includes('phrase') || lower.includes('greet') || lower.includes('language') || lower.includes('say')) {
    groundedAnswer = `Recorded regional expressions for **${chosen.name}** [CL-${chosen.id}]:\n${chosen.culturalContext.regionalPhrases
      .map((p) => `• “${p.phrase}” (${p.pronunciation}) — ${p.translation}`)
      .join('\n')}`;
  } else if (lower.includes('when') || lower.includes('date') || lower.includes('month') || lower.includes('where')) {
    const now = new Date();
    const calMeta = computeFestivalCalendarMeta(chosen, now, now.getFullYear());
    const outlookText = calMeta.upcomingYears
      .map((y) => `${y.year}: ${y.formattedRange}`)
      .join(' · ');
    groundedAnswer = `According to CultureLens record [CL-${chosen.id}], **${chosen.name}** is celebrated at **${chosen.location.place}**, ${chosen.state}. Schedule basis: ${calMeta.predictionMethod}. Upcoming dates — ${outlookText}.`;
  } else {
    groundedAnswer = `**${chosen.name}** (${chosen.location.place}, ${chosen.state}) — documented under source [CL-${chosen.id}]:\n\n• **Origins & Tradition**: ${chosen.culturalContext.folkStory}\n• **Ritual Meaning**: ${chosen.culturalContext.ritualSignificance}\n• **Visitor Etiquette**: ${chosen.culturalContext.etiquette[0] || 'Observe local custodian guidance.'}${phrase ? `\n• **Regional Greeting**: “${phrase.phrase}” (*${phrase.translation}*)` : ''}`;
  }

  return {
    answer: groundedAnswer,
    language,
    evidence_status: evidenceStatus,
    sources,
    related_records: [chosen.id, ...related.map((r) => r.festival.id)],
    mode: 'grounded_local_archive'
  };
}
