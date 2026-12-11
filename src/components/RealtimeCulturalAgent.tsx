import { useState, useEffect, useRef, useMemo } from 'react';
import {
  MessageCircle,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  X,
  KeyRound
} from 'lucide-react';
import { Festival } from '../types';
import {
  EvidenceStatus,
  SUPPORTED_INDIC_LANGUAGES,
  ValidatedSourceRef
} from '../types/ai';
import {
  speakWithSarvamBulbulV4,
  stopSarvamVoice
} from '../utils/sarvamVoice';
import { queryCulturalRAG } from '../services/ai/retrieval/contextBuilder';
import { translateCulturalContent } from '../services/ai/translation/translationService';
import {
  encodeGeohash,
  calculateHaversineKm,
  computeFestivalCalendarMeta,
  findRelatedFestivalsBFS,
  rankFestivalsBySearch,
  REFERENCE_HUBS
} from '../utils/algorithms';

export type AgentPersonaId = 'sutradhar' | 'panchang' | 'bhasha' | 'council';

interface AgentPersona {
  id: AgentPersonaId;
  name: string;
  role: string;
  specialty: string;
  accentColor: string;
  greeting: string;
}

const AGENT_PERSONAS: AgentPersona[] = [
  {
    id: 'sutradhar',
    name: 'Sutradhar · Folklore & Ritual Agent',
    role: 'Oral Historian & Mythographer',
    specialty: 'Origin myths, deity lineages, and sacred ritual symbolism',
    accentColor: '#A84A32',
    greeting:
      'Namaskar. I am Sutradhar, your real-time folklore and ritual historian. Ask me about any festival’s origin story, sacred ceremonies, or historical roots.'
  },
  {
    id: 'bhasha',
    name: 'Bhasha · Etiquette & Dialect Guide',
    role: 'Linguistic & Community Custodian',
    specialty: 'Local greetings, phonetic pronunciation, and sacred boundary etiquette',
    accentColor: '#24382F',
    greeting:
      'Swagatam! I am Bhasha, your regional language and cultural etiquette agent. I can teach you local greetings and explain what visitors must respect before entering a shrine or village ground.'
  },
  {
    id: 'panchang',
    name: 'Panchang · Almanac & Route Agent',
    role: 'Lunisolar Tithi & Geospatial Navigator',
    specialty: 'Tithi calendar dates, Haversine distance, and travel planning',
    accentColor: '#C4923E',
    greeting:
      'Pranam. I am Panchang, your real-time calendar and geospatial agent. Ask me when a festival occurs, its lunar Tithi vs. solar Ritu cycle, or how to reach the site.'
  },
  {
    id: 'council',
    name: 'Field Guide',
    role: 'Cultural Heritage Guide',
    specialty: 'Festival stories, dates, local phrases, and visitor etiquette',
    accentColor: '#24382F',
    greeting:
      'Welcome! Select any festival or ask a question below to explore its story, dates, local phrases, and visitor etiquette.'
  }
];

interface AgentMessage {
  id: string;
  sender: 'user' | 'agent';
  personaId: AgentPersonaId;
  personaName: string;
  text: string;
  translatedText?: string;
  timestamp: string;
  festivalId?: string;
  festivalName?: string;
  evidenceStatus?: EvidenceStatus;
  sources?: ValidatedSourceRef[];
  telemetry?: {
    geohash: string;
    distanceKm: number;
    tithiSystem: string;
    confidence: number;
    relatedNames: string[];
    engine: 'Supabase Edge RAG' | 'Grounded Local Archive';
  };
}

interface RealtimeCulturalAgentProps {
  festivals: Festival[];
  activeFestival: Festival | null;
  isOpen: boolean;
  onClose: () => void;
  onOpen: () => void;
  onSelectFestival: (festival: Festival) => void;
  onLocateOnMap: (festival: Festival) => void;
}

