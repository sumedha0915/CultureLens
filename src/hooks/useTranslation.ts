import { useState, useCallback } from 'react';
import { TranslationResult } from '../types/ai';
import { translateCulturalContent } from '../services/ai/translation/translationService';

export function useTranslation() {
  const [translation, setTranslation] = useState<TranslationResult | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);

  const translate = useCallback(
    async (params: {
      recordId: string;
      recordType: 'tradition' | 'transcript' | 'rag_answer' | 'contribution';
      sourceLanguageCode: string;
      targetLanguageCode: string;
      inputText: string;
      glossaryTerms?: string[];
      retry?: boolean;
    }) => {
      setIsTranslating(true);
      setTranslationError(null);
      try {
        const res = await translateCulturalContent(params);
        setTranslation(res);
        return res;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Translation failed';
        setTranslationError(msg);
        return null;
      } finally {
        setIsTranslating(false);
      }
    },
    []
  );

  return {
    translation,
    isTranslating,
    translationError,
    translate,
    clearTranslation: () => {
      setTranslation(null);
      setTranslationError(null);
    }
  };
}
