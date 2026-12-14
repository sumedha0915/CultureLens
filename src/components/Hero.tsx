import { useState, useEffect, useMemo } from 'react';
import {
  ArrowUpRight,
  Volume2,
  VolumeX,
  MapPin,
  Calendar,
  Compass,
  Mic,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Search,
  Sun,
  Moon,
  Clock,
  MessageCircle
} from 'lucide-react';
import image_820011786a311da6c5ee631c8b3a19ab4615d607 from 'figma:asset/820011786a311da6c5ee631c8b3a19ab4615d607.png';
import { Festival } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { romanizeIndicText } from '../services/ai/indicNlp/indicNlpProcessor';
import {
  encodeGeohash,
  computeFestivalCalendarMeta,
  getYearMonthThemes,
  FestivalThemeId
} from '../utils/algorithms';
import { speakWithSarvamBulbulV4, stopSarvamVoice } from '../utils/sarvamVoice';

interface HeroProps {
  festivals?: Festival[];
  onSelectFestival?: (festival: Festival) => void;
  onLocateOnMap?: (festival: Festival) => void;
  onAskAgent?: (festival: Festival) => void;
  onNavigate?: (view: 'home' | 'map' | 'calendar' | 'contribute' | 'dashboard' | 'discovery') => void;
}

const HOME_THEME_FILTERS: {
  id: 'all' | FestivalThemeId;
  label: string;
  color: string;
}[] = [
  { id: 'all', label: 'All', color: '#24382F' },
  { id: 'harvest', label: 'Harvest', color: '#C4923E' },
  { id: 'sacred_grove', label: 'Nature', color: '#24382F' },
  { id: 'folk_dance', label: 'Folk Dance', color: '#A84A32' },
  { id: 'lunar_tithi', label: 'Temple', color: '#23293A' },
  { id: 'desert_craft', label: 'Craft Fairs', color: '#8C4A32' }
];

