import { useState, useEffect } from 'react';
import {
  X,
  MapPin,
  Calendar,
  Volume2,
  VolumeX,
  CheckCircle,
  Download,
  Compass,
  Route,
  Check,
  ArrowUpRight
} from 'lucide-react';
import { Festival } from '../types';
import { SUPPORTED_INDIC_LANGUAGES } from '../types/ai';
import { getFestivalRating } from '../data/mockData';
import {
  findRelatedFestivalsBFS,
  encodeGeohash,
  computeFestivalCalendarMeta,
  buildGoogleCalendarUrl,
  generateIcsContent,
  downloadIcsFile
} from '../utils/algorithms';
import { speakWithSarvamBulbulV4, stopSarvamVoice } from '../utils/sarvamVoice';
import { useTranslation } from '../hooks/useTranslation';
import { useLanguage } from '../context/LanguageContext';
import { StarRating } from './StarRating';
import { ImageWithFallback } from './figma/ImageWithFallback';

interface FestivalDetailProps {
  festival: Festival;
  allFestivals?: Festival[];
  onSelectFestival?: (festival: Festival) => void;
  onClose: () => void;
  onLocateOnMap?: (festival: Festival) => void;
  isBookmarked?: boolean;
  onToggleBookmark?: (festivalId: string) => void;
  onRateFestival?: (festivalId: string, stars: number) => void;
}

