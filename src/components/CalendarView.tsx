import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  MapPin,
  CheckCircle,
  Compass,
  Clock,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Sun,
  Moon,
  ArrowUpRight,
  LayoutGrid,
  CalendarDays,
  Download,
  CalendarPlus
} from 'lucide-react';
import { Festival } from '../types';
import {
  computeFestivalCalendarMeta,
  getYearMonthThemes,
  getTodayPanchangSnapshot,
  buildGoogleCalendarUrl,
  generateIcsContent,
  downloadIcsFile,
  FestivalThemeId
} from '../utils/algorithms';
import { useLanguage } from '../context/LanguageContext';

interface CalendarViewProps {
  festivals: Festival[];
  onSelectFestival: (festival: Festival) => void;
  onLocateOnMap?: (festival: Festival) => void;
}

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

type MonthMotifKey =
  | 'surya_paddy'
  | 'desert_dunes'
  | 'sal_blossom'
  | 'bihu_pepa'
  | 'himalayan_flags'
  | 'monsoon_lotus'
  | 'terraced_paddy'
  | 'snake_boat'
  | 'floral_mandala'
  | 'sacred_canopy'
  | 'kartik_diya'
  | 'rann_mirror';

interface MonthThemeVisual {
  surfaceBg: string;
  cellBg: string;
  activeCellBg: string;
  selectedCellBg: string;
  emptyBg: string;
  accentColor: string;
  secondaryColor: string;
  accentBorder: string;
  subtleBorder: string;
  badgeBg: string;
  badgeLabel: string;
  motif: MonthMotifKey;
}

const MONTH_THEMED_STYLES: Record<number, MonthThemeVisual> = {
  0: {
    surfaceBg: '#FAF5E8',
    cellBg: '#F4EBDA',
    activeCellBg: '#FBF8F2',
    selectedCellBg: '#EFE3C8',
    emptyBg: 'rgba(239, 231, 216, 0.42)',
    accentColor: '#C4923E',
    secondaryColor: '#24382F',
    accentBorder: '#D6BE8A',
    subtleBorder: '#E5D8BC',
    badgeBg: '#EFE3C6',
    badgeLabel: 'Uttarayana Sun & Harvest Sheaf',
    motif: 'surya_paddy'
  },
  1: {
    surfaceBg: '#F9F3EA',
    cellBg: '#F2E7D8',
    activeCellBg: '#FBF8F2',
    selectedCellBg: '#ECDAC7',
    emptyBg: 'rgba(232, 222, 208, 0.42)',
    accentColor: '#A84A32',
    secondaryColor: '#C4923E',
    accentBorder: '#D8B7A2',
    subtleBorder: '#E6D6C7',
    badgeBg: '#EFE0D5',
    badgeLabel: 'Thar Dunes & Desert Arch',
    motif: 'desert_dunes'
  },
  2: {
    surfaceBg: '#F4F6EE',
    cellBg: '#E9EFE2',
    activeCellBg: '#FBF8F2',
    selectedCellBg: '#DCE5D3',
    emptyBg: 'rgba(227, 232, 221, 0.46)',
    accentColor: '#24382F',
    secondaryColor: '#A84A32',
    accentBorder: '#B9C7B2',
    subtleBorder: '#D5DED0',
    badgeBg: '#E3E8DD',
    badgeLabel: 'Sal Blossom & Bamboo Staves',
    motif: 'sal_blossom'
  },
  3: {
    surfaceBg: '#F8F4E7',
    cellBg: '#EFE8D4',
    activeCellBg: '#FBF8F2',
    selectedCellBg: '#E7DCBC',
    emptyBg: 'rgba(239, 231, 216, 0.44)',
    accentColor: '#24382F',
    secondaryColor: '#C4923E',
    accentBorder: '#CBB88A',
    subtleBorder: '#E2D8BE',
    badgeBg: '#EBE2C8',
    badgeLabel: 'Bohag Pepa & Woven Diamond',
    motif: 'bihu_pepa'
  },
  4: {
    surfaceBg: '#F4F3F6',
    cellBg: '#EAE9EF',
    activeCellBg: '#FBF8F2',
    selectedCellBg: '#DEDCE6',
    emptyBg: 'rgba(224, 224, 232, 0.44)',
    accentColor: '#23293A',
    secondaryColor: '#C4923E',
    accentBorder: '#BFC2CF',
    subtleBorder: '#D8DAE3',
    badgeBg: '#E4E5EC',
    badgeLabel: 'Highland Crest & Endless Knot',
    motif: 'himalayan_flags'
  },
  5: {
    surfaceBg: '#F2F5F1',
    cellBg: '#E6ECE6',
    activeCellBg: '#FBF8F2',
    selectedCellBg: '#D8E2D9',
    emptyBg: 'rgba(227, 232, 221, 0.45)',
    accentColor: '#24382F',
    secondaryColor: '#23293A',
    accentBorder: '#B2C2B7',
    subtleBorder: '#D0DBD3',
    badgeBg: '#E0E8E2',
    badgeLabel: 'First Monsoon & Sacred Lotus',
    motif: 'monsoon_lotus'
  },
  6: {
    surfaceBg: '#F3F5EF',
    cellBg: '#E7EDE0',
    activeCellBg: '#FBF8F2',
    selectedCellBg: '#DAE3CE',
    emptyBg: 'rgba(227, 232, 221, 0.46)',
    accentColor: '#24382F',
    secondaryColor: '#C4923E',
    accentBorder: '#B4C4AE',
    subtleBorder: '#D3DDD0',
    badgeBg: '#E3E8DD',
    badgeLabel: 'Terraced Paddy & Monsoon Arc',
    motif: 'terraced_paddy'
  },
  7: {
    surfaceBg: '#F3F4F6',
    cellBg: '#E8EAF0',
    activeCellBg: '#FBF8F2',
    selectedCellBg: '#DBDFEA',
    emptyBg: 'rgba(224, 226, 234, 0.44)',
    accentColor: '#23293A',
    secondaryColor: '#C4923E',
    accentBorder: '#BCC1CF',
    subtleBorder: '#D5D9E3',
    badgeBg: '#E2E5EE',
    badgeLabel: 'Backwater Chundan & Ripples',
    motif: 'snake_boat'
  },
  8: {
    surfaceBg: '#FAF3EC',
    cellBg: '#F2E6DA',
    activeCellBg: '#FBF8F2',
    selectedCellBg: '#EBD5C5',
    emptyBg: 'rgba(239, 231, 216, 0.44)',
    accentColor: '#A84A32',
    secondaryColor: '#C4923E',
    accentBorder: '#DAB8A5',
    subtleBorder: '#E7D5C8',
    badgeBg: '#F0E1D6',
    badgeLabel: 'Bathukamma Floral Mandala',
    motif: 'floral_mandala'
  },
  9: {
    surfaceBg: '#F6F5EC',
    cellBg: '#ECEADF',
    activeCellBg: '#FBF8F2',
    selectedCellBg: '#E2DFCC',
    emptyBg: 'rgba(232, 226, 208, 0.44)',
    accentColor: '#24382F',
    secondaryColor: '#A84A32',
    accentBorder: '#C7C1A6',
    subtleBorder: '#DEDACE',
    badgeBg: '#E7E4D3',
    badgeLabel: 'Sal Canopy & Temple Wheel',
    motif: 'sacred_canopy'
  },
  10: {
    surfaceBg: '#FAF4EA',
    cellBg: '#F3E9D8',
    activeCellBg: '#FBF8F2',
    selectedCellBg: '#EBDAC0',
    emptyBg: 'rgba(235, 224, 204, 0.42)',
    accentColor: '#A84A32',
    secondaryColor: '#C4923E',
    accentBorder: '#D5BD93',
    subtleBorder: '#E5D5B8',
    badgeBg: '#F1E4CC',
    badgeLabel: 'Kartik Diya · Dama Drum · Ghat Ripples',
    motif: 'kartik_diya'
  },
  11: {
    surfaceBg: '#F4F3F5',
    cellBg: '#EAE8EE',
    activeCellBg: '#FBF8F2',
    selectedCellBg: '#DFDCE6',
    emptyBg: 'rgba(225, 222, 230, 0.44)',
    accentColor: '#23293A',
    secondaryColor: '#A84A32',
    accentBorder: '#C2BECB',
    subtleBorder: '#D9D6E0',
    badgeBg: '#E6E3EC',
    badgeLabel: 'Hornbill Crest & Rann Mirrorwork',
    motif: 'rann_mirror'
  }
};