export function RealtimeCulturalAgent({
  festivals,
  activeFestival,
  isOpen,
  onClose,
  onOpen,
  onSelectFestival,
  onLocateOnMap
}: RealtimeCulturalAgentProps) {
  const [selectedPersonaId] = useState<AgentPersonaId>('council');
  const [focusedFestivalId, setFocusedFestivalId] = useState<string>(
    activeFestival?.id || festivals[0]?.id || '1'
  );
  const [inputQuery, setInputQuery] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [showPrefsDrawer, setShowPrefsDrawer] = useState(false);
  const [voiceLanguage, setVoiceLanguage] = useState<string>('en-IN');
  const [activeVoiceEngine, setActiveVoiceEngine] = useState<'bulbul-v4-flash' | 'browser-fallback'>('bulbul-v4-flash');

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const streamTimerRef = useRef<number | null>(null);

  const currentPersona =
    AGENT_PERSONAS.find((p) => p.id === selectedPersonaId) || AGENT_PERSONAS[3];

  const currentFestival = useMemo(() => {
    return (
      festivals.find((f) => f.id === focusedFestivalId) ||
      activeFestival ||
      festivals[0]
    );
  }, [festivals, focusedFestivalId, activeFestival]);

  const [messages, setMessages] = useState<AgentMessage[]>(() => {
    const initialFest = activeFestival || festivals[0];
    return [
      {
        id: 'welcome-1',
        sender: 'agent',
        personaId: 'council',
        personaName: 'Field Guide',
        text: initialFest
          ? `Hello! I’m tuned to **${initialFest.name}** in ${initialFest.location.place} (${initialFest.dates}). Ask anything about its story, local phrases, etiquette, or dates.`
          : 'Hello! Ask me about any Indian festival, ritual, or regional tradition.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        festivalId: initialFest?.id,
        festivalName: initialFest?.name
      }
    ];
  });

  // Whenever the user clicks a festival elsewhere in the app, sync the agent to it
  useEffect(() => {
    if (activeFestival && activeFestival.id !== focusedFestivalId) {
      setFocusedFestivalId(activeFestival.id);
      triggerFestivalBriefing(activeFestival, selectedPersonaId, 'full');
    }
  }, [activeFestival?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingText, isOpen]);

  useEffect(() => {
    return () => {
      if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);
      stopSarvamVoice();
    };
  }, []);

  const speakResponse = (text: string) => {
    setIsSpeaking(true);
    void speakWithSarvamBulbulV4({
      text,
      languageCode: voiceLanguage,
      onStart: (engine) => {
        setIsSpeaking(true);
        setActiveVoiceEngine(engine);
      },
      onEnd: () => setIsSpeaking(false),
      onError: () => setActiveVoiceEngine('browser-fallback')
    });
  };

  const stopSpeaking = () => {
    stopSarvamVoice();
    setIsSpeaking(false);
  };

  const streamAgentReply = (
    replyText: string,
    persona: AgentPersona,
    fest: Festival | undefined,
    extra?: {
      evidenceStatus?: EvidenceStatus;
      sources?: ValidatedSourceRef[];
      engine?: 'Supabase Edge RAG' | 'Grounded Local Archive';
    }
  ) => {
    if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);
    setIsStreaming(true);
    setStreamingText('');

    const words = replyText.split(' ');
    let idx = 0;

    streamTimerRef.current = window.setInterval(() => {
      idx += 5;
      if (idx >= words.length) {
        if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);
        setIsStreaming(false);
        setStreamingText('');
        const newMsg: AgentMessage = {
          id: `agent-${Date.now()}`,
          sender: 'agent',
          personaId: persona.id,
          personaName: persona.name,
          text: replyText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          festivalId: fest?.id,
          festivalName: fest?.name,
          evidenceStatus: extra?.evidenceStatus,
          sources: extra?.sources
        };
        setMessages((prev) => [...prev, newMsg]);
        if (autoSpeak) {
          speakResponse(replyText);
        }
      } else {
        setStreamingText(words.slice(0, idx).join(' ') + ' ▋');
      }
    }, 30);
  };

  const triggerFestivalBriefing = async (
    fest: Festival,
    personaId: AgentPersonaId,
    intent: 'full' | 'story' | 'etiquette' | 'phrases' | 'logistics'
  ) => {
    const persona = AGENT_PERSONAS.find((p) => p.id === personaId) || AGENT_PERSONAS[3];
    const promptLabels: Record<typeof intent, string> = {
      full: `Tell me about ${fest.name}`,
      story: `What is the origin story and ritual meaning of ${fest.name}?`,
      etiquette: `What visitor etiquette should I follow at ${fest.name}?`,
      phrases: `Teach me local phrases for ${fest.name}`,
      logistics: `When is ${fest.name} and where is it celebrated?`
    };

    const queryText = promptLabels[intent];
    const userMsg: AgentMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      personaId,
      personaName: 'You',
      text: queryText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      festivalId: fest.id,
      festivalName: fest.name
    };
    setMessages((prev) => [...prev, userMsg]);

    setIsStreaming(true);
    setStreamingText('Retrieving verified cultural sources...');
    const rag = await queryCulturalRAG({
      question: queryText,
      festivals,
      focusedFestival: fest,
      language: voiceLanguage
    });

    streamAgentReply(rag.answer, persona, fest, {
      evidenceStatus: rag.evidence_status,
      sources: rag.sources,
      engine: rag.mode === 'edge_rag' ? 'Supabase Edge RAG' : 'Grounded Local Archive'
    });
  };

  const handleSendCustomQuery = async (e?: React.FormEvent, overrideText?: string) => {
    if (e) e.preventDefault();
    const rawQuery = (overrideText ?? inputQuery).trim();
    if (!rawQuery || isStreaming) return;

    setInputQuery('');

    const ranked = rankFestivalsBySearch(festivals, rawQuery);
    const matchedFest =
      ranked.length > 0 && ranked[0].bm25Score > 1.5
        ? ranked[0].festival
        : currentFestival;

    if (matchedFest && matchedFest.id !== focusedFestivalId) {
      setFocusedFestivalId(matchedFest.id);
    }

    const userMsg: AgentMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      personaId: selectedPersonaId,
      personaName: 'You',
      text: rawQuery,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      festivalId: matchedFest?.id,
      festivalName: matchedFest?.name
    };
    setMessages((prev) => [...prev, userMsg]);

    setIsStreaming(true);
    setStreamingText('Searching verified CultureLens archive...');

    const rag = await queryCulturalRAG({
      question: rawQuery,
      festivals,
      focusedFestival: matchedFest,
      language: voiceLanguage
    });

    streamAgentReply(rag.answer, currentPersona, matchedFest, {
      evidenceStatus: rag.evidence_status,
      sources: rag.sources,
      engine: rag.mode === 'edge_rag' ? 'Supabase Edge RAG' : 'Grounded Local Archive'
    });
  };

  const handleTranslateMessage = async (msgId: string, originalText: string) => {
    const target = voiceLanguage === 'en-IN' ? 'hi-IN' : voiceLanguage;
    try {
      const res = await translateCulturalContent({
        recordId: msgId,
        recordType: 'rag_answer',
        sourceLanguageCode: 'en-IN',
        targetLanguageCode: target,
        inputText: originalText.replace(/[*#`]/g, ''),
        glossaryTerms: currentFestival ? [currentFestival.name] : []
      });
      if (res.translatedText) {
        setMessages((prev) =>
          prev.map((m) => (m.id === msgId ? { ...m, translatedText: res.translatedText } : m))
        );
      }
    } catch {
      // Edge translation unavailable without server SARVAM_API_KEY
    }
  };

  // Web Speech API Microphone Input ("Talk Live to Agent")
  const handleToggleMic = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      handleSendCustomQuery(undefined, `Tell me the folk story and etiquette of ${currentFestival.name}`);
      return;
    }

    if (isListeningMic) {
      setIsListeningMic(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = voiceLanguage || 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListeningMic(true);
    recognition.onend = () => setIsListeningMic(false);
    recognition.onerror = () => setIsListeningMic(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setInputQuery(transcript);
        handleSendCustomQuery(undefined, transcript);
      }
    };

    recognition.start();
  };

  // Render markdown-lite bold & bullet lines cleanly
  const renderFormattedText = (raw: string) => {
    return raw.split('\n').map((line, i) => {
      const parts = line.split(/(\*\*.*?\*\*|\*.*?\*)/g);
      return (
        <p
          key={i}
          style={{
            margin: line.trim() === '' ? '6px 0' : '0 0 6px 0',
            lineHeight: 1.58,
            fontSize: '14.5px'
          }}
        >
          {parts.map((part, j) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return (
                <strong key={j} style={{ color: '#2A231D', fontWeight: 700 }}>
                  {part.slice(2, -2)}
                </strong>
              );
            }
            if (part.startsWith('*') && part.endsWith('*')) {
              return (
                <em key={j} style={{ color: '#7A3E2C' }}>
                  {part.slice(1, -1)}
                </em>
              );
            }
            return <span key={j}>{part}</span>;
          })}
        </p>
      );
    });
  };

  return (
    <>
      {/* FLOATING FIELD GUIDE LAUNCHER PILL (WHEN CLOSED) */}
      {!isOpen && (
        <div
          style={{
            position: 'fixed',
            bottom: '16px',
            right: '16px',
            zIndex: 55,
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <button
            onClick={onOpen}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '9px 16px',
              borderRadius: '999px',
              backgroundColor: '#24382F',
              color: '#FBF8F2',
              border: '1.5px solid #C4923E',
              boxShadow: '0 8px 24px rgba(36, 56, 47, 0.28)',
              cursor: 'pointer',
              fontSize: '13.5px',
              fontWeight: 600
            }}
          >
            <MessageCircle size={15} style={{ color: '#C4923E' }} />
            <span>Field Guide</span>
          </button>
        </div>
      )}

      {/* SIMPLE FIELD GUIDE PANEL (WHEN OPEN) */}
      {isOpen && (
        <div
          style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            width: 'min(430px, calc(100vw - 32px))',
            height: 'min(620px, calc(100vh - 96px))',
            zIndex: 65,
            backgroundColor: '#FBF8F2',
            border: '1.5px solid #C2B29B',
            borderRadius: '18px',
            boxShadow: '0 24px 64px rgba(35, 30, 26, 0.28)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}
        >
          {/* Minimal Header */}
          <div
            style={{
              backgroundColor: '#24382F',
              color: '#FBF8F2',
              padding: '14px 16px',
              borderBottom: '1px solid #1B2B24'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                marginBottom: '10px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MessageCircle size={16} style={{ color: '#C4923E', flexShrink: 0 }} />
                <span
                  className="cl-serif"
                  style={{
                    fontSize: '23px',
                    color: '#FBF8F2',
                    lineHeight: 1.05
                  }}
                >
                  Cultural Guide
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  onClick={() => {
                    if (isSpeaking) stopSpeaking();
                    setAutoSpeak(!autoSpeak);
                  }}
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '7px',
                    border: '1px solid rgba(251, 248, 242, 0.22)',
                    backgroundColor: autoSpeak ? 'rgba(196, 146, 62, 0.24)' : 'transparent',
                    color: '#FBF8F2',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                  title={autoSpeak ? 'Mute voice replies' : 'Enable voice replies'}
                  aria-label="Toggle voice narration"
                >
                  {autoSpeak ? <Volume2 size={14} style={{ color: '#C4923E' }} /> : <VolumeX size={14} />}
                </button>

                <button
                  onClick={() => setShowPrefsDrawer(!showPrefsDrawer)}
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '7px',
                    border: '1px solid rgba(251, 248, 242, 0.22)',
                    backgroundColor: showPrefsDrawer ? 'rgba(196, 146, 62, 0.24)' : 'transparent',
                    color: '#FBF8F2',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                  title="Voice Language & Grounded AI Status"
                  aria-label="Language and voice settings"
                >
                  <KeyRound size={14} style={{ color: '#C4923E' }} />
                </button>

                <button
                  onClick={() => {
                    stopSpeaking();
                    onClose();
                  }}
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '7px',
                    border: 'none',
                    backgroundColor: 'rgba(251, 248, 242, 0.14)',
                    color: '#FBF8F2',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                  aria-label="Close Cultural Guide"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {/* Clean Festival Selector */}
            <select
              value={focusedFestivalId}
              onChange={(e) => {
                const newId = e.target.value;
                setFocusedFestivalId(newId);
                const found = festivals.find((f) => f.id === newId);
                if (found) {
                  triggerFestivalBriefing(found, 'council', 'full');
                }
              }}
              aria-label="Select festival"
              style={{
                width: '100%',
                backgroundColor: 'rgba(251, 248, 242, 0.12)',
                border: '1px solid rgba(251, 248, 242, 0.2)',
                borderRadius: '8px',
                padding: '7px 10px',
                color: '#FBF8F2',
                fontSize: '13.5px',
                fontWeight: 600,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              {festivals.map((f) => (
                <option key={f.id} value={f.id} style={{ color: '#2A231D', backgroundColor: '#FBF8F2' }}>
                  {f.name} · {f.state}
                </option>
              ))}
            </select>
          </div>

          {/* Safe Language & Edge Service Preferences Drawer (Zero Browser Secrets) */}
          {showPrefsDrawer && (
            <div
              style={{
                padding: '12px 16px',
                backgroundColor: '#EFE7D8',
                borderBottom: '1px solid #D8CBB8',
                fontSize: '12.5px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span style={{ fontWeight: 700, color: '#24382F' }}>
                  Voice &amp; Field Guide Language
                </span>
                <select
                  value={voiceLanguage}
                  onChange={(e) => setVoiceLanguage(e.target.value)}
                  aria-label="Voice language"
                  style={{
                    padding: '5px 8px',
                    borderRadius: '6px',
                    border: '1px solid #C2B29B',
                    backgroundColor: '#FBF8F2',
                    fontSize: '12px',
                    color: '#2A231D'
                  }}
                >
                  {SUPPORTED_INDIC_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
              <p style={{ margin: 0, fontSize: '11.5px', color: '#5C5044', lineHeight: 1.45 }}>
                AI retrieval (`cultural-narrator`), Sarvam `bulbul:v4-flash`, and `sarvam-translate:v1` run server-side via Supabase Edge Functions. No provider API keys are stored in the browser.
              </p>
            </div>
          )}

          {/* Active Festival Quick Context Bar */}
          {currentFestival && (
            <div
              style={{
                padding: '8px 14px',
                backgroundColor: '#EFE7D8',
                borderBottom: '1px solid #D8CBB8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                fontSize: '11.5px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                <img
                  src={currentFestival.imageUrl}
                  alt={currentFestival.name}
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '6px',
                    objectFit: 'cover',
                    border: '1px solid #C2B29B',
                    flexShrink: 0
                  }}
                />
                <div style={{ minWidth: 0 }}>
                  <div
                    className="cl-serif"
                    style={{
                      fontSize: '21px',
                      color: '#2A231D',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      lineHeight: 1.15
                    }}
                  >
                    {currentFestival.name}
                  </div>
                  <div style={{ fontSize: '12px', color: '#5C5044' }}>
                    {currentFestival.location.place} · {currentFestival.dates}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                <button
                  onClick={() => onSelectFestival(currentFestival)}
                  style={{
                    padding: '4px 8px',
                    borderRadius: '6px',
                    border: '1px solid #C2B29B',
                    backgroundColor: '#FBF8F2',
                    color: '#2A231D',
                    fontSize: '10.5px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Folio ↗
                </button>
                <button
                  onClick={() => onLocateOnMap(currentFestival)}
                  style={{
                    padding: '4px 8px',
                    borderRadius: '6px',
                    border: '1px solid #C2B29B',
                    backgroundColor: '#FBF8F2',
                    color: '#A84A32',
                    fontSize: '10.5px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Map
                </button>
              </div>
            </div>
          )}

          {/* Conversation Stream */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              backgroundColor: '#F6F1E7'
            }}
          >
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  style={{
                    alignSelf: isUser ? 'flex-end' : 'flex-start',
                    maxWidth: '92%',
                    backgroundColor: isUser ? '#24382F' : '#FBF8F2',
                    color: isUser ? '#FBF8F2' : '#2A231D',
                    border: isUser ? '1px solid #24382F' : '1px solid #D8CBB8',
                    borderRadius: isUser ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                    padding: '12px 14px',
                    boxShadow: '0 2px 8px rgba(42, 35, 29, 0.05)'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      marginBottom: '6px',
                      fontSize: '10px',
                      color: isUser ? '#C4923E' : '#A84A32',
                      fontWeight: 700
                    }}
                  >
                    <span>{msg.personaName}</span>
                    <span style={{ opacity: 0.75 }}>{msg.timestamp}</span>
                  </div>

                  <div>{renderFormattedText(msg.text)}</div>

                  {msg.translatedText && (
                    <div
                      style={{
                        marginTop: '8px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        backgroundColor: '#EFE7D8',
                        border: '1px solid #C99A3B',
                        fontSize: '13px',
                        color: '#2A231D'
                      }}
                    >
                      <strong style={{ display: 'block', fontSize: '10.5px', color: '#A84A32' }}>
                        Sarvam Translate · Original Preserved
                      </strong>
                      {msg.translatedText}
                    </div>
                  )}

                  {!isUser && msg.sources && msg.sources.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '8px' }}>
                      {msg.sources.map((src) => (
                        <span
                          key={src.source_id}
                          style={{
                            padding: '2px 7px',
                            borderRadius: '6px',
                            backgroundColor: '#EFE7D8',
                            border: '1px solid #D8CBB8',
                            fontSize: '10.5px',
                            fontWeight: 600,
                            color: '#24382F'
                          }}
                        >
                          [{src.source_id}] {src.title.split('·')[0].trim()}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Listen & Translate Control */}
                  {!isUser && (
                    <div
                      style={{
                        marginTop: '8px',
                        paddingTop: '6px',
                        borderTop: '1px dashed #D8CBB8',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        fontSize: '11.5px',
                        color: '#5C5044'
                      }}
                    >
                      <span>
                        {msg.evidenceStatus ? msg.evidenceStatus.replace(/_/g, ' ') : msg.festivalName || 'Verified Record'} ·{' '}
                        {activeVoiceEngine === 'bulbul-v4-flash' ? 'Bulbul V4 Flash' : 'Browser Voice'}
                      </span>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          onClick={() => handleTranslateMessage(msg.id, msg.text)}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: '#24382F',
                            fontWeight: 600,
                            fontSize: '11.5px',
                            cursor: 'pointer'
                          }}
                        >
                          Translate
                        </button>
                        <button
                          onClick={() => speakResponse(msg.translatedText || msg.text)}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: '#A84A32',
                            fontWeight: 600,
                            fontSize: '12px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <Volume2 size={12} />
                          Listen
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {isStreaming && (
              <div
                style={{
                  alignSelf: 'flex-start',
                  maxWidth: '92%',
                  backgroundColor: '#FBF8F2',
                  color: '#2A231D',
                  border: '1px solid #C4923E',
                  borderRadius: '14px 14px 14px 4px',
                  padding: '12px 14px'
                }}
              >
                <div
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    color: '#A84A32',
                    marginBottom: '6px'
                  }}
                >
                  {currentPersona.name} · Live Streaming...
                </div>
                <div>{renderFormattedText(streamingText)}</div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* 1-Click Festival Briefing Prompts */}
          {currentFestival && (
            <div
              style={{
                padding: '8px 12px',
                backgroundColor: '#EFE7D8',
                borderTop: '1px solid #D8CBB8',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px'
              }}
            >
              {(
                [
                  { id: 'story', label: 'Story & Rituals' },
                  { id: 'etiquette', label: 'Etiquette' },
                  { id: 'phrases', label: 'Local Phrases' },
                  { id: 'logistics', label: 'Dates & Travel' }
                ] as const
              ).map((chip) => (
                <button
                  key={chip.id}
                  onClick={() =>
                    triggerFestivalBriefing(currentFestival, 'council', chip.id)
                  }
                  disabled={isStreaming}
                  style={{
                    padding: '6px 11px',
                    borderRadius: '999px',
                    border: '1px solid #C2B29B',
                    backgroundColor: '#FBF8F2',
                    color: '#2A231D',
                    fontSize: '12px',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    cursor: 'pointer'
                  }}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          )}

          {/* Bottom Input + Live Voice Microphone */}
          <form
            onSubmit={(e) => handleSendCustomQuery(e)}
            style={{
              padding: '10px 12px',
              backgroundColor: '#FBF8F2',
              borderTop: '1px solid #D8CBB8',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <button
              type="button"
              onClick={handleToggleMic}
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                border: isListeningMic ? '1.5px solid #A84A32' : '1px solid #C2B29B',
                backgroundColor: isListeningMic ? '#A84A32' : '#F6F1E7',
                color: isListeningMic ? '#FBF8F2' : '#2A231D',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0
              }}
              title="Speak to Real-Time Festival Agent"
            >
              {isListeningMic ? <MicOff size={16} /> : <Mic size={16} style={{ color: '#A84A32' }} />}
            </button>

            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder={
                currentFestival
                  ? `Ask about ${currentFestival.name} (or any festival)...`
                  : 'Ask the live cultural agent...'
              }
              style={{
                flex: 1,
                height: '38px',
                padding: '0 12px',
                borderRadius: '10px',
                border: '1px solid #C2B29B',
                backgroundColor: '#F6F1E7',
                fontSize: '13px',
                color: '#2A231D',
                outline: 'none'
              }}
            />

            <button
              type="submit"
              disabled={isStreaming || !inputQuery.trim()}
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: '#24382F',
                color: '#FBF8F2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0
              }}
              aria-label="Send question"
            >
              <Send size={15} style={{ color: '#C4923E' }} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