export function Hero({
  festivals = [],
  onSelectFestival,
  onLocateOnMap,
  onAskAgent,
  onNavigate
}: HeroProps) {
  const { t, tMonth, tRegion, tCategory, tFestivalName, tState } = useLanguage();
  const spotlightList = festivals.slice(0, 6);
  const [deckIdx, setDeckIdx] = useState(0);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [activeRegion, setActiveRegion] = useState<string>('All');
  const [quickFilter, setQuickFilter] = useState<string>('');
  const [now, setNow] = useState<Date>(() => new Date());
  const [calendarYear, setCalendarYear] = useState<number>(() => new Date().getFullYear());
  const [calendarMonthIdx, setCalendarMonthIdx] = useState<number>(() => new Date().getMonth());
  const [calendarThemeFilter, setCalendarThemeFilter] = useState<'all' | FestivalThemeId>('all');

  const currentDeck = spotlightList[deckIdx] || festivals[0];

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => {
      window.clearInterval(timer);
      stopSarvamVoice();
    };
  }, []);

  const handleSpeak = (festival: Festival, e: React.MouseEvent) => {
    e.stopPropagation();

    if (speakingId === festival.id) {
      stopSarvamVoice();
      setSpeakingId(null);
      return;
    }

    setSpeakingId(festival.id);
    void speakWithSarvamBulbulV4({
      text: `${festival.name}, celebrated in ${festival.location.place}. ${festival.culturalContext.folkStory}`,
      onStart: () => setSpeakingId(festival.id),
      onEnd: () => setSpeakingId(null),
      onError: () => {}
    });
  };

  const regions = ['All', 'Northeast', 'North', 'West', 'South', 'Central', 'East'];

  const yearMonthThemes = useMemo(() => getYearMonthThemes(calendarYear), [calendarYear]);

  // Enrich all festivals with calendar & festival-theme metadata for selected year
  const enrichedCalendarFestivals = useMemo(() => {
    return festivals
      .map((festival) => ({
        festival,
        meta: computeFestivalCalendarMeta(festival, now, calendarYear)
      }))
      .filter(({ meta }) => {
        if (calendarThemeFilter !== 'all' && meta.festivalTheme !== calendarThemeFilter) {
          return false;
        }
        return true;
      });
  }, [festivals, calendarThemeFilter, calendarYear, now]);

  const calendarByMonth = useMemo(() => {
    return enrichedCalendarFestivals.reduce((acc, item) => {
      const mIdx = item.meta.monthIndex;
      if (!acc[mIdx]) acc[mIdx] = [];
      acc[mIdx].push(item);
      return acc;
    }, {} as Record<number, typeof enrichedCalendarFestivals>);
  }, [enrichedCalendarFestivals]);

  const activeMonthMeta = yearMonthThemes[calendarMonthIdx];
  const activeMonthFestivals = calendarByMonth[calendarMonthIdx] || [];

  const displayedDispatches = useMemo(() => {
    return festivals
      .filter((f) => {
        if (activeRegion !== 'All' && f.region !== activeRegion) return false;
        if (quickFilter.trim()) {
          const q = quickFilter.toLowerCase();
          const romanQ = romanizeIndicText(quickFilter).toLowerCase();
          const haystack = `${f.name} ${f.state} ${f.category} ${f.location.place}`.toLowerCase();
          return haystack.includes(q) || (romanQ.length >= 2 && haystack.includes(romanQ));
        }
        return true;
      })
      .slice(0, 8);
  }, [festivals, activeRegion, quickFilter]);

  return (
    <div className="cl-container">
      {/* SECTION 1: FIELD JOURNAL SPREAD */}
      <section className="cl-hero-grid" style={{ paddingTop: '24px' }}>
        {/* Left Page: Personal Journal Reflection & Search */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h1 className="cl-hero-headline" style={{ marginTop: 0 }}>
              {t('hero.headlineStart', 'Every tradition has a')}{' '}
              <span className="cl-highlight-yellow" style={{ fontStyle: 'italic' }}>
                {t('hero.headlineHighlight', 'living story.')}
              </span>
            </h1>

            <p className="cl-hero-lead">
              {t('hero.lead', 'Discover India’s regional festivals, sacred groves, and oral histories — preserved with local communities.')}
            </p>

            {/* Fountain-Pen Handwritten Margin Reflection */}
            <div
              className="cl-hand-caveat"
              style={{
                fontSize: '21px',
                color: '#7A3E2C',
                borderLeft: '2.5px solid #A84A32',
                paddingLeft: '14px',
                marginBottom: '18px'
              }}
            >
              {t('hero.quote', '“Verified with temple custodians, oral historians & regional almanacs.”')}
            </div>

            {/* Archival Search Input */}
            <div className="cl-omni-search">
              <Search size={17} style={{ color: '#A84A32', flexShrink: 0 }} />
              <input
                type="text"
                value={quickFilter}
                onChange={(e) => setQuickFilter(e.target.value)}
                placeholder={t('hero.searchPlaceholder', 'Search field notes by ritual, state, or Indic script...')}
              />
              <button
                onClick={() => onNavigate?.('discovery')}
                className="cl-btn-forest"
                style={{ padding: '8px 15px', fontSize: '14px' }}
              >
                {t('hero.indexSearch', 'Index Search ↗')}
              </button>
            </div>

            {/* Primary Journal Actions */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '12px',
                marginTop: '22px'
              }}
            >
              <button onClick={() => onNavigate?.('map')} className="cl-btn-primary">
                <span>{t('hero.openMap', 'Open Cartographic Map')}</span>
                <ArrowUpRight size={16} />
              </button>

              <button onClick={() => onNavigate?.('calendar')} className="cl-btn-secondary">
                <Calendar size={15} style={{ color: '#A84A32' }} />
                <span>{t('hero.almanacBtn', 'Ritu & Festival Almanac')}</span>
              </button>

              <button onClick={() => onNavigate?.('contribute')} className="cl-btn-secondary">
                <Mic size={15} style={{ color: '#24382F' }} />
                <span>{t('hero.contributeBtn', 'Contribute a Field Note')}</span>
              </button>
            </div>
          </div>

          {/* Fountain-Pen Signature & Folk Emblem Cutout Footer */}
          <div
            style={{
              marginTop: '26px',
              paddingTop: '14px',
              borderTop: '1px dashed #D8CBB8',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: '1 1 260px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  border: '1px solid #C2B29B',
                  backgroundColor: '#FBF8F2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <img
                  src={image_820011786a311da6c5ee631c8b3a19ab4615d607}
                  alt="CultureLens Original Logo"
                  style={{ width: '30px', height: '30px', objectFit: 'contain' }}
                />
              </div>
              <span
                style={{
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  fontSize: '14.5px',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  color: '#5C5044',
                  textTransform: 'uppercase'
                }}
              >
                Preserving Oral Histories · Regional Lexicons · Sacred Ecology
              </span>
            </div>
            <span
              className="cl-hand-caveat"
              style={{
                fontSize: '23px',
                color: '#24382F'
              }}
            >
              — CultureLens · The Living Atlas
            </span>
          </div>
        </div>

        {/* Right Page: Mounted Archival Photograph Plate */}
        {currentDeck && (
          <div className="cl-deck-card">
            <div
              className="cl-deck-media"
              onClick={() => onSelectFestival?.(currentDeck)}
              style={{ cursor: 'pointer' }}
            >
              <img src={currentDeck.imageUrl} alt={currentDeck.name} />
              <div
                style={{
                  position: 'absolute',
                  top: '12px',
                  left: '12px',
                  right: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px'
                }}
              >
                <span
                  className="cl-mono"
                  style={{
                    padding: '4px 10px',
                    borderRadius: '4px',
                    fontSize: '10.5px',
                    backgroundColor: 'rgba(251, 248, 242, 0.92)',
                    color: '#2A231D',
                    border: '1px solid #C2B29B'
                  }}
                >
                  {currentDeck.location.lat.toFixed(2)}°N, {currentDeck.location.lng.toFixed(2)}°E · #{encodeGeohash(currentDeck.location.lat, currentDeck.location.lng, 5)}
                </span>

                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontWeight: 600,
                    backgroundColor: '#24382F',
                    color: '#FBF8F2',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <CheckCircle2 size={12} style={{ color: '#C4923E' }} />
                  Verified ({currentDeck.aiConfidence}%)
                </span>
              </div>
            </div>

            <div className="cl-deck-body">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span
                  className="cl-mono"
                  style={{
                    fontSize: '10.5px',
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: '#A84A32',
                    fontWeight: 700
                  }}
                >
                  PLATE 0{deckIdx + 1} / 0{spotlightList.length} · {currentDeck.region} INDIA
                </span>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    onClick={() =>
                      setDeckIdx((prev) => (prev - 1 + spotlightList.length) % spotlightList.length)
                    }
                    aria-label="Previous entry"
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '6px',
                      border: '1px solid #C2B29B',
                      background: '#F6F1E7',
                      color: '#2A231D',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <button
                    onClick={() => setDeckIdx((prev) => (prev + 1) % spotlightList.length)}
                    aria-label="Next entry"
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '6px',
                      border: '1px solid #C2B29B',
                      background: '#F6F1E7',
                      color: '#2A231D',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>

              <h2
                className="cl-serif"
                onClick={() => onSelectFestival?.(currentDeck)}
                style={{
                  fontSize: '32px',
                  fontWeight: 400,
                  color: '#2A231D',
                  margin: 0,
                  cursor: 'pointer'
                }}
              >
                {currentDeck.name}
              </h2>

              {currentDeck.culturalContext.regionalPhrases[0] && (
                <div
                  className="cl-hand-caveat"
                  style={{
                    fontSize: '21px',
                    color: '#7A3E2C'
                  }}
                >
                  “{currentDeck.culturalContext.regionalPhrases[0].phrase}” —{' '}
                  {currentDeck.culturalContext.regionalPhrases[0].translation}
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '12px',
                  fontSize: '14.5px',
                  color: '#5C5044'
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <MapPin size={14} style={{ color: '#A84A32' }} />
                  {currentDeck.location.place}
                </span>
                <span>·</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Calendar size={14} style={{ color: '#C4923E' }} />
                  {currentDeck.dates}
                </span>
              </div>

              <p
                style={{
                  fontSize: '15.5px',
                  color: '#5C5044',
                  lineHeight: 1.65,
                  margin: '2px 0 8px 0'
                }}
              >
                {currentDeck.description}
              </p>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  paddingTop: '12px',
                  borderTop: '1px dashed #D8CBB8'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    onClick={(e) => handleSpeak(currentDeck, e)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      padding: '8px 14px',
                      borderRadius: '6px',
                      border: '1px solid #24382F',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: 600,
                      backgroundColor: speakingId === currentDeck.id ? '#A84A32' : '#24382F',
                      color: '#FBF8F2'
                    }}
                  >
                    {speakingId === currentDeck.id ? (
                      <>
                        <VolumeX size={14} />
                        <span>Pause Recording</span>
                      </>
                    ) : (
                      <>
                        <Volume2 size={14} style={{ color: '#C4923E' }} />
                        <span>Listen to Story</span>
                      </>
                    )}
                  </button>

                  {onAskAgent && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onAskAgent(currentDeck);
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 13px',
                        borderRadius: '6px',
                        border: '1px solid #A84A32',
                        backgroundColor: '#EFE7D8',
                        color: '#2A231D',
                        fontSize: '14px',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      <MessageCircle size={14} style={{ color: '#A84A32' }} />
                      <span>Field Guide</span>
                    </button>
                  )}
                </div>

                <button
                  onClick={() => onSelectFestival?.(currentDeck)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#A84A32',
                    fontSize: '14.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <span>Read Full Folio</span>
                  <ArrowUpRight size={15} />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* SECTION 2: ARCHIVAL LEDGER TELEMETRY WITH DIE-CUT STICKER STAMPS */}
      <section className="cl-telemetry-grid">
        <div>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
            <div>
              <span
                className="cl-mono"
                style={{ fontSize: '11.5px', color: '#7D7062', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'block' }}
              >
                Catalogued Folios
              </span>
              <span className="cl-serif" style={{ fontSize: '30px', fontWeight: 500, color: '#2A231D', display: 'block' }}>
                {festivals.length} {t('hero.statTraditions', 'Verified Traditions')}
              </span>
              <span style={{ fontSize: '14.5px', color: '#5C5044', display: 'block' }}>
                Oral histories &amp; ritual etiquette
              </span>
            </div>
            <img
              src="/stickers/ornate-elephant.png"
              alt=""
              aria-hidden="true"
              className="cl-sticker-cutout"
              style={{ width: '62px', height: 'auto', flexShrink: 0, transform: 'rotate(4deg)' }}
            />
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
            <div>
              <span
                className="cl-mono"
                style={{ fontSize: '11.5px', color: '#7D7062', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'block' }}
              >
                Cartographic Span
              </span>
              <span className="cl-serif" style={{ fontSize: '30px', fontWeight: 500, color: '#2A231D', display: 'block' }}>
                16 {t('hero.statStates', 'States & UTs')}
              </span>
              <span style={{ fontSize: '14.5px', color: '#5C5044', display: 'block' }}>
                Haversine + Base32 Geohash indexed
              </span>
            </div>
            <img
              src="/stickers/auto-rickshaw.png"
              alt=""
              aria-hidden="true"
              className="cl-sticker-cutout"
              style={{ width: '64px', height: 'auto', flexShrink: 0, transform: 'rotate(-4deg)' }}
            />
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
            <div>
              <span
                className="cl-mono"
                style={{ fontSize: '11.5px', color: '#7D7062', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'block' }}
              >
                Linguistic Fieldwork
              </span>
              <span className="cl-serif" style={{ fontSize: '30px', fontWeight: 500, color: '#2A231D', display: 'block' }}>
                15+ {t('hero.statLanguages', 'Regional Languages')}
              </span>
              <span style={{ fontSize: '14.5px', color: '#5C5044', display: 'block' }}>
                Dialect glossaries &amp; voice notes
              </span>
            </div>
            <img
              src="/stickers/tabla-pair.png"
              alt=""
              aria-hidden="true"
              className="cl-sticker-cutout"
              style={{ width: '56px', height: 'auto', flexShrink: 0, transform: 'rotate(5deg)' }}
            />
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
            <div>
              <span
                className="cl-mono"
                style={{ fontSize: '11.5px', color: '#7D7062', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'block' }}
              >
                Custodian Confidence
              </span>
              <span className="cl-serif" style={{ fontSize: '34px', fontWeight: 400, color: '#A84A32', display: 'block' }}>
                93.4% Mean
              </span>
              <span style={{ fontSize: '14.5px', color: '#5C5044', display: 'block' }}>
                Community &amp; elder verified
              </span>
            </div>
            <img
              src="/stickers/twin-elephants.png"
              alt=""
              aria-hidden="true"
              className="cl-sticker-cutout"
              style={{ width: '52px', height: 'auto', flexShrink: 0, transform: 'rotate(-5deg)' }}
            />
          </div>
        </div>
      </section>

      {/* SECTION 2.5: FIELD JOURNAL RITU & FESTIVAL-THEMED ALMANAC */}
      <section
        style={{
          marginTop: '36px',
          marginBottom: '48px',
          padding: '30px',
          borderRadius: '16px',
          backgroundColor: '#FBF8F2',
          border: '1px solid #D8CBB8',
          boxShadow: '0 8px 26px rgba(42, 35, 29, 0.05)'
        }}
      >
        {/* Kalamkari Folk Dancers Cutout Frieze Accent */}
        <div
          style={{
            marginBottom: '18px',
            borderRadius: '10px',
            overflow: 'hidden',
            border: '1px solid #D8CBB8',
            backgroundColor: '#A84A32',
            height: '44px',
            backgroundImage: 'url(/stickers/folk-dancers-ribbon.png)',
            backgroundRepeat: 'repeat-x',
            backgroundSize: 'auto 44px'
          }}
          aria-hidden="true"
        />
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '16px',
            marginBottom: '20px'
          }}
        >
          <div>
            <span
              className="cl-mono"
              style={{
                fontSize: '12px',
                letterSpacing: '0.14em',
                color: '#A84A32',
                fontWeight: 700,
                display: 'block',
                marginBottom: '4px',
                textTransform: 'uppercase'
              }}
            >
              SEASONAL RITU &amp; PANCHANG TITHI PLANNER
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h2
                className="cl-serif"
                style={{ fontSize: '40px', fontWeight: 400, color: '#2A231D', margin: '0 0 6px 0' }}
              >
                {t('hero.almanacHeading', 'Field Almanac & Festival Themes')}
              </h2>
              <img
                src="/stickers/peacock-stamp.png"
                alt=""
                aria-hidden="true"
                className="cl-sticker-cutout"
                style={{ width: '42px', height: 'auto', transform: 'rotate(5deg)' }}
              />
            </div>
            <p style={{ fontSize: '16.5px', color: '#5C5044', margin: 0, lineHeight: 1.6 }}>
              A month-by-month cultural diary organized around India’s six seasonal Ritus, Purnima full moons, and ritual themes.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <select
              value={calendarYear}
              onChange={(e) => setCalendarYear(Number(e.target.value))}
              aria-label="Select almanac year"
              style={{
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid #C2B29B',
                backgroundColor: '#EFE7D8',
                color: '#24382F',
                fontSize: '13.5px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {[2025, 2026, 2027, 2028, 2029, 2030].map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                setCalendarYear(now.getFullYear());
                setCalendarMonthIdx(now.getMonth());
              }}
              style={{
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid #A84A32',
                backgroundColor: '#FBF8F2',
                color: '#A84A32',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {t('calendar.today', 'Today')}
            </button>
            <button
              onClick={() => onNavigate?.('calendar')}
              className="cl-btn-forest"
              style={{ padding: '11px 18px', fontSize: '14.5px' }}
            >
              <Calendar size={15} style={{ color: '#C4923E' }} />
              <span>{t('hero.viewFullCalendar', 'Open Full Calendar →')}</span>
              <ArrowUpRight size={15} />
            </button>
          </div>
        </div>

        {/* Festival Theme Filter Pills */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '20px'
          }}
        >
          {HOME_THEME_FILTERS.map((theme) => {
            const active = calendarThemeFilter === theme.id;
            return (
              <button
                key={theme.id}
                onClick={() => setCalendarThemeFilter(theme.id)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '999px',
                  border: active ? `1px solid ${theme.color}` : '1px solid #C2B29B',
                  backgroundColor: active ? theme.color : '#F6F1E7',
                  color: active ? '#FBF8F2' : '#2A231D',
                  fontSize: '14px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer'
                }}
              >
                <span
                  style={{
                    width: '7px',
                    height: '7px',
                    borderRadius: '999px',
                    backgroundColor: active ? '#C4923E' : theme.color
                  }}
                />
                <span>{t(`cat.${theme.id}`, theme.label)}</span>
              </button>
            );
          })}
        </div>

        {/* 12-Month Archival Index Tabs */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(78px, 1fr))',
            gap: '8px',
            marginBottom: '20px'
          }}
        >
          {yearMonthThemes.map((m) => {
            const count = (calendarByMonth[m.index] || []).length;
            const active = calendarMonthIdx === m.index;
            return (
              <button
                key={m.month}
                onClick={() => setCalendarMonthIdx(m.index)}
                style={{
                  padding: '10px 6px',
                  borderRadius: '10px',
                  border: active ? '1.5px solid #24382F' : '1px solid #D8CBB8',
                  backgroundColor: active ? '#24382F' : '#F6F1E7',
                  color: active ? '#FBF8F2' : '#2A231D',
                  cursor: 'pointer',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '2px'
                }}
              >
                <span className="cl-serif" style={{ fontSize: '17px', fontWeight: 600 }}>
                  {tMonth(m.index, true)}
                </span>
                <span
                  style={{
                    fontSize: '9.5px',
                    color: active ? '#C4923E' : '#7D7062',
                    fontWeight: 500
                  }}
                >
                  {m.ritu.split(' ')[0]}
                </span>
                <span
                  className="cl-mono"
                  style={{
                    marginTop: '2px',
                    padding: '1px 7px',
                    borderRadius: '999px',
                    fontSize: '10px',
                    fontWeight: 700,
                    backgroundColor: active ? '#A84A32' : '#EFE7D8',
                    color: active ? '#FBF8F2' : '#5C5044'
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Month Journal Header */}
        <div
          style={{
            backgroundColor: '#EFE7D8',
            color: '#2A231D',
            borderRadius: '12px',
            padding: '18px 22px',
            marginBottom: '20px',
            border: '1px solid #D8CBB8',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px'
          }}
        >
          <div style={{ flex: '1 1 380px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
              <span
                className="cl-mono"
                style={{
                  padding: '2px 9px',
                  borderRadius: '4px',
                  backgroundColor: '#24382F',
                  color: '#FBF8F2',
                  fontSize: '10px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em'
                }}
              >
                {activeMonthMeta.ritu}
              </span>
              <span
                className="cl-hand-caveat"
                style={{ fontSize: '20px', color: '#7A3E2C' }}
              >
                Lunar Masa: {activeMonthMeta.hinduMasa}
              </span>
            </div>
            <h3
              className="cl-serif"
              style={{ fontSize: '28px', fontWeight: 400, color: '#2A231D', margin: '0 0 6px 0' }}
            >
              {tMonth(calendarMonthIdx)} {calendarYear} — {activeMonthMeta.themeTitle}
            </h3>
            <p style={{ fontSize: '15.5px', color: '#5C5044', margin: 0, lineHeight: 1.6 }}>
              {activeMonthMeta.themeSubtitle}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
                backgroundColor: '#FBF8F2',
                border: '1px solid #D8CBB8',
                fontSize: '12px',
                fontWeight: 600,
                color: '#2A231D',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Sun size={14} style={{ color: '#C4923E' }} />
              {t('calendar.purnima', 'Purnima')}: {tMonth(calendarMonthIdx, true)} {activeMonthMeta.purnimaDay}
            </span>
            <span
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
                backgroundColor: '#FBF8F2',
                border: '1px solid #D8CBB8',
                fontSize: '12px',
                fontWeight: 600,
                color: '#2A231D',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Moon size={14} style={{ color: '#A84A32' }} />
              {t('calendar.amavasya', 'Amavasya')}: {tMonth(calendarMonthIdx, true)} {activeMonthMeta.amavasyaDay}
            </span>
          </div>
        </div>

        {/* Active Month Festival Date Cards */}
        {activeMonthFestivals.length > 0 ? (
          <div className="cl-grid-3" style={{ gap: '16px' }}>
            {activeMonthFestivals.map(({ festival, meta }) => (
              <div
                key={festival.id}
                onClick={() => onSelectFestival?.(festival)}
                style={{
                  backgroundColor: '#F6F1E7',
                  border: '1px solid #D8CBB8',
                  borderRadius: '12px',
                  padding: '16px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px'
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '10px',
                      marginBottom: '10px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {/* Archival Date Stamp */}
                      <div
                        className="cl-mono"
                        style={{
                          padding: '6px 10px',
                          borderRadius: '8px',
                          backgroundColor: meta.themeColor,
                          color: '#FBF8F2',
                          textAlign: 'center',
                          minWidth: '56px',
                          flexShrink: 0
                        }}
                      >
                        <span style={{ display: 'block', fontSize: '9px', opacity: 0.9 }}>
                          {tMonth(calendarMonthIdx, true).toUpperCase()}
                        </span>
                        <span style={{ fontSize: '12.5px', fontWeight: 700 }}>
                          {meta.startDay === meta.endDay
                            ? meta.startDay
                            : `${meta.startDay}–${meta.endDay}`}
                        </span>
                      </div>

                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap', marginBottom: '3px' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 8px',
                              borderRadius: '4px',
                              backgroundColor: '#EFE7D8',
                              color: '#5C5044',
                              fontSize: '12px',
                              fontWeight: 600
                            }}
                          >
                            {t(`cat.${meta.festivalTheme}`, meta.themeLabel)}
                          </span>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 7px',
                              borderRadius: '999px',
                              backgroundColor: meta.dateStatus === 'verified' ? '#E3E8DD' : '#F4E5C8',
                              color: meta.dateStatus === 'verified' ? '#24382F' : '#7A5418',
                              fontSize: '10.5px',
                              fontWeight: 700
                            }}
                          >
                            {meta.dateStatus === 'verified'
                              ? t('calendar.verified', 'Verified')
                              : t('calendar.predicted', 'Predicted')}
                          </span>
                        </div>
                        <h4
                          className="cl-serif"
                          style={{
                            fontSize: '23px',
                            fontWeight: 500,
                            color: '#2A231D',
                            margin: 0
                          }}
                        >
                          {tFestivalName(festival.name)}
                        </h4>
                      </div>
                    </div>

                    <span
                      className="cl-mono"
                      style={{
                        padding: '3px 7px',
                        borderRadius: '4px',
                        backgroundColor: '#E3E8DD',
                        color: '#24382F',
                        fontSize: '10px',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        flexShrink: 0
                      }}
                    >
                      <Clock size={10} />~{meta.daysUntil}d
                    </span>
                  </div>

                  <p style={{ fontSize: '16px', color: '#5C5044', lineHeight: 1.55, margin: '0 0 8px 0' }}>
                    {festival.description}
                  </p>
                </div>

                <div
                  style={{
                    paddingTop: '10px',
                    borderTop: '1px dashed #D8CBB8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '14.5px',
                    color: '#7D7062'
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <MapPin size={12} style={{ color: '#A84A32' }} />
                    {festival.location.place}
                  </span>
                  <span style={{ fontWeight: 600, color: '#24382F' }}>{meta.tithiName}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            style={{
              padding: '24px',
              borderRadius: '12px',
              backgroundColor: '#F6F1E7',
              border: '1px dashed #C2B29B',
              textAlign: 'center',
              fontSize: '14px',
              color: '#7D7062'
            }}
          >
            No entries match this theme in {activeMonthMeta.month}. Select &ldquo;All&rdquo; above to view the full month.
          </div>
        )}
      </section>

      {/* SECTION 3: REGIONAL FIELD DISPATCHES */}
      <section>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '16px',
            marginBottom: '22px'
          }}
        >
          <div>
            <span
              className="cl-mono"
              style={{
                fontSize: '12px',
                letterSpacing: '0.14em',
                color: '#A84A32',
                fontWeight: 700,
                display: 'block',
                marginBottom: '4px'
              }}
            >
              {t('hero.regionalNotebooks', 'REGIONAL NOTEBOOKS & AUDIO RECORDINGS')}
            </span>
              <h2
                className="cl-serif"
                style={{ fontSize: '36px', fontWeight: 500, color: '#2A231D', margin: 0 }}
              >
                {t('hero.recentHeading', 'Recent Field Entries by Region')}
              </h2>
          </div>

          {/* Region Filter Pills */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {regions.map((region) => {
              const active = activeRegion === region;
              return (
                <button
                  key={region}
                  onClick={() => setActiveRegion(region)}
                  className={`cl-chip ${active ? 'active' : ''}`}
                >
                  {tRegion(region)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="cl-grid-4">
          {displayedDispatches.map((festival, idx) => {
            const phrase = festival.culturalContext.regionalPhrases[0];
            const isSpeakingThis = speakingId === festival.id;
            const edgeStickers = [
              '/stickers/kathakali-mask.png',
              '/stickers/ghungroo-feet.png',
              '/stickers/botanical-sprig.png',
              '/stickers/peacock-stamp.png',
              '/stickers/tabla-pair.png',
              '/stickers/auto-rickshaw.png'
            ];
            const cardSticker = edgeStickers[idx % edgeStickers.length];
            return (
              <article
                key={festival.id}
                onClick={() => onSelectFestival?.(festival)}
                className="cl-story-card"
                style={{ padding: '10px' }}
              >
                <img
                  src={cardSticker}
                  alt=""
                  aria-hidden="true"
                  className="cl-sticker-cutout"
                  style={{
                    position: 'absolute',
                    top: '-13px',
                    right: '-8px',
                    width: '36px',
                    height: 'auto',
                    transform: idx % 2 === 0 ? 'rotate(8deg)' : 'rotate(-7deg)',
                    zIndex: 12
                  }}
                />
                <div>
                  <div className="cl-story-media" style={{ height: '150px' }}>
                    <img src={festival.imageUrl} alt={festival.name} />
                    <span
                      style={{
                        position: 'absolute',
                        top: '8px',
                        left: '8px',
                        padding: '2px 7px',
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontWeight: 600,
                        backgroundColor: 'rgba(251, 248, 242, 0.94)',
                        color: '#2A231D',
                        border: '1px solid #D8CBB8'
                      }}
                    >
                      {tRegion(festival.region)} · {tState(festival.state)}
                    </span>
                    <span
                      className="cl-mono"
                      style={{
                        position: 'absolute',
                        top: '8px',
                        right: '24px',
                        padding: '2px 7px',
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontWeight: 700,
                        backgroundColor: 'rgba(36, 56, 47, 0.9)',
                        color: '#FBF8F2'
                      }}
                    >
                      {festival.aiConfidence}%
                    </span>
                  </div>

                  <div style={{ padding: '12px 6px 8px' }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '6px',
                        marginBottom: '5px',
                        fontSize: '12.5px',
                        color: '#A84A32',
                        fontWeight: 600
                      }}
                    >
                      <span>{tCategory(festival.category)}</span>
                      <span style={{ color: '#7D7062', fontSize: '11.5px' }}>{festival.dates}</span>
                    </div>

                    <h3
                      className="cl-editorial-title"
                      style={{
                        fontSize: '23px',
                        color: '#2A231D',
                        margin: '0 0 5px 0'
                      }}
                    >
                      {tFestivalName(festival.name)}
                    </h3>

                    {phrase && (
                      <p
                        className="cl-hand-caveat"
                        style={{
                          fontSize: '19px',
                          color: '#7A3E2C',
                          margin: '0 0 6px 0'
                        }}
                      >
                        “{phrase.phrase}” — {phrase.translation}
                      </p>
                    )}

                    <p
                      style={{
                        fontSize: '13.5px',
                        color: '#5C5044',
                        lineHeight: 1.5,
                        margin: 0,
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      }}
                    >
                      {festival.description}
                    </p>
                  </div>
                </div>

                <div
                  style={{
                    padding: '10px 6px 2px',
                    borderTop: '1px dashed #D8CBB8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '6px',
                    fontSize: '12.5px'
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      onClick={(e) => handleSpeak(festival, e)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        border: 'none',
                        background: 'transparent',
                        color: '#A84A32',
                        fontWeight: 600,
                        fontSize: '12.5px',
                        cursor: 'pointer',
                        padding: 0
                      }}
                    >
                      {isSpeakingThis ? <VolumeX size={13} /> : <Volume2 size={13} />}
                      <span>{isSpeakingThis ? t('atlas.stop', 'Stop') : t('hero.audioNote', 'Audio Note')}</span>
                    </button>

                    {onAskAgent && (
                      <button
                        onClick={() => onAskAgent(festival)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          border: 'none',
                          background: 'transparent',
                          color: '#24382F',
                          fontWeight: 600,
                          fontSize: '12.5px',
                          cursor: 'pointer',
                          padding: 0
                        }}
                      >
                        <MessageCircle size={13} style={{ color: '#C4923E' }} />
                        <span>{t('hero.guide', 'Guide')}</span>
                      </button>
                    )}

                    {onLocateOnMap && (
                      <button
                        onClick={() => onLocateOnMap(festival)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          border: 'none',
                          background: 'transparent',
                          color: '#7D7062',
                          fontSize: '12.5px',
                          cursor: 'pointer',
                          padding: 0
                        }}
                      >
                        <Compass size={13} />
                        <span>{t('hero.map', 'Map')}</span>
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => onSelectFestival?.(festival)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px',
                      border: 'none',
                      background: 'transparent',
                      color: '#24382F',
                      fontWeight: 600,
                      fontSize: '12.5px',
                      cursor: 'pointer',
                      padding: 0
                    }}
                  >
                    <span>Read</span>
                    <ArrowUpRight size={13} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