function MonthMotifSvg({
  motif,
  primaryColor,
  secondaryColor,
  variant = 'emblem'
}: {
  motif: MonthMotifKey;
  primaryColor: string;
  secondaryColor: string;
  variant?: 'emblem' | 'watermark';
}) {
  const size = variant === 'emblem' ? 32 : 220;
  const strokeW = variant === 'emblem' ? 1.8 : 1.15;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {motif === 'kartik_diya' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          {/* Flame */}
          <path
            d="M60 18 C67 30 69 40 60 47 C51 40 53 30 60 18 Z"
            stroke={secondaryColor}
            strokeWidth={strokeW}
            fill={variant === 'emblem' ? secondaryColor : 'none'}
            fillOpacity={variant === 'emblem' ? 0.18 : 0}
          />
          <path d="M60 28 C62 34 62 39 60 43" stroke={primaryColor} strokeWidth={strokeW} />
          {/* Earthen Diya Bowl */}
          <path
            d="M26 54 Q60 66 94 54 Q88 76 60 76 Q32 76 26 54 Z"
            stroke={primaryColor}
            strokeWidth={strokeW}
          />
          <path d="M40 60 Q60 66 80 60" stroke={secondaryColor} strokeWidth={strokeW * 0.85} />
          {/* Ghat Ripples */}
          <path d="M18 86 Q39 80 60 86 T102 86" stroke={primaryColor} strokeWidth={strokeW * 0.85} />
          <path d="M26 97 Q43 92 60 97 T94 97" stroke={secondaryColor} strokeWidth={strokeW * 0.85} />
          {/* Small Wangala diamond accent */}
          <polygon points="60,8 64,12 60,16 56,12" stroke={primaryColor} strokeWidth={strokeW * 0.8} />
        </g>
      )}
      {motif === 'surya_paddy' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <circle cx="60" cy="48" r="18" stroke={primaryColor} strokeWidth={strokeW} />
          <path d="M60 16 V24 M60 72 V80 M28 48 H36 M84 48 H92 M37 25 L43 31 M77 65 L83 71 M83 25 L77 31 M43 65 L37 71" stroke={secondaryColor} strokeWidth={strokeW} />
          <path d="M24 92 Q60 74 96 92" stroke={primaryColor} strokeWidth={strokeW} />
          <path d="M42 86 C38 72 30 62 22 58 M78 86 C82 72 90 62 98 58" stroke={secondaryColor} strokeWidth={strokeW} />
        </g>
      )}
      {motif === 'desert_dunes' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 82 Q38 56 64 78 T108 70" stroke={primaryColor} strokeWidth={strokeW} />
          <path d="M12 96 Q48 76 80 94 T110 88" stroke={secondaryColor} strokeWidth={strokeW} />
          <path d="M48 64 V38 C48 28 72 28 72 38 V64" stroke={primaryColor} strokeWidth={strokeW} />
          <circle cx="88" cy="28" r="9" stroke={secondaryColor} strokeWidth={strokeW} />
        </g>
      )}
      {motif === 'sal_blossom' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <circle cx="60" cy="48" r="8" stroke={secondaryColor} strokeWidth={strokeW} />
          <path d="M60 22 C67 30 67 38 60 40 C53 38 53 30 60 22 Z" stroke={primaryColor} strokeWidth={strokeW} />
          <path d="M86 48 C78 55 70 55 68 48 C70 41 78 41 86 48 Z" stroke={primaryColor} strokeWidth={strokeW} />
          <path d="M60 74 C53 66 53 58 60 56 C67 58 67 66 60 74 Z" stroke={primaryColor} strokeWidth={strokeW} />
          <path d="M34 48 C42 41 50 41 52 48 C50 55 42 55 34 48 Z" stroke={primaryColor} strokeWidth={strokeW} />
          <path d="M22 92 L98 78 M22 80 L98 94" stroke={secondaryColor} strokeWidth={strokeW} />
        </g>
      )}
      {motif === 'bihu_pepa' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <polygon points="60,18 92,50 60,82 28,50" stroke={secondaryColor} strokeWidth={strokeW} />
          <polygon points="60,30 80,50 60,70 40,50" stroke={primaryColor} strokeWidth={strokeW} />
          <path d="M24 94 C44 96 68 90 88 78" stroke={primaryColor} strokeWidth={strokeW} />
          <circle cx="60" cy="50" r="5" stroke={secondaryColor} strokeWidth={strokeW} />
        </g>
      )}
      {motif === 'himalayan_flags' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 86 L42 46 L60 70 L82 38 L104 86 Z" stroke={primaryColor} strokeWidth={strokeW} />
          <path d="M20 26 Q60 36 100 24" stroke={secondaryColor} strokeWidth={strokeW} />
          <path d="M32 28 V42 H44 V30 M54 32 V46 H66 V32 M76 29 V43 H88 V27" stroke={secondaryColor} strokeWidth={strokeW * 0.85} />
        </g>
      )}
      {motif === 'monsoon_lotus' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M60 32 C68 46 68 62 60 72 C52 62 52 46 60 32 Z" stroke={primaryColor} strokeWidth={strokeW} />
          <path d="M60 72 C46 68 34 54 36 42 C46 46 54 58 60 72 Z" stroke={primaryColor} strokeWidth={strokeW} />
          <path d="M60 72 C74 68 86 54 84 42 C74 46 66 58 60 72 Z" stroke={primaryColor} strokeWidth={strokeW} />
          <path d="M24 84 Q60 76 96 84" stroke={secondaryColor} strokeWidth={strokeW} />
          <path d="M34 22 L28 32 M60 16 L54 26 M86 22 L80 32" stroke={secondaryColor} strokeWidth={strokeW} />
        </g>
      )}
      {motif === 'terraced_paddy' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 48 Q60 34 102 48" stroke={primaryColor} strokeWidth={strokeW} />
          <path d="M14 66 Q60 50 106 66" stroke={secondaryColor} strokeWidth={strokeW} />
          <path d="M10 86 Q60 68 110 86" stroke={primaryColor} strokeWidth={strokeW} />
          <path d="M60 36 V20 M52 28 L60 22 L68 28" stroke={secondaryColor} strokeWidth={strokeW} />
        </g>
      )}
      {motif === 'snake_boat' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 66 Q56 76 96 54 C102 48 104 36 98 26 C92 38 92 48 84 54 Q52 66 16 66 Z" stroke={primaryColor} strokeWidth={strokeW} />
          <path d="M16 82 Q38 76 60 82 T104 82" stroke={secondaryColor} strokeWidth={strokeW} />
          <path d="M22 95 Q42 89 62 95 T100 95" stroke={primaryColor} strokeWidth={strokeW * 0.85} />
        </g>
      )}
      {motif === 'floral_mandala' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <circle cx="60" cy="60" r="10" stroke={secondaryColor} strokeWidth={strokeW} />
          <circle cx="60" cy="60" r="24" stroke={primaryColor} strokeWidth={strokeW} strokeDasharray="4 4" />
          <circle cx="60" cy="60" r="38" stroke={secondaryColor} strokeWidth={strokeW} />
          <path d="M60 16 V26 M60 94 V104 M16 60 H26 M94 60 H104 M29 29 L36 36 M84 84 L91 91 M91 29 L84 36 M36 84 L29 91" stroke={primaryColor} strokeWidth={strokeW} />
        </g>
      )}
      {motif === 'sacred_canopy' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <circle cx="60" cy="54" r="24" stroke={primaryColor} strokeWidth={strokeW} />
          <circle cx="60" cy="54" r="8" stroke={secondaryColor} strokeWidth={strokeW} />
          <path d="M60 30 V78 M36 54 H84 M43 37 L77 71 M77 37 L43 71" stroke={primaryColor} strokeWidth={strokeW * 0.85} />
          <path d="M24 92 H96" stroke={secondaryColor} strokeWidth={strokeW} />
        </g>
      )}
      {motif === 'rann_mirror' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <polygon points="60,18 96,54 60,90 24,54" stroke={primaryColor} strokeWidth={strokeW} />
          <polygon points="60,32 82,54 60,76 38,54" stroke={secondaryColor} strokeWidth={strokeW} />
          <circle cx="60" cy="54" r="6" stroke={primaryColor} strokeWidth={strokeW} />
          <path d="M26 24 L30 28 M94 24 L90 28 M26 84 L30 80 M94 84 L90 80" stroke={secondaryColor} strokeWidth={strokeW} />
        </g>
      )}
    </svg>
  );
}

