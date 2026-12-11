import { useState, useCallback } from 'react';
import { AudioTranscriptionResult, PrivacyVisibility } from '../types/ai';
import {
  uploadAndTranscribeAudio,
  pollTranscriptionJobStatus,
  confirmEditedTranscript
} from '../services/ai/transcription/asrService';

export function useTranscription() {
  const [result, setResult] = useState<AudioTranscriptionResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const transcribeFile = useCallback(
    async (params: {
      file: File;
      languageCode: string;
      consentGranted: boolean;
      attributionPreference: 'named_contributor' | 'community_collective' | 'anonymous';
      reusePermission: 'archive_and_education' | 'non_commercial_share' | 'community_view_only';
      visibility: PrivacyVisibility;
    }) => {
      setIsProcessing(true);
      setError(null);
      try {
        const res = await uploadAndTranscribeAudio(params);
        setResult(res);
        return res;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Transcription failed';
        setError(msg);
        return null;
      } finally {
        setIsProcessing(false);
      }
    },
    []
  );

  const refreshJob = useCallback(async () => {
    if (!result?.jobId) return null;
    setIsProcessing(true);
    try {
      const updated = await pollTranscriptionJobStatus(result.jobId);
      if (updated) setResult(updated);
      return updated;
    } finally {
      setIsProcessing(false);
    }
  }, [result?.jobId]);

  const saveCorrection = useCallback(
    async (editedText: string) => {
      if (!result) return false;
      const ok = await confirmEditedTranscript({
        transcriptId: result.transcriptId,
        editedText
      });
      setResult((prev) =>
        prev
          ? {
              ...prev,
              transcriptText: editedText,
              status: 'confirmed'
            }
          : null
      );
      return ok;
    },
    [result]
  );

  return {
    transcription: result,
    setTranscription: setResult,
    isTranscribing: isProcessing,
    transcriptionError: error,
    transcribeFile,
    refreshJob,
    saveCorrection,
    resetTranscription: () => {
      setResult(null);
      setError(null);
    }
  };
}