export function FestivalDetail({
  festival,
  allFestivals = [],
  onSelectFestival,
  onClose,
  onLocateOnMap,
  isBookmarked = false,
  onToggleBookmark,
  onRateFestival
}: FestivalDetailProps) {
  const { t, tRegion, tState, tFestivalName, currentLanguageInfo } = useLanguage();
  const { stars, rating } = getFestivalRating(festival);
  const relatedNodes = findRelatedFestivalsBFS(festival, allFestivals, 3);
  const geohash = encodeGeohash(festival.location.lat, festival.location.lng, 6);
  const calendarMeta = computeFestivalCalendarMeta(festival, new Date(), new Date().getFullYear());

  const [activeTab, setActiveTab] = useState<'overview' | 'traditions' | 'stories' | 'travel'>('overview');
  const [isPlayingNarrator, setIsPlayingNarrator] = useState(false);
  const [speakingPhraseIdx, setSpeakingPhraseIdx] = useState<number | null>(null);
  const [narrationMode, setNarrationMode] = useState<'full' | 'story' | 'etiquette'>('full');
  const [downloaded, setDownloaded] = useState(false);
  const [targetLang, setTargetLang] = useState<string>(
    currentLanguageInfo.bcp47 === 'en-IN' ? 'hi-IN' : currentLanguageInfo.bcp47
  );
  const { translation: storyTranslation, isTranslating, translationError, translate } = useTranslation();

  useEffect(() => {
    if (currentLanguageInfo.bcp47 && currentLanguageInfo.bcp47 !== 'en-IN') {
      setTargetLang(currentLanguageInfo.bcp47);
    }
  }, [currentLanguageInfo.bcp47]);

  useEffect(() => {
    return () => {
      stopSarvamVoice();
    };
  }, []);

  const handleToggleNarrator = () => {
    stopSarvamVoice();
    setSpeakingPhraseIdx(null);

    if (isPlayingNarrator) {
      setIsPlayingNarrator(false);
      return;
    }

    let script = '';
    if (narrationMode === 'full') {
      script = `${festival.name}, celebrated in ${festival.location.place} during ${festival.dates}. ${festival.description} Folk Story: ${festival.culturalContext.folkStory} Ritual Significance: ${festival.culturalContext.ritualSignificance}`;
    } else if (narrationMode === 'story') {
      script = `Folk Story and History of ${festival.name}: ${festival.culturalContext.folkStory} ${festival.culturalContext.historicalImportance}`;
    } else {
      script = `Cultural Etiquette for visiting ${festival.name}: ${festival.culturalContext.etiquette.join('. ')}`;
    }

    setIsPlayingNarrator(true);
    void speakWithSarvamBulbulV4({
      text: script,
      languageCode: storyTranslation?.targetLanguage || 'en-IN',
      onStart: () => setIsPlayingNarrator(true),
      onEnd: () => setIsPlayingNarrator(false),
      onError: () => {}
    });
  };

  const handleSpeakPhrase = (
    phraseObj: { phrase: string; translation: string; pronunciation: string },
    idx: number
  ) => {
    stopSarvamVoice();
    setIsPlayingNarrator(false);

    if (speakingPhraseIdx === idx) {
      setSpeakingPhraseIdx(null);
      return;
    }

    setSpeakingPhraseIdx(idx);
    void speakWithSarvamBulbulV4({
      text: `${phraseObj.phrase}. Pronounced: ${phraseObj.pronunciation}. Meaning: ${phraseObj.translation}.`,
      languageCode: 'en-IN',
      onStart: () => setSpeakingPhraseIdx(idx),
      onEnd: () => setSpeakingPhraseIdx(null),
      onError: () => {}
    });
  };

  const handleDownloadOfflineGuide = () => {
    const content = `============================================================
CULTURELENS · THE LIVING ATLAS OF INDIA — FIELD GUIDE
============================================================
Festival: ${festival.name}
Region / State: ${festival.region} India — ${festival.state}
Location: ${festival.location.place} (${festival.location.lat}°N, ${festival.location.lng}°E)
Dates: ${festival.dates}
Category: ${festival.category}
Verification: ${festival.verified ? 'Community & AI Verified' : 'Pending'} (${festival.aiConfidence}% Confidence)

OVERVIEW
--------
${festival.description}

FOLK STORY & LEGEND
-------------------
${festival.culturalContext.folkStory}

HISTORICAL IMPORTANCE
---------------------
${festival.culturalContext.historicalImportance}

RITUAL SIGNIFICANCE
-------------------
${festival.culturalContext.ritualSignificance}

TRAVEL & VISITOR ETIQUETTE
--------------------------
${festival.culturalContext.etiquette.map((e, i) => `${i + 1}. ${e}`).join('\n')}

REGIONAL LEXICON PHRASES
------------------------
${festival.culturalContext.regionalPhrases
  .map((p) => `• "${p.phrase}" (${p.pronunciation}) — ${p.translation}`)
  .join('\n')}
============================================================
`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${festival.name.toLowerCase().replace(/\s+/g, '-')}-living-atlas-guide.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 3000);
  };

  const contentTabs = [
    { id: 'overview' as const, label: 'Overview' },
    { id: 'traditions' as const, label: 'Traditions' },
    { id: 'stories' as const, label: 'Stories' },
    { id: 'travel' as const, label: 'Travel Info' }
  ];

  return (
    <div className="cl-modal-overlay" onClick={onClose}>
      <div className="cl-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Immersive Photography Header */}
        <div style={{ position: 'relative', height: '280px', overflow: 'hidden' }}>
          <ImageWithFallback
            src={festival.imageUrl}
            alt={festival.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(to top, rgba(30, 36, 54, 0.94) 0%, rgba(30, 36, 54, 0.42) 55%, rgba(30, 36, 54, 0.12) 100%)'
            }}
          />

          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              position: 'absolute',
              top: '16px',
              right: '16px',
              width: '36px',
              height: '36px',
              borderRadius: '999px',
              backgroundColor: 'rgba(247, 242, 232, 0.92)',
              color: '#1D352D',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <X size={19} strokeWidth={1.9} />
          </button>

          <div
            style={{
              position: 'absolute',
              bottom: '20px',
              left: '24px',
              right: '24px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '16px'
            }}
          >
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                <span
                  style={{
                    padding: '4px 12px',
                    borderRadius: '999px',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    backgroundColor: '#B9573C',
                    color: '#F7F2E8'
                  }}
                >
                  {festival.category}
                </span>
                <span
                  style={{
                    padding: '4px 12px',
                    borderRadius: '999px',
                    fontSize: '11.5px',
                    backgroundColor: 'rgba(247, 242, 232, 0.2)',
                    color: '#F7F2E8',
                    border: '1px solid rgba(247, 242, 232, 0.28)'
                  }}
                >
                  {tRegion(festival.region)} · {tState(festival.state)}
                </span>
              </div>

              <h1
                className="cl-serif"
                style={{ fontSize: '34px', fontWeight: 600, color: '#F7F2E8', margin: '0 0 8px 0', lineHeight: 1.15 }}
              >
                {tFestivalName(festival.name)}
              </h1>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '14px', color: '#EDE5D6', fontSize: '13px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <MapPin size={15} style={{ color: '#C99A3B' }} />
                  {festival.location.place}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Calendar size={15} style={{ color: '#C99A3B' }} />
                  {calendarMeta.formattedRange}
                </span>
                <a
                  href={buildGoogleCalendarUrl(festival, calendarMeta)}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: '3px 9px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(247, 242, 232, 0.16)',
                    border: '1px solid rgba(247, 242, 232, 0.3)',
                    color: '#F7F2E8',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    textDecoration: 'none'
                  }}
                >
                  + {t('detail.addToCalendar', 'Google Calendar')}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const ics = generateIcsContent([
                      {
                        festival,
                        startDate: calendarMeta.startDate,
                        endDate: calendarMeta.endDate,
                        predictionMethod: calendarMeta.predictionMethod,
                        dateStatus: calendarMeta.dateStatus,
                        tithiName: calendarMeta.tithiName
                      }
                    ]);
                    downloadIcsFile(`${festival.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`, ics);
                  }}
                  style={{
                    padding: '3px 9px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(247, 242, 232, 0.16)',
                    border: '1px solid rgba(247, 242, 232, 0.3)',
                    color: '#F7F2E8',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  .ics
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {onLocateOnMap && (
                <button
                  onClick={() => onLocateOnMap(festival)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '10px',
                    backgroundColor: '#F7F2E8',
                    color: '#1D352D',
                    border: 'none',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Compass size={15} style={{ color: '#B9573C' }} />
                  <span>Locate in Atlas</span>
                </button>
              )}
              {onToggleBookmark && (
                <button
                  onClick={() => onToggleBookmark(festival.id)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '10px',
                    backgroundColor: isBookmarked ? '#1D352D' : '#B9573C',
                    color: '#F7F2E8',
                    border: 'none',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Route size={15} />
                  <span>{isBookmarked ? 'Saved in Route' : 'Save to Route'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Persistent "Listen to the story" Audio Control Bar */}
        <div
          style={{
            backgroundColor: '#1D352D',
            color: '#F7F2E8',
            padding: '14px 24px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            borderBottom: '1px solid rgba(201,154,59,0.3)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              onClick={handleToggleNarrator}
              aria-label="Listen to the story"
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '999px',
                backgroundColor: '#B9573C',
                color: '#F7F2E8',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0
              }}
            >
              {isPlayingNarrator ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="cl-serif" style={{ fontSize: '16px', fontWeight: 600 }}>
                  {t('detail.listenTitle', 'Listen to the story')}
                </span>
                {isPlayingNarrator && (
                  <span
                    style={{
                      fontSize: '10px',
                      padding: '2px 8px',
                      borderRadius: '999px',
                      backgroundColor: '#B9573C',
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em'
                    }}
                  >
                    {t('detail.speakingNow', 'Speaking Now')}
                  </span>
                )}
              </div>
              <p style={{ fontSize: '12px', color: '#EDE5D6', opacity: 0.85, margin: 0 }}>
                {t('detail.listenSub', 'The Local Narrator · Oral history, rituals & visitor etiquette')}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <select
              value={narrationMode}
              onChange={(e) => {
                if (isPlayingNarrator && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                  setIsPlayingNarrator(false);
                }
                setNarrationMode(e.target.value as any);
              }}
              style={{
                padding: '7px 12px',
                fontSize: '12px',
                backgroundColor: 'rgba(247,242,232,0.12)',
                border: '1px solid rgba(247,242,232,0.25)',
                borderRadius: '8px',
                color: '#F7F2E8'
              }}
            >
              <option value="full" style={{ color: '#1D352D' }}>Full Living Story</option>
              <option value="story" style={{ color: '#1D352D' }}>Folk Legend &amp; History</option>
              <option value="etiquette" style={{ color: '#1D352D' }}>Visitor Etiquette Only</option>
            </select>

            <button
              onClick={handleToggleNarrator}
              className="cl-btn-primary"
              style={{ padding: '7px 15px', fontSize: '12px', borderRadius: '8px' }}
            >
              {isPlayingNarrator
                ? t('detail.stopAudio', 'Stop Audio')
                : t('detail.playStory', 'Play Story')}
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div style={{ padding: '24px 28px' }}>
          {/* Verification & Coordinates Row */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              marginBottom: '20px',
              paddingBottom: '16px',
              borderBottom: '1px solid #DDD3C2'
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
              {festival.verified && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 12px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: 600,
                    backgroundColor: '#DFE6D8',
                    color: '#1D352D'
                  }}
                >
                  <CheckCircle size={14} />
                  Community &amp; AI Verified · {festival.aiConfidence}% Confidence
                </span>
              )}
              <div
                style={{
                  backgroundColor: '#EDE5D6',
                  padding: '4px 12px',
                  borderRadius: '999px',
                  border: '1px solid #DDD3C2'
                }}
              >
                <StarRating
                  stars={stars}
                  rating={rating}
                  interactive={true}
                  onRate={(newStars) => onRateFestival?.(festival.id, newStars)}
                />
              </div>

              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <select
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  aria-label="Translate story language"
                  style={{
                    padding: '4px 8px',
                    borderRadius: '8px',
                    border: '1px solid #DDD3C2',
                    backgroundColor: '#FBF8F2',
                    fontSize: '12px',
                    color: '#1D352D'
                  }}
                >
                  {SUPPORTED_INDIC_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={isTranslating}
                  onClick={() =>
                    translate({
                      recordId: festival.id,
                      recordType: 'tradition',
                      sourceLanguageCode: 'en-IN',
                      targetLanguageCode: targetLang,
                      inputText: `${festival.description}\n\n${festival.culturalContext.folkStory}`,
                      glossaryTerms: [
                        festival.name,
                        ...festival.culturalContext.regionalPhrases.map((p) => p.phrase)
                      ]
                    })
                  }
                  style={{
                    padding: '5px 10px',
                    borderRadius: '8px',
                    border: '1px solid #C2B29B',
                    backgroundColor: '#EDE5D6',
                    color: '#1D352D',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {isTranslating
                    ? t('detail.translating', 'Translating...')
                    : t('detail.translate', 'Translate')}
                </button>
              </div>
            </div>
            <span
              className="cl-mono"
              style={{
                fontSize: '11.5px',
                color: '#7C7467',
                backgroundColor: '#EDE5D6',
                padding: '4px 10px',
                borderRadius: '6px'
              }}
            >
              {festival.location.lat.toFixed(4)}° N, {festival.location.lng.toFixed(4)}° E · #{geohash}
            </span>
          </div>

          {storyTranslation?.translatedText && (
            <div
              style={{
                marginBottom: '18px',
                padding: '12px 16px',
                borderRadius: '10px',
                backgroundColor: '#EDE5D6',
                border: '1px solid #C99A3B',
                fontSize: '13.5px',
                color: '#1D352D'
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#B9573C', marginBottom: '4px' }}>
                Sarvam Translate ({storyTranslation.targetLanguage}) · Machine Translation (Original Preserved Below)
              </div>
              <p style={{ margin: 0, lineHeight: 1.55 }}>{storyTranslation.translatedText}</p>
            </div>
          )}
          {translationError && (
            <p style={{ fontSize: '12px', color: '#B9573C', margin: '0 0 12px 0' }}>
              {translationError}
            </p>
          )}

          {/* Subtle Forest-Green Underline Content Tabs */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '28px',
              borderBottom: '1px solid #DDD3C2',
              marginBottom: '22px',
              overflowX: 'auto'
            }}
          >
            {contentTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    padding: '0 0 12px 0',
                    fontSize: '14px',
                    fontWeight: isActive ? 600 : 500,
                    color: isActive ? '#1D352D' : '#7C7467',
                    background: 'transparent',
                    border: 'none',
                    borderBottom: isActive ? '2.5px solid #1D352D' : '2.5px solid transparent',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          {activeTab === 'overview' && (
            <div style={{ marginBottom: '26px' }}>
              <p style={{ fontSize: '15.5px', color: '#1D352D', lineHeight: 1.65, margin: '0 0 18px 0' }}>
                {festival.description}
              </p>
              <div
                style={{
                  padding: '18px 20px',
                  borderRadius: '14px',
                  backgroundColor: '#EDE5D6',
                  border: '1px solid #DDD3C2'
                }}
              >
                <span style={{ fontSize: '10.5px', letterSpacing: '0.16em', color: '#B9573C', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                  HISTORICAL CONTEXT
                </span>
                <h3 className="cl-serif" style={{ fontSize: '19px', fontWeight: 600, color: '#1D352D', margin: '0 0 6px 0' }}>
                  Origins &amp; Cultural Continuity
                </h3>
                <p style={{ fontSize: '13.5px', color: '#4E4940', lineHeight: 1.6, margin: 0 }}>
                  {festival.culturalContext.historicalImportance}
                </p>
              </div>
            </div>
          )}

          {activeTab === 'traditions' && (
            <div
              style={{
                padding: '20px',
                borderRadius: '14px',
                backgroundColor: '#EDE5D6',
                border: '1px solid #DDD3C2',
                marginBottom: '26px'
              }}
            >
              <span style={{ fontSize: '10.5px', letterSpacing: '0.16em', color: '#B9573C', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                SACRED PRACTICES
              </span>
              <h3 className="cl-serif" style={{ fontSize: '20px', fontWeight: 600, color: '#1D352D', margin: '0 0 8px 0' }}>
                Ritual Significance &amp; Observances
              </h3>
              <p style={{ fontSize: '14px', color: '#1D352D', lineHeight: 1.65, margin: 0 }}>
                {festival.culturalContext.ritualSignificance}
              </p>
            </div>
          )}

          {activeTab === 'stories' && (
            <div
              style={{
                padding: '20px',
                borderRadius: '14px',
                backgroundColor: '#EDE5D6',
                border: '1px solid #DDD3C2',
                marginBottom: '26px'
              }}
            >
              <span style={{ fontSize: '10.5px', letterSpacing: '0.16em', color: '#B9573C', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                ORAL FOLKLORE
              </span>
              <h3 className="cl-serif" style={{ fontSize: '20px', fontWeight: 600, color: '#1D352D', margin: '0 0 8px 0' }}>
                The Living Legend of {festival.name}
              </h3>
              <p style={{ fontSize: '14px', color: '#1D352D', lineHeight: 1.65, margin: 0 }}>
                {festival.culturalContext.folkStory}
              </p>
            </div>
          )}

          {activeTab === 'travel' && (
            <div
              style={{
                padding: '20px',
                borderRadius: '14px',
                backgroundColor: '#EDE5D6',
                border: '1px solid #DDD3C2',
                marginBottom: '26px'
              }}
            >
              <span style={{ fontSize: '10.5px', letterSpacing: '0.16em', color: '#B9573C', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                RESPECTFUL PARTICIPATION
              </span>
              <h3 className="cl-serif" style={{ fontSize: '20px', fontWeight: 600, color: '#1D352D', margin: '0 0 12px 0' }}>
                Visitor Etiquette &amp; Field Guidelines
              </h3>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {festival.culturalContext.etiquette.map((item, index) => (
                  <li key={index} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '13.5px', color: '#1D352D' }}>
                    <CheckCircle size={16} style={{ color: '#1D352D', marginTop: '2px', flexShrink: 0 }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Regional Lexicon Section */}
          <div
            style={{
              padding: '20px',
              borderRadius: '14px',
              backgroundColor: '#EDE5D6',
              border: '1px solid #DDD3C2',
              marginBottom: '26px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
              <div>
                <span style={{ fontSize: '10px', letterSpacing: '0.16em', color: '#7C7467', display: 'block' }}>
                  REGIONAL EXPRESSIONS &amp; PRONUNCIATION
                </span>
                <h3 className="cl-serif" style={{ fontSize: '19px', fontWeight: 600, color: '#1D352D', margin: 0 }}>
                  Local Phrases &amp; Greetings
                </h3>
              </div>
              <span
                style={{
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  backgroundColor: '#FBF9F4',
                  color: '#1D352D',
                  border: '1px solid #DDD3C2'
                }}
              >
                {festival.culturalContext.regionalPhrases.length} Expressions
              </span>
            </div>

            <div className="cl-grid-3" style={{ gap: '12px' }}>
              {festival.culturalContext.regionalPhrases.map((phrase, index) => {
                const isSpeakingThis = speakingPhraseIdx === index;
                return (
                  <div
                    key={index}
                    style={{
                      backgroundColor: '#FBF9F4',
                      padding: '14px',
                      borderRadius: '12px',
                      border: '1px solid #DDD3C2',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
                        <span className="cl-serif" style={{ fontSize: '18px', fontWeight: 600, color: '#1D352D' }}>
                          {phrase.phrase}
                        </span>
                        <button
                          onClick={() => handleSpeakPhrase(phrase, index)}
                          style={{
                            padding: '4px 9px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            border: 'none',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            backgroundColor: isSpeakingThis ? '#B9573C' : '#EDE5D6',
                            color: isSpeakingThis ? '#F7F2E8' : '#1D352D'
                          }}
                        >
                          <Volume2 size={12} />
                          <span>{isSpeakingThis ? 'Playing' : 'Listen'}</span>
                        </button>
                      </div>
                      <p style={{ fontSize: '12.5px', color: '#4E4940', margin: '0 0 8px 0' }}>{phrase.translation}</p>
                    </div>
                    <p
                      className="cl-mono"
                      style={{
                        fontSize: '11px',
                        color: '#B9573C',
                        backgroundColor: '#EDE5D6',
                        padding: '3px 8px',
                        borderRadius: '4px',
                        margin: 0
                      }}
                    >
                      /{phrase.pronunciation}/
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Connected Traditions (Knowledge Graph BFS) */}
          {relatedNodes.length > 0 && (
            <div style={{ marginBottom: '22px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <h4 className="cl-serif" style={{ fontSize: '17px', fontWeight: 600, color: '#1D352D', margin: 0 }}>
                  Connected Traditions in the Atlas (Knowledge Graph BFS)
                </h4>
              </div>
              <div className="cl-grid-3" style={{ gap: '12px' }}>
                {relatedNodes.map((node) => (
                  <button
                    key={node.festival.id}
                    onClick={() => onSelectFestival?.(node.festival)}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '12px',
                      backgroundColor: '#FBF9F4',
                      border: '1px solid #DDD3C2',
                      textAlign: 'left',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '3px' }}>
                      <span className="cl-serif" style={{ fontSize: '15.5px', fontWeight: 600, color: '#1D352D' }}>
                        {node.festival.name}
                      </span>
                      <ArrowUpRight size={14} style={{ color: '#B9573C' }} />
                    </div>
                    <span style={{ fontSize: '11px', color: '#B9573C', display: 'block' }}>
                      {node.relationshipReason}
                    </span>
                    <span style={{ fontSize: '11px', color: '#7C7467', display: 'block' }}>
                      {node.festival.location.place}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Download Field Guide Footer */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              paddingTop: '16px',
              borderTop: '1px solid #DDD3C2'
            }}
          >
            <div>
              <p style={{ fontSize: '13.5px', fontWeight: 600, color: '#1D352D', margin: 0 }}>
                Traveling to a remote valley or sacred grove?
              </p>
              <p style={{ fontSize: '12px', color: '#7C7467', margin: 0 }}>
                Download this verified Cultural Atlas Field Guide (etiquette, GPS coordinates &amp; regional phrases).
              </p>
            </div>
            <button onClick={handleDownloadOfflineGuide} className="cl-btn-secondary" style={{ padding: '8px 16px', fontSize: '12px' }}>
              {downloaded ? (
                <>
                  <Check size={15} />
                  <span>Field Guide Downloaded</span>
                </>
              ) : (
                <>
                  <Download size={15} style={{ color: '#B9573C' }} />
                  <span>Download Field Guide</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