const FESTIVAL_THEME_FILTERS: {
  id: 'all' | FestivalThemeId;
  label: string;
  color: string;
}[] = [
  { id: 'all', label: 'All', color: '#1D352D' },
  { id: 'harvest', label: 'Harvest', color: '#C99A3B' },
  { id: 'sacred_grove', label: 'Nature', color: '#1D352D' },
  { id: 'folk_dance', label: 'Folk Dance', color: '#B9573C' },
  { id: 'lunar_tithi', label: 'Temple', color: '#1E2436' },
  { id: 'desert_craft', label: 'Craft Fairs', color: '#9E5A3C' }
];

const SELECTABLE_YEARS = [2025, 2026, 2027, 2028, 2029, 2030];

export function CalendarView({
  festivals,
  onSelectFestival,
  onLocateOnMap
}: CalendarViewProps) {
  const { t, tMonth, tWeekday, tRegion, tFestivalName } = useLanguage();
  const [now, setNow] = useState<Date>(() => new Date());
  const [selectedYear, setSelectedYear] = useState<number>(() => new Date().getFullYear());
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(() => new Date().getMonth());
  const [selectedDay, setSelectedDay] = useState<number | null>(() => new Date().getDate());
  const [selectedTheme, setSelectedTheme] = useState<'all' | FestivalThemeId>('all');
  const [selectedRegion, setSelectedRegion] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'monthly' | 'yearly'>('monthly');
  const [flipState, setFlipState] = useState<{
    fromYear: number;
    fromIdx: number;
    toYear: number;
    toIdx: number;
    direction: 'next' | 'prev';
  } | null>(null);
  const flipTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const clockInterval = window.setInterval(() => {
      setNow(new Date());
    }, 60000);
    return () => {
      window.clearInterval(clockInterval);
      if (flipTimerRef.current) {
        window.clearTimeout(flipTimerRef.current);
      }
    };
  }, []);

  const todaySnapshot = useMemo(() => getTodayPanchangSnapshot(now), [now]);
  const yearMonthThemes = useMemo(() => getYearMonthThemes(selectedYear), [selectedYear]);
  const regions = ['All', 'Northeast', 'North', 'West', 'East', 'Central', 'South'];

  const computeEnrichedForYear = (yr: number) =>
    festivals
      .map((festival) => ({
        festival,
        meta: computeFestivalCalendarMeta(festival, now, yr)
      }))
      .filter(({ festival, meta }) => {
        if (selectedRegion !== 'All' && festival.region !== selectedRegion) return false;
        if (selectedTheme !== 'all' && meta.festivalTheme !== selectedTheme) return false;
        return true;
      });

  const enrichedFestivals = useMemo(
    () => computeEnrichedForYear(selectedYear),
    [festivals, selectedRegion, selectedTheme, selectedYear, now]
  );

  const festivalsByMonthIndex = useMemo(() => {
    return enrichedFestivals.reduce((acc, item) => {
      const mIdx = item.meta.monthIndex;
      if (!acc[mIdx]) acc[mIdx] = [];
      acc[mIdx].push(item);
      return acc;
    }, {} as Record<number, typeof enrichedFestivals>);
  }, [enrichedFestivals]);

  const currentMonthMeta = yearMonthThemes[selectedMonthIdx];
  const currentMonthTheme = MONTH_THEMED_STYLES[selectedMonthIdx] || MONTH_THEMED_STYLES[10];
  const currentMonthFestivals = festivalsByMonthIndex[selectedMonthIdx] || [];

  // Festivals active on selectedDay (or all in month if no day clicked)
  const activeDayFestivals = useMemo(() => {
    if (selectedDay === null) return currentMonthFestivals;
    const onDay = currentMonthFestivals.filter(
      (item) => selectedDay >= item.meta.startDay && selectedDay <= item.meta.endDay
    );
    return onDay.length > 0 ? onDay : currentMonthFestivals;
  }, [currentMonthFestivals, selectedDay]);

  const spotlightItem = activeDayFestivals[0] || currentMonthFestivals[0] || enrichedFestivals[0];

  const triggerMonthFlip = (
    targetIdx: number,
    explicitDir?: 'next' | 'prev',
    explicitYear?: number
  ) => {
    let nextYear = explicitYear ?? selectedYear;
    let normalized = targetIdx;
    if (explicitYear === undefined) {
      if (targetIdx >= 12) {
        normalized = targetIdx % 12;
        nextYear = Math.min(2035, selectedYear + 1);
      } else if (targetIdx < 0) {
        normalized = ((targetIdx % 12) + 12) % 12;
        nextYear = Math.max(2024, selectedYear - 1);
      }
    } else {
      normalized = ((targetIdx % 12) + 12) % 12;
    }

    if (normalized === selectedMonthIdx && nextYear === selectedYear) return;

    const dir: 'next' | 'prev' =
      explicitDir ||
      (nextYear > selectedYear ||
      (nextYear === selectedYear && normalized > selectedMonthIdx)
        ? 'next'
        : 'prev');

    if (flipTimerRef.current) {
      window.clearTimeout(flipTimerRef.current);
    }

    setFlipState({
      fromYear: selectedYear,
      fromIdx: selectedMonthIdx,
      toYear: nextYear,
      toIdx: normalized,
      direction: dir
    });
    setSelectedDay(null);
    setSelectedYear(nextYear);
    setSelectedMonthIdx(normalized);

    flipTimerRef.current = window.setTimeout(() => {
      setFlipState(null);
      flipTimerRef.current = null;
    }, 680);
  };

  const handlePrevMonth = () => {
    triggerMonthFlip(selectedMonthIdx - 1, 'prev');
  };

  const handleNextMonth = () => {
    triggerMonthFlip(selectedMonthIdx + 1, 'next');
  };

  const handleJumpToday = () => {
    const todayYr = now.getFullYear();
    const todayMo = now.getMonth();
    const todayDt = now.getDate();
    setViewMode('monthly');
    if (todayYr !== selectedYear || todayMo !== selectedMonthIdx) {
      triggerMonthFlip(todayMo, undefined, todayYr);
    }
    setSelectedDay(todayDt);
  };

  const handleExportMonthIcs = () => {
    const list = currentMonthFestivals.length > 0 ? currentMonthFestivals : enrichedFestivals;
    const ics = generateIcsContent(
      list.map(({ festival, meta }) => ({
        festival,
        startDate: meta.startDate,
        endDate: meta.endDate,
        predictionMethod: meta.predictionMethod,
        dateStatus: meta.dateStatus,
        tithiName: meta.tithiName
      }))
    );
    downloadIcsFile(
      `culturelens-${currentMonthMeta.short.toLowerCase()}-${selectedYear}.ics`,
      ics
    );
  };

  const renderMonthSheet = (sheetYear: number, monthIdx: number, interactive: boolean) => {
    const sheetThemes = sheetYear === selectedYear ? yearMonthThemes : getYearMonthThemes(sheetYear);
    const mMeta = sheetThemes[monthIdx];
    const mTheme = MONTH_THEMED_STYLES[monthIdx] || MONTH_THEMED_STYLES[10];
    const mFestivals =
      sheetYear === selectedYear
        ? festivalsByMonthIndex[monthIdx] || []
        : computeEnrichedForYear(sheetYear).filter((item) => item.meta.monthIndex === monthIdx);
    const nextMonthIdx = (monthIdx + 1) % 12;
    const nextMonthYear = monthIdx === 11 ? sheetYear + 1 : sheetYear;
    const trailingEmptyCount = Math.max(0, 42 - (mMeta.startWeekday + mMeta.daysInMonth));

    return (
      <div
        className="cl-cal-sheet"
        style={{
          backgroundColor: mTheme.surfaceBg,
          border: `1.5px solid ${mTheme.accentBorder}`,
          minHeight: '620px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}
      >
        <div>
        {/* Top woven cultural border accent */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '5px',
            background: `repeating-linear-gradient(90deg, ${mTheme.accentColor} 0 18px, ${mTheme.secondaryColor} 18px 30px, #FBF8F2 30px 36px)`,
            opacity: 0.9
          }}
        />

        {/* Punched spiral holes along top paper margin */}
        <div className="cl-cal-holes" aria-hidden="true">
          {Array.from({ length: 11 }).map((_, holeIdx) => (
            <span key={holeIdx} className="cl-cal-hole" />
          ))}
        </div>

        {/* Subtle month-specific cultural watermark motif */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            right: '-14px',
            bottom: '-18px',
            opacity: 0.085,
            pointerEvents: 'none',
            zIndex: 0
          }}
        >
          <MonthMotifSvg
            motif={mTheme.motif}
            primaryColor={mTheme.accentColor}
            secondaryColor={mTheme.secondaryColor}
            variant="watermark"
          />
        </div>

        <div
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '16px',
            paddingTop: '2px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                backgroundColor: mTheme.badgeBg,
                border: `1px solid ${mTheme.accentBorder}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <MonthMotifSvg
                motif={mTheme.motif}
                primaryColor={mTheme.accentColor}
                secondaryColor={mTheme.secondaryColor}
                variant="emblem"
              />
            </div>
            <div>
              <h4
                className="cl-editorial-title"
                style={{
                  fontSize: '30px',
                  color: '#24382F',
                  margin: 0
                }}
              >
                {tMonth(monthIdx)} {sheetYear}
              </h4>
              <span
                style={{
                  display: 'block',
                  fontSize: '13.5px',
                  color: '#5C5044',
                  marginTop: '2px'
                }}
              >
                {mTheme.badgeLabel} · {mMeta.ritu}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {interactive && selectedDay !== null && (
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                style={{
                  padding: '5px 11px',
                  borderRadius: '8px',
                  border: `1px solid ${mTheme.accentBorder}`,
                  backgroundColor: mTheme.badgeBg,
                  color: '#24382F',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {t('calendar.allDates', 'All Dates')}
              </button>
            )}
            {interactive && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="Flip page backward"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    border: `1px solid ${mTheme.accentBorder}`,
                    backgroundColor: '#FBF8F2',
                    color: '#24382F',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="Flip page forward"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    border: `1px solid ${mTheme.accentBorder}`,
                    backgroundColor: '#FBF8F2',
                    color: '#24382F',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Weekday Headers */}
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'grid',
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
            gap: '6px',
            marginBottom: '8px',
            borderBottom: `1px dashed ${mTheme.subtleBorder}`,
            paddingBottom: '4px'
          }}
        >
          {WEEKDAYS.map((day, wIdx) => (
            <div
              key={day}
              style={{
                textAlign: 'center',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                color: wIdx === 0 ? mTheme.accentColor : '#5C5044',
                padding: '5px 0'
              }}
            >
              {tWeekday(wIdx)}
            </div>
          ))}
        </div>

        {/* Calendar Cells: fixed 6-row × 7-col (42-cell) matrix for uniform page size across all months */}
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'grid',
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
            gap: '6px'
          }}
        >
          {Array.from({ length: mMeta.startWeekday }).map((_, i) => (
            <div
              key={`empty-${i}`}
              style={{
                height: '72px',
                borderRadius: '10px',
                backgroundColor: mTheme.emptyBg,
                border: `1px dashed ${mTheme.subtleBorder}`
              }}
            />
          ))}

          {Array.from({ length: mMeta.daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const dayEvents = mFestivals.filter(
              (item) => dayNum >= item.meta.startDay && dayNum <= item.meta.endDay
            );
            const isPurnima = mMeta.purnimaDays.includes(dayNum);
            const isAmavasya = mMeta.amavasyaDays.includes(dayNum);
            const isToday =
              sheetYear === now.getFullYear() &&
              monthIdx === now.getMonth() &&
              dayNum === now.getDate();
            const isSelected = interactive && selectedDay === dayNum;
            const hasEvents = dayEvents.length > 0;

            return (
              <div
                key={dayNum}
                onClick={interactive ? () => setSelectedDay(isSelected ? null : dayNum) : undefined}
                style={{
                  height: '72px',
                  padding: '6px',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  border: isToday
                    ? '2px solid #A84A32'
                    : isSelected
                    ? `2px solid ${mTheme.accentColor}`
                    : hasEvents
                    ? `1.5px solid ${mTheme.secondaryColor}`
                    : isPurnima || isAmavasya
                    ? `1px solid ${mTheme.accentBorder}`
                    : `1px solid ${mTheme.subtleBorder}`,
                  backgroundColor: isToday
                    ? '#F9EFE6'
                    : isSelected
                    ? mTheme.selectedCellBg
                    : hasEvents
                    ? mTheme.activeCellBg
                    : mTheme.cellBg,
                  cursor: interactive ? 'pointer' : 'default',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  transition: 'all 0.12s ease',
                  boxShadow: isToday
                    ? '0 0 0 2px rgba(168, 74, 50, 0.16)'
                    : hasEvents
                    ? '0 2px 6px rgba(42, 35, 29, 0.05)'
                    : 'none'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '3px'
                  }}
                >
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <span
                      style={{
                        fontSize: '14px',
                        fontWeight: isToday || hasEvents || isSelected ? 700 : 600,
                        color: isToday ? '#A84A32' : hasEvents || isSelected ? '#24382F' : '#5C5044'
                      }}
                    >
                      {dayNum}
                    </span>
                    {isToday && (
                      <span
                        className="cl-mono"
                        style={{
                          fontSize: '8px',
                          fontWeight: 700,
                          padding: '1px 4px',
                          borderRadius: '4px',
                          backgroundColor: '#A84A32',
                          color: '#FBF8F2',
                          letterSpacing: '0.04em'
                        }}
                      >
                        {t('calendar.today', 'Today').toUpperCase()}
                      </span>
                    )}
                  </div>
                  {isPurnima && (
                    <span
                      title={t('calendar.purnimaFull', 'Purnima (Full Moon)')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '1px 5px',
                        borderRadius: '999px',
                        backgroundColor: 'rgba(196, 146, 62, 0.18)',
                        border: '1px solid #C4923E',
                        color: '#7A5418'
                      }}
                    >
                      <Sun size={9} />
                    </span>
                  )}
                  {isAmavasya && (
                    <span
                      title={t('calendar.amavasyaFull', 'Amavasya (New Moon)')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '1px 5px',
                        borderRadius: '999px',
                        backgroundColor: 'rgba(35, 41, 58, 0.12)',
                        border: '1px solid #23293A',
                        color: '#23293A'
                      }}
                    >
                      <Moon size={9} />
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', marginTop: '4px' }}>
                  {dayEvents.slice(0, 2).map(({ festival, meta }) => (
                    <div
                      key={festival.id}
                      onClick={
                        interactive
                          ? (e) => {
                              e.stopPropagation();
                              setSelectedDay(dayNum);
                            }
                          : undefined
                      }
                      style={{
                        padding: '2px 5px',
                        borderRadius: '5px',
                        backgroundColor: meta.themeColor,
                        color: '#F6F1E7',
                        fontSize: '11px',
                        fontWeight: 600,
                        lineHeight: 1.25,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                      title={`${tFestivalName(festival.name)} (${meta.formattedRange})`}
                    >
                      {tFestivalName(festival.name)}
                    </div>
                  ))}
                  {dayEvents.length > 2 && (
                    <span style={{ fontSize: '11px', color: '#A84A32', fontWeight: 700 }}>
                      +{dayEvents.length - 2} more
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {Array.from({ length: trailingEmptyCount }).map((_, i) => (
            <div
              key={`trail-${i}`}
              style={{
                height: '72px',
                borderRadius: '10px',
                backgroundColor: mTheme.emptyBg,
                border: `1px dashed ${mTheme.subtleBorder}`
              }}
            />
          ))}
        </div>
        </div>

        {/* Legend Footer + Tactile Page Curl Trigger */}
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            marginTop: '14px',
            paddingTop: '12px',
            borderTop: `1px solid ${mTheme.subtleBorder}`,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            fontSize: '12.5px',
            color: '#5C5044'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <Sun size={12} style={{ color: '#C4923E' }} />
              {t('calendar.purnima', 'Purnima')}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <Moon size={12} style={{ color: '#23293A' }} />
              {t('calendar.amavasya', 'Amavasya')}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '999px',
                  backgroundColor: '#A84A32'
                }}
              />
              {t('calendar.today', 'Today')}
            </span>
            <span style={{ fontWeight: 600, color: '#24382F' }}>
              · {mFestivals.length} {t('calendar.traditions', 'traditions')}
            </span>
          </div>

          {interactive && (
            <button
              type="button"
              onClick={handleNextMonth}
              className="cl-cal-curl"
              title={`${t('calendar.turnTo', 'Turn to')} ${tMonth(nextMonthIdx)} ${nextMonthYear}`}
            >
              <span>
                {t('calendar.turnTo', 'Turn to')} {tMonth(nextMonthIdx, true)}
                {nextMonthYear !== sheetYear ? ` ${nextMonthYear}` : ''}
              </span>
              <ArrowUpRight size={13} style={{ color: '#A84A32' }} />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div style={{ padding: '28px 0 92px' }}>
      <div className="cl-container">
        {/* Compact Header & View Mode Toggle */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
            marginBottom: '16px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                backgroundColor: currentMonthTheme.badgeBg,
                border: `1px solid ${currentMonthTheme.accentBorder}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <MonthMotifSvg
                motif={currentMonthTheme.motif}
                primaryColor={currentMonthTheme.accentColor}
                secondaryColor={currentMonthTheme.secondaryColor}
                variant="emblem"
              />
            </div>
            <div>
              <h2
                className="cl-serif"
                style={{
                  fontSize: '42px',
                  fontWeight: 400,
                  color: '#24382F',
                  margin: '0 0 2px 0',
                  lineHeight: 1.08
                }}
              >
                {t('calendar.title', 'Cultural Calendar')}
              </h2>
              <p style={{ fontSize: '15.5px', color: '#5C5044', margin: 0 }}>
                {t('calendar.subtitle', 'India’s regional celebrations by Ritu season & lunar phase')}
              </p>
              <div
                style={{
                  display: 'inline-flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '8px',
                  marginTop: '6px',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  backgroundColor: '#EFE7D8',
                  border: '1px solid #D8CBB8',
                  fontSize: '12.5px',
                  color: '#24382F',
                  fontWeight: 600
                }}
              >
                <Clock size={13} style={{ color: '#A84A32' }} />
                <span>{todaySnapshot.formattedDate}</span>
                <span style={{ color: '#9C8D7B' }}>·</span>
                <span>{todaySnapshot.fullLabel}</span>
                <span style={{ color: '#9C8D7B' }}>·</span>
                <span style={{ color: '#7A5418' }}>
                  {todaySnapshot.phaseLabel} ({todaySnapshot.illuminationPct}%)
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            {/* Year Selector for Multi-Year Date Prediction */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                backgroundColor: '#FBF8F2',
                padding: '4px 6px',
                borderRadius: '10px',
                border: '1px solid #D8CBB8'
              }}
            >
              <button
                type="button"
                onClick={() => setSelectedYear((y) => Math.max(2024, y - 1))}
                aria-label="Previous year"
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: '#EFE7D8',
                  color: '#24382F',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <ChevronLeft size={14} />
              </button>
              <select
                value={selectedYear}
                onChange={(e) => {
                  setSelectedYear(Number(e.target.value));
                  setSelectedDay(null);
                }}
                aria-label="Select almanac year"
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#24382F',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: '2px 4px',
                  outline: 'none'
                }}
              >
                {SELECTABLE_YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setSelectedYear((y) => Math.min(2035, y + 1))}
                aria-label="Next year"
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: '#EFE7D8',
                  color: '#24382F',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <ChevronRight size={14} />
              </button>
            </div>

            <button
              type="button"
              onClick={handleJumpToday}
              style={{
                padding: '8px 13px',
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
              type="button"
              onClick={handleExportMonthIcs}
              style={{
                padding: '8px 12px',
                borderRadius: '10px',
                border: '1px solid #C2B29B',
                backgroundColor: '#EFE7D8',
                color: '#24382F',
                fontSize: '13px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer'
              }}
              title="Download iCalendar (.ics) file for Apple Calendar, Google Calendar, or Outlook"
            >
              <Download size={14} style={{ color: '#A84A32' }} />
              <span>{t('calendar.exportIcs', 'Export .ics')}</span>
            </button>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                backgroundColor: '#EFE7D8',
                padding: '4px',
                borderRadius: '10px',
                border: '1px solid #D8CBB8'
              }}
            >
              <button
                onClick={() => setViewMode('monthly')}
                style={{
                  padding: '7px 14px',
                  borderRadius: '7px',
                  border: 'none',
                  backgroundColor: viewMode === 'monthly' ? '#24382F' : 'transparent',
                  color: viewMode === 'monthly' ? '#FBF8F2' : '#5C5044',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer'
                }}
              >
                <CalendarDays size={15} />
                <span>{t('calendar.monthView', 'Month View')}</span>
              </button>
              <button
                onClick={() => setViewMode('yearly')}
                style={{
                  padding: '7px 14px',
                  borderRadius: '7px',
                  border: 'none',
                  backgroundColor: viewMode === 'yearly' ? '#24382F' : 'transparent',
                  color: viewMode === 'yearly' ? '#FBF8F2' : '#5C5044',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer'
                }}
              >
                <LayoutGrid size={15} />
                <span>{t('calendar.yearOverview', 'Year Overview')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Meaningful Compact Bar: 12-Month Strip + Theme & Region Filters */}
        <div
          style={{
            backgroundColor: '#FBF8F2',
            border: '1px solid #D8CBB8',
            borderRadius: '16px',
            padding: '12px 14px',
            marginBottom: '20px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px'
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '6px',
              flex: '1 1 560px'
            }}
          >
            {yearMonthThemes.map((m) => {
              const count = (festivalsByMonthIndex[m.index] || []).length;
              const active = selectedMonthIdx === m.index;
              const isCurrentMonth =
                selectedYear === now.getFullYear() && m.index === now.getMonth();
              return (
                <button
                  key={m.month}
                  onClick={() => {
                    setViewMode('monthly');
                    triggerMonthFlip(m.index);
                  }}
                  style={{
                    padding: '6px 11px',
                    borderRadius: '10px',
                    border: active
                      ? '1.5px solid #24382F'
                      : isCurrentMonth
                      ? '1.5px solid #A84A32'
                      : '1px solid #DFD5C5',
                    backgroundColor: active ? '#24382F' : '#F6F1E7',
                    color: active ? '#FBF8F2' : '#2A231D',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '13.5px',
                    fontWeight: active ? 700 : 600,
                    transition: 'all 0.14s ease'
                  }}
                >
                  <span>{tMonth(m.index, true)}</span>
                  {count > 0 && (
                    <span
                      style={{
                        padding: '0 6px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 700,
                        backgroundColor: active ? '#A84A32' : '#E3E8DD',
                        color: active ? '#FBF8F2' : '#24382F'
                      }}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <select
              value={selectedTheme}
              onChange={(e) => setSelectedTheme(e.target.value as 'all' | FestivalThemeId)}
              aria-label="Filter by festival theme"
              style={{
                padding: '7px 10px',
                borderRadius: '8px',
                border: '1px solid #C2B29B',
                backgroundColor: '#EFE7D8',
                color: '#2A231D',
                fontSize: '13.5px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {FESTIVAL_THEME_FILTERS.map((tf) => (
                <option key={tf.id} value={tf.id}>
                  {t(`cat.${tf.id}`, tf.label)}
                </option>
              ))}
            </select>

            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              aria-label="Filter by region"
              style={{
                padding: '7px 10px',
                borderRadius: '8px',
                border: '1px solid #C2B29B',
                backgroundColor: '#EFE7D8',
                color: '#2A231D',
                fontSize: '13.5px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {regions.map((r) => (
                <option key={r} value={r}>
                  {r === 'All' ? t('calendar.allRegions', 'All Regions') : tRegion(r)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {viewMode === 'monthly' ? (
          <>
            {/* Selected Month Cultural Theme Banner */}
            <div
              style={{
                backgroundColor: currentMonthTheme.accentColor === '#23293A' ? '#23293A' : '#24382F',
                color: '#F6F1E7',
                borderRadius: '20px',
                padding: '22px 26px',
                marginBottom: '24px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
                border: `1px solid ${currentMonthTheme.accentColor}`
              }}
            >
              <div style={{ flex: '1 1 420px' }}>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '10px',
                    marginBottom: '6px'
                  }}
                >
                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: '999px',
                      backgroundColor: '#A84A32',
                      color: '#FBF8F2',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase'
                    }}
                  >
                    {currentMonthMeta.ritu}
                  </span>
                  <span style={{ fontSize: '13.5px', color: '#C4923E', fontWeight: 600 }}>
                    {currentMonthMeta.hinduMasa}
                  </span>
                </div>

                <h3
                  className="cl-serif"
                  style={{
                    fontSize: '31px',
                    fontWeight: 400,
                    color: '#FBF8F2',
                    margin: '0 0 6px 0'
                  }}
                >
                  {tMonth(selectedMonthIdx)} {selectedYear} — {currentMonthMeta.themeTitle}
                </h3>
                <p style={{ fontSize: '15px', color: '#E3E8DD', margin: 0, lineHeight: 1.55 }}>
                  {currentMonthMeta.themeSubtitle}
                </p>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '12px'
                }}
              >
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(247, 242, 232, 0.08)',
                    border: '1px solid rgba(247, 242, 232, 0.16)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <Sun size={16} style={{ color: '#C99A3B' }} />
                  <div>
                    <span style={{ display: 'block', fontSize: '10px', color: '#DFE6D8' }}>
                      {t('calendar.purnimaFull', 'Purnima (Full Moon)')}
                    </span>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#F7F2E8' }}>
                      {tMonth(selectedMonthIdx, true)} {currentMonthMeta.purnimaDay}
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(247, 242, 232, 0.08)',
                    border: '1px solid rgba(247, 242, 232, 0.16)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <Moon size={16} style={{ color: '#B9573C' }} />
                  <div>
                    <span style={{ display: 'block', fontSize: '10px', color: '#DFE6D8' }}>
                      {t('calendar.amavasyaFull', 'Amavasya (New Moon)')}
                    </span>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#F7F2E8' }}>
                      {tMonth(selectedMonthIdx, true)} {currentMonthMeta.amavasyaDay}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    onClick={handlePrevMonth}
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '10px',
                      border: '1px solid rgba(247, 242, 232, 0.25)',
                      backgroundColor: 'rgba(247, 242, 232, 0.1)',
                      color: '#F7F2E8',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                    title="Previous Month"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    onClick={handleNextMonth}
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '10px',
                      border: '1px solid rgba(247, 242, 232, 0.25)',
                      backgroundColor: 'rgba(247, 242, 232, 0.1)',
                      color: '#F7F2E8',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                    title="Next Month"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive Monthly Grid + Right Festival Spotlight */}
            <div className="cl-calendar-split">
              {/* Left: Realistic Spiral Desk Calendar with 3D Page Flip */}
              <div className="cl-cal-desk-frame" style={{ minWidth: 0 }}>
                <div className="cl-cal-easel-top">
                  <span
                    className="cl-mono"
                    style={{
                      fontSize: '10.5px',
                      letterSpacing: '0.14em',
                      color: '#C4923E',
                      fontWeight: 700
                    }}
                  >
                    {selectedYear} {t('calendar.deskAlmanac', 'CULTURAL DESK ALMANAC')}
                  </span>
                  <span style={{ fontSize: '11.5px', color: '#E3E8DD', fontWeight: 600 }}>
                    {currentMonthMeta.hinduMasa}
                  </span>
                </div>

                {/* Brass Twin-Wire Spiral Binding Loops */}
                <div className="cl-cal-rings" aria-hidden="true">
                  {Array.from({ length: 11 }).map((_, rIdx) => (
                    <span key={rIdx} className="cl-cal-ring" />
                  ))}
                </div>

                {/* 3D Page-Flip Perspective Stage */}
                <div className="cl-cal-pad-wrap">
                  <div className="cl-cal-stack">
                    {flipState ? (
                      flipState.direction === 'next' ? (
                        <>
                          {renderMonthSheet(flipState.toYear, flipState.toIdx, false)}
                          <div className="cl-cal-under-shadow" />
                          <div className="cl-cal-flip-up">
                            {renderMonthSheet(flipState.fromYear, flipState.fromIdx, false)}
                          </div>
                        </>
                      ) : (
                        <>
                          {renderMonthSheet(flipState.fromYear, flipState.fromIdx, false)}
                          <div className="cl-cal-flip-down">
                            {renderMonthSheet(flipState.toYear, flipState.toIdx, false)}
                          </div>
                        </>
                      )
                    ) : (
                      renderMonthSheet(selectedYear, selectedMonthIdx, true)
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Selected Day / Month Festival Spotlight & Month Lineup */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {spotlightItem && (
                  <div
                    style={{
                      backgroundColor: '#FBF9F4',
                      border: '1px solid #DFD5C5',
                      borderRadius: '20px',
                      overflow: 'hidden'
                    }}
                  >
                    <div style={{ position: 'relative', height: '210px', backgroundColor: '#1E2436' }}>
                      <img
                        src={spotlightItem.festival.imageUrl}
                        alt={spotlightItem.festival.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          top: '12px',
                          left: '12px',
                          right: '12px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          flexWrap: 'wrap'
                        }}
                      >
                        <span
                          style={{
                            padding: '5px 11px',
                            borderRadius: '999px',
                            backgroundColor: spotlightItem.meta.themeColor,
                            color: '#FBF8F2',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase'
                          }}
                        >
                          {t(`cat.${spotlightItem.meta.festivalTheme}`, spotlightItem.meta.themeLabel)}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <span
                            style={{
                              padding: '4px 9px',
                              borderRadius: '8px',
                              backgroundColor:
                                spotlightItem.meta.dateStatus === 'verified'
                                  ? 'rgba(36, 56, 47, 0.92)'
                                  : 'rgba(196, 146, 62, 0.95)',
                              color: '#FBF8F2',
                              fontSize: '11px',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              letterSpacing: '0.06em'
                            }}
                          >
                            {spotlightItem.meta.dateStatus === 'verified'
                              ? t('calendar.verified', 'Verified')
                              : t('calendar.predicted', 'Predicted')}
                          </span>
                          <span
                            style={{
                              padding: '5px 10px',
                              borderRadius: '8px',
                              backgroundColor: 'rgba(35, 41, 58, 0.88)',
                              color: '#FBF8F2',
                              fontSize: '12px',
                              fontWeight: 600
                            }}
                          >
                            {spotlightItem.meta.formattedRange}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div style={{ padding: '20px' }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'baseline',
                          justifyContent: 'space-between',
                          gap: '8px',
                          flexWrap: 'wrap',
                          marginBottom: '6px'
                        }}
                      >
                        <h3
                          className="cl-editorial-title"
                          style={{
                            fontSize: '30px',
                            color: '#24382F',
                            margin: 0
                          }}
                        >
                          {tFestivalName(spotlightItem.festival.name)}
                        </h3>
                        <span
                          className="cl-mono"
                          style={{
                            fontSize: '11.5px',
                            fontWeight: 700,
                            color: spotlightItem.meta.isOngoingToday ? '#A84A32' : '#24382F',
                            backgroundColor: '#EFE7D8',
                            padding: '3px 8px',
                            borderRadius: '6px'
                          }}
                        >
                          {spotlightItem.meta.countdownLabel}
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '15px',
                          color: '#5C5044',
                          marginBottom: '8px'
                        }}
                      >
                        <MapPin size={15} style={{ color: '#A84A32' }} />
                        <span>{spotlightItem.festival.location.place}</span>
                      </div>

                      <div
                        style={{
                          fontSize: '12.5px',
                          color: '#5C5044',
                          backgroundColor: '#F4EDE0',
                          border: '1px solid #DFD5C5',
                          borderRadius: '10px',
                          padding: '8px 10px',
                          marginBottom: '12px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '7px'
                        }}
                      >
                        <Sparkles size={13} style={{ color: '#C4923E', flexShrink: 0 }} />
                        <span>{spotlightItem.meta.predictionMethod}</span>
                      </div>

                      <p
                        style={{
                          fontSize: '15.5px',
                          color: '#5C5044',
                          lineHeight: 1.6,
                          margin: '0 0 14px 0'
                        }}
                      >
                        {spotlightItem.festival.description}
                      </p>

                      {/* 3-Year Predicted Dates Outlook */}
                      <div style={{ marginBottom: '14px' }}>
                        <span
                          style={{
                            display: 'block',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            letterSpacing: '0.08em',
                            color: '#7D7062',
                            marginBottom: '6px'
                          }}
                        >
                          {t('calendar.upcomingDates', 'Predicted Upcoming Dates')}
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {spotlightItem.meta.upcomingYears.map((yrPred) => {
                            const isCurrentYr = yrPred.year === selectedYear;
                            return (
                              <button
                                key={yrPred.year}
                                type="button"
                                onClick={() => {
                                  if (yrPred.year !== selectedYear || yrPred.monthIndex !== selectedMonthIdx) {
                                    triggerMonthFlip(yrPred.monthIndex, undefined, yrPred.year);
                                  }
                                  setSelectedDay(yrPred.startDay);
                                }}
                                style={{
                                  padding: '5px 9px',
                                  borderRadius: '8px',
                                  border: isCurrentYr ? '1.5px solid #24382F' : '1px solid #D8CBB8',
                                  backgroundColor: isCurrentYr ? '#E3E8DD' : '#F6F1E7',
                                  color: '#24382F',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                                title={yrPred.tithiNote}
                              >
                                <strong className="cl-mono">{yrPred.year}:</strong>{' '}
                                {yrPred.formattedRange.replace(`, ${yrPred.year}`, '')}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: '8px'
                        }}
                      >
                        <button
                          onClick={() => onSelectFestival(spotlightItem.festival)}
                          className="cl-btn-terracotta"
                          style={{ padding: '9px 14px', fontSize: '13.5px' }}
                        >
                          <span>{t('calendar.openStory', 'Open Living Story')}</span>
                          <ArrowUpRight size={15} />
                        </button>
                        {onLocateOnMap && (
                          <button
                            onClick={() => onLocateOnMap(spotlightItem.festival)}
                            className="cl-btn-outline"
                            style={{ padding: '9px 13px', fontSize: '13.5px' }}
                          >
                            <Compass size={14} style={{ color: '#B9573C' }} />
                            <span>{t('calendar.locateOnMap', 'Locate on Map')}</span>
                          </button>
                        )}
                        <a
                          href={buildGoogleCalendarUrl(spotlightItem.festival, spotlightItem.meta)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cl-btn-outline"
                          style={{
                            padding: '9px 12px',
                            fontSize: '13px',
                            textDecoration: 'none'
                          }}
                        >
                          <CalendarPlus size={14} style={{ color: '#24382F' }} />
                          <span>{t('calendar.googleCalendar', 'Google Calendar')}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            const ics = generateIcsContent([
                              {
                                festival: spotlightItem.festival,
                                startDate: spotlightItem.meta.startDate,
                                endDate: spotlightItem.meta.endDate,
                                predictionMethod: spotlightItem.meta.predictionMethod,
                                dateStatus: spotlightItem.meta.dateStatus,
                                tithiName: spotlightItem.meta.tithiName
                              }
                            ]);
                            downloadIcsFile(
                              `${spotlightItem.festival.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${selectedYear}.ics`,
                              ics
                            );
                          }}
                          className="cl-btn-outline"
                          style={{ padding: '9px 11px', fontSize: '13px' }}
                          title="Download .ics calendar invite"
                        >
                          <Download size={13} />
                          <span>{t('calendar.addIcs', '.ics')}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Complete Month Festival Lineup */}
                <div
                  style={{
                    backgroundColor: '#EDE5D6',
                    border: '1px solid #DFD5C5',
                    borderRadius: '20px',
                    padding: '18px'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '12px'
                    }}
                  >
                    <h4
                      className="cl-serif"
                      style={{ fontSize: '25px', fontWeight: 400, color: '#24382F', margin: 0 }}
                    >
                      {tMonth(selectedMonthIdx)} {t('calendar.celebrations', 'Celebrations')} ({currentMonthFestivals.length})
                    </h4>
                    <span style={{ fontSize: '13px', color: '#5C5044' }}>
                      {t('calendar.clickToHighlight', 'Click to highlight')}
                    </span>
                  </div>

                  {currentMonthFestivals.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {currentMonthFestivals.map(({ festival, meta }) => {
                        const isHighlighted =
                          selectedDay !== null &&
                          selectedDay >= meta.startDay &&
                          selectedDay <= meta.endDay;
                        return (
                          <div
                            key={festival.id}
                            onClick={() => setSelectedDay(meta.startDay)}
                            style={{
                              padding: '12px 14px',
                              borderRadius: '12px',
                              backgroundColor: '#FBF8F2',
                              border: isHighlighted ? '2px solid #A84A32' : '1px solid #D8CBB8',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '12px'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                              <div
                                style={{
                                  padding: '6px 10px',
                                  borderRadius: '10px',
                                  backgroundColor: meta.themeColor,
                                  color: '#FBF8F2',
                                  textAlign: 'center',
                                  flexShrink: 0,
                                  minWidth: '62px'
                                }}
                              >
                                <span style={{ display: 'block', fontSize: '10.5px', opacity: 0.9, fontWeight: 600 }}>
                                  {tMonth(selectedMonthIdx, true).toUpperCase()}
                                </span>
                                <span style={{ fontSize: '14px', fontWeight: 700 }}>
                                  {meta.startDay === meta.endDay
                                    ? meta.startDay
                                    : `${meta.startDay}–${meta.endDay}`}
                                </span>
                              </div>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                  <h5
                                    className="cl-serif"
                                    style={{
                                      fontSize: '21px',
                                      fontWeight: 500,
                                      color: '#24382F',
                                      margin: 0,
                                      lineHeight: 1.18
                                    }}
                                  >
                                    {tFestivalName(festival.name)}
                                  </h5>
                                  <span
                                    style={{
                                      fontSize: '10px',
                                      fontWeight: 700,
                                      padding: '1px 6px',
                                      borderRadius: '999px',
                                      backgroundColor:
                                        meta.dateStatus === 'verified' ? '#E3E8DD' : '#F4E5C8',
                                      color: meta.dateStatus === 'verified' ? '#24382F' : '#7A5418'
                                    }}
                                  >
                                    {meta.dateStatus === 'verified'
                                      ? t('calendar.verified', 'Verified')
                                      : t('calendar.predicted', 'Predicted')}
                                  </span>
                                </div>
                                <p style={{ fontSize: '13.5px', color: '#5C5044', margin: '3px 0 0 0' }}>
                                  {festival.location.place} · {meta.formattedRange}
                                </p>
                              </div>
                            </div>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectFestival(festival);
                              }}
                              style={{
                                padding: '7px 12px',
                                borderRadius: '8px',
                                border: '1px solid #C2B29B',
                                backgroundColor: '#F6F1E7',
                                color: '#24382F',
                                fontSize: '13px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                flexShrink: 0
                              }}
                            >
                              {t('calendar.storyBtn', 'Story ↗')}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#7C7467', fontSize: '12px' }}>
                      {t('calendar.noTraditions', 'No traditions match the active filter in this month.')}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : (
          /* 12-Month Almanac Grid View */
          <div className="cl-grid-3">
            {yearMonthThemes.map((mMeta) => {
              const monthFestivals = festivalsByMonthIndex[mMeta.index] || [];
              return (
                <div
                  key={mMeta.month}
                  style={{
                    padding: '20px',
                    borderRadius: '18px',
                    border: '1px solid #DFD5C5',
                    backgroundColor: '#EDE5D6',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '12px',
                        paddingBottom: '12px',
                        borderBottom: '1px solid #DFD5C5'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '10px',
                            backgroundColor: '#FBF9F4',
                            border: '1px solid #DFD5C5',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <Calendar size={17} style={{ color: '#B9573C' }} />
                        </div>
                        <div>
                          <h3
                            className="cl-serif"
                            style={{
                              fontSize: '25px',
                              fontWeight: 400,
                              color: '#24382F',
                              margin: 0
                            }}
                          >
                            {tMonth(mMeta.index)} {selectedYear}
                          </h3>
                          <span style={{ fontSize: '13.5px', color: '#5C5044' }}>
                            {mMeta.ritu}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedMonthIdx(mMeta.index);
                          setViewMode('monthly');
                        }}
                        style={{
                          padding: '5px 12px',
                          borderRadius: '999px',
                          border: 'none',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          backgroundColor: monthFestivals.length > 0 ? '#24382F' : '#FBF8F2',
                          color: monthFestivals.length > 0 ? '#FBF8F2' : '#5C5044',
                          cursor: 'pointer'
                        }}
                      >
                        {monthFestivals.length}{' '}
                        {monthFestivals.length === 1
                          ? t('calendar.event', 'Event')
                          : t('calendar.events', 'Events')}
                      </button>
                    </div>

                    <p
                      style={{
                        fontSize: '13.5px',
                        fontWeight: 600,
                        color: '#A84A32',
                        margin: '0 0 12px 0'
                      }}
                    >
                      {mMeta.themeTitle}
                    </p>

                    {monthFestivals.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {monthFestivals.map(({ festival, meta }) => (
                          <div
                            key={festival.id}
                            onClick={() => onSelectFestival(festival)}
                            style={{
                              padding: '12px 14px',
                              backgroundColor: '#FBF8F2',
                              border: '1px solid #D8CBB8',
                              borderRadius: '12px',
                              cursor: 'pointer'
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '8px',
                                marginBottom: '4px'
                              }}
                            >
                              <h4
                                className="cl-serif"
                                style={{
                                  fontSize: '20px',
                                  fontWeight: 500,
                                  color: '#24382F',
                                  margin: 0
                                }}
                              >
                                {tFestivalName(festival.name)}
                              </h4>
                              {festival.verified && (
                                <CheckCircle
                                  size={15}
                                  style={{ color: '#24382F', flexShrink: 0 }}
                                />
                              )}
                            </div>

                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '8px',
                                fontSize: '13px',
                                color: '#5C5044'
                              }}
                            >
                              <span style={{ color: '#A84A32', fontWeight: 600 }}>
                                {meta.formattedRange}
                              </span>
                              <span>{festival.location.place}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ padding: '20px 0', textAlign: 'center' }}>
                        <p style={{ fontSize: '12px', color: '#7C7467', fontStyle: 'italic', margin: 0 }}>
                          No documented traditions in this filter.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
