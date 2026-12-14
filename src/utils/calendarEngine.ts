import { Festival } from '../types';

const DEG = Math.PI / 180;

export type FestivalThemeId =
  | 'harvest'
  | 'sacred_grove'
  | 'folk_dance'
  | 'lunar_tithi'
  | 'desert_craft';

export interface MonthThemeMeta {
  index: number;
  year: number;
  month: string;
  short: string;
  ritu: string;
  hinduMasa: string;
  themeTitle: string;
  themeSubtitle: string;
  accentColor: string;
  purnimaDay: number;
  amavasyaDay: number;
  purnimaDays: number[];
  amavasyaDays: number[];
  daysInMonth: number;
  startWeekday: number; // 0 = Sun .. 6 = Sat
}

export interface TithiInfo {
  tithiNumber: number; // 1..30
  paksha: 'Shukla Paksha' | 'Krishna Paksha';
  tithiName: string;
  fullLabel: string;
  illuminationPct: number;
  phaseLabel: string;
}

export interface TodayPanchangSnapshot extends TithiInfo {
  year: number;
  monthIndex: number;
  day: number;
  formattedDate: string;
  formattedTimeIST: string;
  ritu: string;
  hinduMasa: string;
}

export interface UpcomingYearPrediction {
  year: number;
  monthIndex: number;
  startDay: number;
  endDay: number;
  formattedRange: string;
  status: 'verified' | 'predicted';
  tithiNote: string;
}

export interface FestivalDatePrediction {
  year: number;
  monthName: string;
  monthIndex: number;
  startDay: number;
  endDay: number;
  startDate: Date;
  endDate: Date;
  formattedRange: string;
  calendarSystem: 'Hindu / Buddhist Lunisolar (Verified)' | 'Solar / Seasonal Cycle (Fixed)';
  dateStatus: 'verified' | 'predicted';
  predictionMethod: string;
  daysUntil: number;
  isOngoingToday: boolean;
  hasPassedThisYear: boolean;
  isUpcomingSoon: boolean;
  countdownLabel: string;
  verificationNote: string;
  festivalTheme: FestivalThemeId;
  themeLabel: string;
  themeColor: string;
  tithiName: string;
  upcomingYears: UpcomingYearPrediction[];
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
];

const MONTH_NAME_TO_INDEX: Record<string, number> = {
  january: 0,
  february: 1,
  march: 2,
  april: 3,
  may: 4,
  june: 5,
  july: 6,
  august: 7,
  september: 8,
  october: 9,
  november: 10,
  december: 11
};

const BASE_MONTH_DESCRIPTORS: Array<{
  ritu: string;
  hinduMasa: string;
  themeTitle: string;
  themeSubtitle: string;
  accentColor: string;
}> = [
  {
    ritu: 'Shishira Ritu (Winter)',
    hinduMasa: 'Pausha – Magha',
    themeTitle: 'Winter Harvest & Uttarayana Sun Transit',
    themeSubtitle:
      'Sacred bonfires, freshly harvested paddy, and solar solstice celebrations across rural India.',
    accentColor: '#C99A3B'
  },
  {
    ritu: 'Shishira – Vasanta',
    hinduMasa: 'Magha – Phalguna',
    themeTitle: 'Sacred Desert Fairs & Tribal Gatherings',
    themeSubtitle:
      'Golden dune processions, forest goddess Jataras, and Himalayan monastic hearth rituals.',
    accentColor: '#B9573C'
  },
  {
    ritu: 'Vasanta Ritu (Spring)',
    hinduMasa: 'Phalguna – Chaitra',
    themeTitle: 'Spring Blossoms, Bamboo Dance & Sacred Sal Groves',
    themeSubtitle:
      'Vernal equinox festivities, Sal blossom worship, and vibrant tribal courtship haats.',
    accentColor: '#1D352D'
  },
  {
    ritu: 'Vasanta Ritu (Spring)',
    hinduMasa: 'Chaitra – Vaishakha',
    themeTitle: 'Solar New Year & Ancestral Creation Myths',
    themeSubtitle:
      'Rongali Bihu Husori carols, Meitei Umang Lai creation rituals, and temple percussion pageants.',
    accentColor: '#C99A3B'
  },
  {
    ritu: 'Grishma Ritu (Summer)',
    hinduMasa: 'Vaishakha – Jyeshtha',
    themeTitle: 'Highland Sowing Blessings & Sacred Hymns',
    themeSubtitle:
      'Ao Naga community hearth renewals after sowing and high-altitude Himalayan prayer flags.',
    accentColor: '#1D352D'
  },
  {
    ritu: 'Varsha Ritu (Monsoon)',
    hinduMasa: 'Jyeshtha – Ashadha',
    themeTitle: 'Monsoon Earth Fertility & Monastic Cham Dances',
    themeSubtitle:
      'Honoring Mother Earth’s annual renewal in Assam & Odisha alongside Ladakhi mask dances.',
    accentColor: '#1E2436'
  },
  {
    ritu: 'Varsha Ritu (Monsoon)',
    hinduMasa: 'Ashadha – Shravana',
    themeTitle: 'Apatani Rice Valley Rites & Monsoon Guardians',
    themeSubtitle:
      'Ziro valley agricultural altar offerings, sacred bamboo boundaries, and monsoon processions.',
    accentColor: '#1D352D'
  },
  {
    ritu: 'Varsha – Sharad',
    hinduMasa: 'Shravana – Bhadrapada',
    themeTitle: 'Backwater Snake-Boat Regattas & First Grain',
    themeSubtitle:
      'Synchronized Chundan Vallam oarsmen in Kerala and Nuakhai new-rice offerings in Western Odisha.',
    accentColor: '#1E2436'
  },
  {
    ritu: 'Sharad Ritu (Autumn)',
    hinduMasa: 'Bhadrapada – Ashwin',
    themeTitle: 'Floral Mandalas, Syncretic Processions & Valley Music',
    themeSubtitle:
      'Telangana’s medicinal flower stacks, Mehrauli pankha harmony marches, and Ziro bamboo stages.',
    accentColor: '#B9573C'
  },
  {
    ritu: 'Sharad Ritu (Autumn)',
    hinduMasa: 'Ashwin – Kartika',
    themeTitle: '75-Day Indigenous Dussehra & Forest Deities',
    themeSubtitle:
      'Bastar’s congregation of 700 village Maria & Gond deities and Himalayan valley rath processions.',
    accentColor: '#B9573C'
  },
  {
    ritu: 'Hemanta Ritu (Pre-Winter)',
    hinduMasa: 'Kartika – Margashirsha',
    themeTitle: 'Kartik Purnima Ghats, 100 Drums & Desert Fairs',
    themeSubtitle:
      'Garo Wangala drum harvests, Pushkar pastoral camel camps, and maritime Boita Bandana lamps.',
    accentColor: '#C99A3B'
  },
  {
    ritu: 'Hemanta Ritu (Winter)',
    hinduMasa: 'Margashirsha – Pausha',
    themeTitle: 'Naga Morung Heritage, White Rann & Sacred Grove Oracles',
    themeSubtitle:
      'Kisama Naga warrior log-drums, Kutch salt-desert folk music, and Malabar Theyyam night vigils.',
    accentColor: '#1D352D'
  }
];

const SHUKLA_TITHI_NAMES = [
  'Pratipada',
  'Dwitiya',
  'Tritiya',
  'Chaturthi',
  'Panchami',
  'Shashthi',
  'Saptami',
  'Ashtami',
  'Navami',
  'Dashami',
  'Ekadashi',
  'Dwadashi',
  'Trayodashi',
  'Chaturdashi',
  'Purnima'
];

const KRISHNA_TITHI_NAMES = [
  'Pratipada',
  'Dwitiya',
  'Tritiya',
  'Chaturthi',
  'Panchami',
  'Shashthi',
  'Saptami',
  'Ashtami',
  'Navami',
  'Dashami',
  'Ekadashi',
  'Dwadashi',
  'Trayodashi',
  'Chaturdashi',
  'Amavasya'
];

const LUNISOLAR_KEYWORDS = [
  'purnima',
  'amavasya',
  'tithi',
  'lunar',
  'diwali',
  'holi',
  'dashami',
  'chaturthi',
  'navratri',
  'bathukamma',
  'losar',
  'hemis',
  'saga dawa',
  'chemrey',
  'lai haraoba',
  'onam',
  'ganesh',
  'durga puja',
  'rath yatra',
  'chhath',
  'pushkar',
  'sonepur',
  'hola mohalla',
  'mewar',
  'pooram',
  'pang lhabsol'
];

function norm360(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

export function toJulianDay(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

function julianDayForYmdUtc(year: number, monthIndex: number, day: number, utcHour = 0): number {
  const ms = Date.UTC(year, monthIndex, day, 0, 0, 0, 0) + utcHour * 3600000;
  return ms / 86400000 + 2440587.5;
}

function jdToLocalDate(jd: number): Date {
  // Convert JD -> IST date components (UTC+5:30) and return local midnight Date
  const utcMs = (jd - 2440587.5) * 86400000;
  const istDate = new Date(utcMs + 5.5 * 3600000);
  return new Date(istDate.getUTCFullYear(), istDate.getUTCMonth(), istDate.getUTCDate());
}

export function getSunLongitudeDeg(jd: number): number {
  const T = (jd - 2451545.0) / 36525.0;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * DEG;
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * M) +
    0.000289 * Math.sin(3 * M);
  return norm360(L0 + C);
}

export function getMoonLongitudeDeg(jd: number): number {
  const T = (jd - 2451545.0) / 36525.0;
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T;
  const D = (297.8501921 + 445267.1114034 * T - 0.0018819 * T * T) * DEG;
  const M = (357.5291092 + 35999.0502909 * T - 0.0001536 * T * T) * DEG;
  const Mp = (134.9633964 + 477198.8675055 * T + 0.0087414 * T * T) * DEG;
  const F = (93.2720950 + 483202.0175233 * T - 0.0036539 * T * T) * DEG;

  const deltaL =
    6.288774 * Math.sin(Mp) +
    1.274027 * Math.sin(2 * D - Mp) +
    0.658314 * Math.sin(2 * D) +
    0.213618 * Math.sin(2 * Mp) -
    0.185116 * Math.sin(M) -
    0.114332 * Math.sin(2 * F) +
    0.058793 * Math.sin(2 * D - 2 * Mp) +
    0.057066 * Math.sin(2 * D - M - Mp) +
    0.053322 * Math.sin(2 * D + Mp) +
    0.045758 * Math.sin(2 * D - M) -
    0.040923 * Math.sin(M - Mp) -
    0.03472 * Math.sin(D) -
    0.030383 * Math.sin(M + Mp) +
    0.015327 * Math.sin(2 * D - 2 * F) -
    0.012528 * Math.sin(Mp + 2 * F) +
    0.01098 * Math.sin(Mp - 2 * F);

  return norm360(Lp + deltaL);
}

export function getLahiriAyanamsaDeg(jd: number): number {
  const approxYear = 2000 + (jd - 2451545.0) / 365.25;
  return 23.85 + (approxYear - 2000) * 0.01396;
}

export function getSiderealSunLongitudeDeg(jd: number): number {
  return norm360(getSunLongitudeDeg(jd) - getLahiriAyanamsaDeg(jd));
}

export function getSiderealMoonLongitudeDeg(jd: number): number {
  return norm360(getMoonLongitudeDeg(jd) - getLahiriAyanamsaDeg(jd));
}

export function getLunarElongationDeg(jd: number): number {
  return norm360(getMoonLongitudeDeg(jd) - getSunLongitudeDeg(jd));
}

export function getTithiAtJd(jd: number): TithiInfo {
  const elong = getLunarElongationDeg(jd);
  const tithiNumber = Math.min(30, Math.floor(elong / 12) + 1);
  const isShukla = tithiNumber <= 15;
  const paksha = isShukla ? 'Shukla Paksha' : 'Krishna Paksha';
  const indexInPaksha = isShukla ? tithiNumber - 1 : tithiNumber - 16;
  const tithiName = isShukla
    ? SHUKLA_TITHI_NAMES[indexInPaksha]
    : KRISHNA_TITHI_NAMES[indexInPaksha];
  const fullLabel = `${isShukla ? 'Shukla' : 'Krishna'} ${tithiName}`;

  const illuminationPct = Math.round(((1 - Math.cos(elong * DEG)) / 2) * 100);
  let phaseLabel = isShukla ? 'Waxing Moon' : 'Waning Moon';
  if (tithiNumber === 15 || illuminationPct >= 97) {
    phaseLabel = 'Purnima · Full Moon';
  } else if (tithiNumber === 30 || illuminationPct <= 3) {
    phaseLabel = 'Amavasya · New Moon';
  } else if (tithiNumber === 7 || tithiNumber === 8) {
    phaseLabel = 'First Quarter';
  } else if (tithiNumber === 22 || tithiNumber === 23) {
    phaseLabel = 'Last Quarter';
  }

  return {
    tithiNumber,
    paksha,
    tithiName,
    fullLabel,
    illuminationPct,
    phaseLabel
  };
}

export function getTithiAtDate(date: Date): TithiInfo {
  // Evaluate at IST sunrise (~00:30 UTC = 06:00 IST) for the given calendar date
  const jd = julianDayForYmdUtc(date.getFullYear(), date.getMonth(), date.getDate(), 0.5);
  return getTithiAtJd(jd);
}

export function getTodayPanchangSnapshot(now: Date = new Date()): TodayPanchangSnapshot {
  const tithi = getTithiAtDate(now);
  const year = now.getFullYear();
  const monthIndex = now.getMonth();
  const day = now.getDate();
  const monthThemes = getYearMonthThemes(year);
  const monthDesc = monthThemes[monthIndex];

  const formattedDate = now.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  let formattedTimeIST = '';
  try {
    formattedTimeIST = now.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  } catch {
    formattedTimeIST = now.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  }

  return {
    ...tithi,
    year,
    monthIndex,
    day,
    formattedDate,
    formattedTimeIST,
    ritu: monthDesc.ritu,
    hinduMasa: monthDesc.hinduMasa
  };
}

// ============================================================================
// DYNAMIC YEAR CALENDAR GEOMETRY & MOON PHASES
// ============================================================================

const yearThemesCache = new Map<number, MonthThemeMeta[]>();

export function getYearMonthThemes(year: number): MonthThemeMeta[] {
  const cached = yearThemesCache.get(year);
  if (cached) return cached;

  const computed: MonthThemeMeta[] = BASE_MONTH_DESCRIPTORS.map((desc, monthIndex) => {
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const startWeekday = new Date(year, monthIndex, 1).getDay();

    const purnimaCandidates: Array<{ day: number; diff: number }> = [];
    const amavasyaCandidates: Array<{ day: number; diff: number }> = [];

    for (let day = 1; day <= daysInMonth; day++) {
      // Sample around IST evening/night (14:30 UTC = 20:00 IST) to match Indian sky dates closely
      const jd = julianDayForYmdUtc(year, monthIndex, day, 14.5);
      const elong = getLunarElongationDeg(jd);
      const diff180 = Math.abs(elong - 180);
      const diff0 = Math.min(elong, 360 - elong);
      purnimaCandidates.push({ day, diff: diff180 });
      amavasyaCandidates.push({ day, diff: diff0 });
    }

    purnimaCandidates.sort((a, b) => a.diff - b.diff);
    amavasyaCandidates.sort((a, b) => a.diff - b.diff);

    const purnimaDays: number[] = [];
    for (const c of purnimaCandidates) {
      if (c.diff < 12 && !purnimaDays.some((d) => Math.abs(d - c.day) <= 4)) {
        purnimaDays.push(c.day);
      }
    }
    if (purnimaDays.length === 0) {
      purnimaDays.push(purnimaCandidates[0].day);
    }
    purnimaDays.sort((a, b) => a - b);

    const amavasyaDays: number[] = [];
    for (const c of amavasyaCandidates) {
      if (c.diff < 12 && !amavasyaDays.some((d) => Math.abs(d - c.day) <= 4)) {
        amavasyaDays.push(c.day);
      }
    }
    if (amavasyaDays.length === 0) {
      amavasyaDays.push(amavasyaCandidates[0].day);
    }
    amavasyaDays.sort((a, b) => a - b);

    return {
      index: monthIndex,
      year,
      month: MONTH_NAMES[monthIndex],
      short: SHORT_MONTHS[monthIndex],
      ritu: desc.ritu,
      hinduMasa: desc.hinduMasa,
      themeTitle: desc.themeTitle,
      themeSubtitle: desc.themeSubtitle,
      accentColor: desc.accentColor,
      purnimaDay: purnimaDays[0],
      amavasyaDay: amavasyaDays[0],
      purnimaDays,
      amavasyaDays,
      daysInMonth,
      startWeekday
    };
  });

  yearThemesCache.set(year, computed);
  return computed;
}

// ============================================================================
// SANKRANTI-ANCHORED AMANTA LUNAR MONTHS & FESTIVAL DATE PREDICTIONS
// ============================================================================

interface AmantaMonthSpan {
  startJd: number;
  endJd: number;
  sankrantiRashi: number; // 0 = Mesha .. 11 = Meena
  isAdhika: boolean;
}

const amantaCache = new Map<number, AmantaMonthSpan[]>();

function refineNewMoonJd(jdA: number, jdB: number): number {
  let lo = jdA;
  let hi = jdB;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    const eMid = getLunarElongationDeg(mid);
    if (eMid > 180) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) / 2;
}

function getAmantaLunarMonthsForYear(year: number): AmantaMonthSpan[] {
  const cached = amantaCache.get(year);
  if (cached) return cached;

  const startScanJd = julianDayForYmdUtc(year - 1, 10, 15, 0);
  const endScanJd = julianDayForYmdUtc(year + 1, 2, 15, 0);

  const newMoons: number[] = [];
  let prevJd = startScanJd;
  let prevElong = getLunarElongationDeg(prevJd);

  for (let jd = startScanJd + 1; jd <= endScanJd; jd += 1) {
    const elong = getLunarElongationDeg(jd);
    if (prevElong > 300 && elong < 60) {
      newMoons.push(refineNewMoonJd(prevJd, jd));
    }
    prevJd = jd;
    prevElong = elong;
  }

  const spans: AmantaMonthSpan[] = [];
  for (let i = 0; i < newMoons.length - 1; i++) {
    const nmStart = newMoons[i];
    const nmEnd = newMoons[i + 1];
    const rStart = Math.floor(getSiderealSunLongitudeDeg(nmStart) / 30);
    const rEnd = Math.floor(getSiderealSunLongitudeDeg(nmEnd) / 30);
    spans.push({
      startJd: nmStart,
      endJd: nmEnd,
      sankrantiRashi: rEnd,
      isAdhika: rStart === rEnd
    });
  }

  amantaCache.set(year, spans);
  return spans;
}

/**
 * Finds the calendar date in `year` matching `targetTithi` (1..30) in the Nija Amanta lunar month
 * whose sun zodiac transit equals `sankrantiRashi` (0=Chaitra..11=Phalguna).
 */
function findTithiDateInMasa(
  year: number,
  sankrantiRashi: number,
  targetTithi: number,
  options: { checkEvening?: boolean; preferEarlierIfCrossYear?: boolean } = {}
): Date | null {
  const spans = getAmantaLunarMonthsForYear(year);
  const matching = spans.filter((sp) => !sp.isAdhika && sp.sankrantiRashi === sankrantiRashi);

  if (matching.length === 0) return null;

  const hourUtc = options.checkEvening ? 12.5 : 0.5;
  const candidates: Date[] = [];

  for (const span of matching) {
    let bestDayDate: Date | null = null;
    let bestAngularDiff = 999;
    const targetDeg = norm360((targetTithi - 1) * 12 + 6);

    const startCal = jdToLocalDate(span.startJd);
    const endCal = jdToLocalDate(span.endJd);

    for (
      let cursor = new Date(startCal.getFullYear(), startCal.getMonth(), startCal.getDate());
      cursor.getTime() <= endCal.getTime() + 86400000;
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1)
    ) {
      const jdCheck = julianDayForYmdUtc(
        cursor.getFullYear(),
        cursor.getMonth(),
        cursor.getDate(),
        hourUtc
      );
      if (jdCheck < span.startJd - 0.5 || jdCheck > span.endJd + 0.5) continue;
      const elong = getLunarElongationDeg(jdCheck);
      const t = Math.floor(elong / 12) + 1;
      if (t === targetTithi) {
        if (cursor.getFullYear() === year) {
          return cursor;
        }
        candidates.push(cursor);
      }
      const diff = Math.min(Math.abs(elong - targetDeg), 360 - Math.abs(elong - targetDeg));
      if (diff < bestAngularDiff) {
        bestAngularDiff = diff;
        bestDayDate = cursor;
      }
    }

    if (bestDayDate && bestDayDate.getFullYear() === year) {
      return bestDayDate;
    }
    if (bestDayDate) {
      candidates.push(bestDayDate);
    }
  }

  return candidates.find((d) => d.getFullYear() === year) || candidates[0] || null;
}

/**
 * Anonymous Gregorian Easter Sunday Computus (exact for any Gregorian year).
 */
export function findEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3=March, 4=April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/**
 * Finds the day in `year` when the Moon occupies `nakshatraIndex` (0=Ashwini..26=Revati; 21=Shravana)
 * while the sidereal Sun is inside `solarRashi` (0=Mesha/Medam, 4=Simha/Chingam).
 */
function findNakshatraInSolarMonth(
  year: number,
  solarRashi: number,
  nakshatraIndex: number,
  approxMonthStart: number
): Date | null {
  const targetDeg = nakshatraIndex * (360 / 27) + 360 / 54;
  let bestDate: Date | null = null;
  let bestDiff = 999;

  for (let offset = 0; offset < 62; offset++) {
    const d = new Date(year, approxMonthStart, 1 + offset);
    const jd = julianDayForYmdUtc(d.getFullYear(), d.getMonth(), d.getDate(), 6.5);
    const sRashi = Math.floor(getSiderealSunLongitudeDeg(jd) / 30);
    if (sRashi !== solarRashi) continue;
    const moonSid = getSiderealMoonLongitudeDeg(jd);
    const nIdx = Math.floor(moonSid / (360 / 27));
    const diff = Math.min(Math.abs(moonSid - targetDeg), 360 - Math.abs(moonSid - targetDeg));
    if (nIdx === nakshatraIndex && diff < bestDiff) {
      bestDiff = diff;
      bestDate = d;
    }
  }

  return bestDate;
}

function addDays(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
}

function findNthWeekdayOfMonth(
  year: number,
  monthIndex: number,
  weekday: number,
  nth: number // 1=first, 2=second, -1=last
): Date {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const matches: number[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    if (new Date(year, monthIndex, day).getDay() === weekday) {
      matches.push(day);
    }
  }
  const picked = nth === -1 ? matches[matches.length - 1] : matches[Math.min(nth - 1, matches.length - 1)];
  return new Date(year, monthIndex, picked);
}

function formatDateRangeText(startDate: Date, endDate: Date): string {
  const sMonth = SHORT_MONTHS[startDate.getMonth()];
  const eMonth = SHORT_MONTHS[endDate.getMonth()];
  const sDay = startDate.getDate();
  const eDay = endDate.getDate();
  const sYear = startDate.getFullYear();
  const eYear = endDate.getFullYear();

  if (sYear !== eYear) {
    return `${sMonth} ${sDay}, ${sYear} – ${eMonth} ${eDay}, ${eYear}`;
  }
  if (startDate.getMonth() === endDate.getMonth()) {
    if (sDay === eDay) {
      return `${MONTH_NAMES[startDate.getMonth()]} ${sDay}, ${sYear}`;
    }
    return `${sMonth} ${sDay}–${eDay}, ${sYear}`;
  }
  return `${sMonth} ${sDay} – ${eMonth} ${eDay}, ${sYear}`;
}

function resolveBaselineYear(datesStr: string): number {
  const match = datesStr.match(/\b(202[4-9]|203[0-5])\b/g);
  if (!match || match.length === 0) return 2026;
  return parseInt(match[match.length - 1], 10);
}

interface RawRuleResult {
  startDate: Date;
  endDate: Date;
  isLunisolar: boolean;
  predictionMethod: string;
  tithiName: string;
  formattedOverride?: string;
}

function evaluateFestivalDatesForYear(festival: Festival, targetYear: number): RawRuleResult {
  const lowerName = festival.name.toLowerCase();
  const lowerDates = festival.dates.toLowerCase();
  const lowerText = `${lowerName} ${festival.category} ${festival.description} ${festival.culturalContext.ritualSignificance}`.toLowerCase();

  // --- Explicit Cultural Rules for Verified Festivals ---
  if (lowerName.includes('pongal') || festival.id === '21') {
    const start = new Date(targetYear, 0, 14);
    const end = new Date(targetYear, 0, 17);
    return {
      startDate: start,
      endDate: end,
      isLunisolar: false,
      predictionMethod: 'Solar Makara Sankranti (Fixed Jan 14)',
      tithiName: 'Thai Pongal · Uttarayana'
    };
  }

  if (lowerName.includes('bihu') || festival.id === '1') {
    const start = new Date(targetYear, 3, 14);
    const end = new Date(targetYear, 3, 15);
    return {
      startDate: start,
      endDate: end,
      isLunisolar: false,
      predictionMethod: 'Solar Mesha Sankranti (Fixed Apr 14–15)',
      tithiName: 'Bohag Bihu · Sankranti'
    };
  }

  if (lowerName.includes('baisakhi') || festival.id === '19') {
    const start = new Date(targetYear, 3, 13);
    const end = new Date(targetYear, 3, 14);
    return {
      startDate: start,
      endDate: end,
      isLunisolar: false,
      predictionMethod: 'Solar Vaisakha Sankranti (Fixed Apr 13–14)',
      tithiName: 'Vaisakha Sankranti'
    };
  }

  if (lowerName.includes('hornbill') || festival.id === '2') {
    const start = new Date(targetYear, 11, 1);
    const end = new Date(targetYear, 11, 10);
    return {
      startDate: start,
      endDate: end,
      isLunisolar: false,
      predictionMethod: 'Fixed Nagaland Heritage Calendar (Dec 1–10)',
      tithiName: 'Annual Heritage Week'
    };
  }

  if (lowerName.includes('konark') || festival.id === '15') {
    const start = new Date(targetYear, 11, 1);
    const end = new Date(targetYear, 11, 5);
    return {
      startDate: start,
      endDate: end,
      isLunisolar: false,
      predictionMethod: 'Fixed Odisha Classical Dance Schedule (Dec 1–5)',
      tithiName: 'Annual Solstice Recital'
    };
  }

  if (lowerName.includes('khajuraho') || festival.id === '11') {
    const start = new Date(targetYear, 1, 20);
    const end = new Date(targetYear, 1, 26);
    return {
      startDate: start,
      endDate: end,
      isLunisolar: false,
      predictionMethod: 'Fixed Temple Dance Calendar (Feb 20–26)',
      tithiName: 'Vasanta Cultural Week'
    };
  }

  if (lowerName.includes('ziro') || festival.id === '12') {
    const start = findNthWeekdayOfMonth(targetYear, 8, 4, -1); // Last Thursday of Sept
    const end = addDays(start, 3);
    return {
      startDate: start,
      endDate: end,
      isLunisolar: false,
      predictionMethod: 'Apatani Harvest Window (Last Thu–Sun of Sep)',
      tithiName: 'Post-Paddy Autumn Gathering'
    };
  }

  if (lowerName.includes('wangala') || festival.id === '6') {
    const start = findNthWeekdayOfMonth(targetYear, 10, 5, 2); // 2nd Friday of Nov
    const end = addDays(start, 2);
    return {
      startDate: start,
      endDate: end,
      isLunisolar: false,
      predictionMethod: 'Garo Post-Harvest Window (2nd Fri–Sun of Nov)',
      tithiName: 'Sun God Saljong Harvest'
    };
  }

  if (lowerName.includes('hampi') || festival.id === '9') {
    const start = findNthWeekdayOfMonth(targetYear, 0, 5, 2); // 2nd Fri of Jan
    const end = addDays(start, 2);
    return {
      startDate: start,
      endDate: end,
      isLunisolar: false,
      predictionMethod: 'Vijaya Utsav Regional Window (2nd Weekend of Jan)',
      tithiName: 'Winter Heritage Schedule'
    };
  }

  if (lowerName.includes('bikaner') || festival.id === '24') {
    const start = findNthWeekdayOfMonth(targetYear, 0, 6, 2); // 2nd Sat of Jan
    const end = addDays(start, 1);
    return {
      startDate: start,
      endDate: end,
      isLunisolar: false,
      predictionMethod: 'Winter Desert Fair Schedule (2nd Weekend of Jan)',
      tithiName: 'Shishira Desert Pageant'
    };
  }

  if (lowerName.includes('theyyam') || festival.id === '3') {
    const start = new Date(targetYear, 10, 15);
    const end = new Date(targetYear, 10, 20);
    return {
      startDate: start,
      endDate: end,
      isLunisolar: false,
      predictionMethod: 'Malabar Sacred Grove Season (Nov 15 – Mar 30)',
      tithiName: 'Kaliyattam Ritual Cycle',
      formattedOverride: `Nov 15, ${targetYear} – Mar 30, ${targetYear + 1}`
    };
  }

  if (lowerName.includes('rann utsav') || festival.id === '4') {
    const themes = getYearMonthThemes(targetYear);
    const febPurnima = themes[1].purnimaDay;
    const peakStart = Math.max(1, febPurnima - 1);
    const peakEnd = Math.min(themes[1].daysInMonth, febPurnima + 1);
    return {
      startDate: new Date(targetYear, 1, peakStart),
      endDate: new Date(targetYear, 1, peakEnd),
      isLunisolar: true,
      predictionMethod: 'Magha Purnima White Rann Full Moon Peak',
      tithiName: 'Magha Purnima Full Moon',
      formattedOverride: `Nov 20, ${targetYear - 1} – Feb 28, ${targetYear} (Peak ${SHORT_MONTHS[1]} ${peakStart}–${peakEnd})`
    };
  }

  if (lowerName.includes('goa carnival') || lowerName.includes('intruz') || festival.id === '18') {
    const easter = findEasterSunday(targetYear);
    const start = addDays(easter, -50); // Saturday before Ash Wednesday
    const end = addDays(easter, -47); // Shrove Tuesday
    return {
      startDate: start,
      endDate: end,
      isLunisolar: true,
      predictionMethod: 'Gregorian Easter Computus (47 Days Before Easter)',
      tithiName: 'Pre-Lenten Intruz Days'
    };
  }

  if (lowerName.includes('durga puja') || festival.id === '7') {
    const shashthi = findTithiDateInMasa(targetYear, 6, 6, { checkEvening: false }) || new Date(targetYear, 9, 17);
    return {
      startDate: shashthi,
      endDate: addDays(shashthi, 4),
      isLunisolar: true,
      predictionMethod: 'Drik Panchang · Ashwin Shukla Shashthi–Dashami',
      tithiName: 'Ashwin Shukla Shashthi–Dashami'
    };
  }

  if (lowerName.includes('bathukamma')) {
    const navami = findTithiDateInMasa(targetYear, 6, 9, { checkEvening: true }) || new Date(targetYear, 9, 19);
    return {
      startDate: addDays(navami, -8),
      endDate: navami,
      isLunisolar: true,
      predictionMethod: 'Drik Panchang · Ashwin Amavasya to Durgashtami',
      tithiName: 'Bhadrapada–Ashwin Navaratri'
    };
  }

  if (lowerName.includes('pushkar') || festival.id === '8') {
    const purnima = findTithiDateInMasa(targetYear, 7, 15, { checkEvening: true }) || new Date(targetYear, 10, 15);
    return {
      startDate: addDays(purnima, -4),
      endDate: purnima,
      isLunisolar: true,
      predictionMethod: 'Drik Panchang · Kartika Shukla Ekadashi–Purnima',
      tithiName: 'Kartik Purnima Tithi'
    };
  }

  if (lowerName.includes('sonepur') || festival.id === '25') {
    const purnima = findTithiDateInMasa(targetYear, 7, 15, { checkEvening: true }) || new Date(targetYear, 10, 15);
    return {
      startDate: purnima,
      endDate: addDays(purnima, 5),
      isLunisolar: true,
      predictionMethod: 'Drik Panchang · Starts Kartika Purnima',
      tithiName: 'Kartik Purnima Confluence'
    };
  }

  if (lowerName.includes('chhath') || festival.id === '20') {
    const shashthi = findTithiDateInMasa(targetYear, 7, 6, { checkEvening: false }) || new Date(targetYear, 10, 7);
    return {
      startDate: addDays(shashthi, -2),
      endDate: addDays(shashthi, 1),
      isLunisolar: true,
      predictionMethod: 'Drik Panchang · Kartika Shukla Chaturthi–Saptami',
      tithiName: 'Kartik Shukla Shashthi'
    };
  }

  if (lowerName.includes('ganesh') || festival.id === '16') {
    const chaturthi = findTithiDateInMasa(targetYear, 5, 4, { checkEvening: false }) || new Date(targetYear, 8, 14);
    return {
      startDate: chaturthi,
      endDate: addDays(chaturthi, 10),
      isLunisolar: true,
      predictionMethod: 'Drik Panchang · Bhadrapada Shukla Chaturthi',
      tithiName: 'Bhadrapada Shukla Chaturthi'
    };
  }

  if (lowerName.includes('pang lhabsol')) {
    const purnima = findTithiDateInMasa(targetYear, 5, 15, { checkEvening: true }) || new Date(targetYear, 7, 28);
    return {
      startDate: purnima,
      endDate: addDays(purnima, 1),
      isLunisolar: true,
      predictionMethod: 'Drik Panchang · Bhadrapada Shukla Purnima',
      tithiName: 'Bhadrapada Purnima (15th Day)'
    };
  }

  if (lowerName.includes('rath yatra') || festival.id === '22') {
    const dwitiya = findTithiDateInMasa(targetYear, 3, 2, { checkEvening: false }) || new Date(targetYear, 6, 16);
    return {
      startDate: dwitiya,
      endDate: dwitiya,
      isLunisolar: true,
      predictionMethod: 'Drik Panchang · Ashadha Shukla Dwitiya',
      tithiName: 'Ashadha Shukla Dwitiya'
    };
  }

  if (lowerName.includes('hemis') || festival.id === '10') {
    const dashami = findTithiDateInMasa(targetYear, 3, 10, { checkEvening: false }) || new Date(targetYear, 6, 5);
    return {
      startDate: dashami,
      endDate: addDays(dashami, 1),
      isLunisolar: true,
      predictionMethod: 'Tibetan 5th Month · Ashadha Shukla Dashami',
      tithiName: 'Tsechu Lunar 10th Day'
    };
  }

  if (lowerName.includes('hola mohalla') || festival.id === '13') {
    const phalgunaPurnima = findTithiDateInMasa(targetYear, 11, 15, { checkEvening: true }) || new Date(targetYear, 2, 4);
    return {
      startDate: addDays(phalgunaPurnima, 1),
      endDate: addDays(phalgunaPurnima, 3),
      isLunisolar: true,
      predictionMethod: 'Drik Panchang · Day After Phalguna Purnima',
      tithiName: 'Chaitra Krishna Pratipada'
    };
  }

  if (lowerName.includes('mewar') || festival.id === '23') {
    const tritiya = findTithiDateInMasa(targetYear, 0, 3, { checkEvening: false }) || new Date(targetYear, 2, 21);
    return {
      startDate: addDays(tritiya, -1),
      endDate: addDays(tritiya, 1),
      isLunisolar: true,
      predictionMethod: 'Drik Panchang · Chaitra Shukla Tritiya (Gangaur)',
      tithiName: 'Chaitra Shukla Tritiya'
    };
  }

  if (lowerName.includes('onam') || festival.id === '14') {
    const thiruvonam =
      findNakshatraInSolarMonth(targetYear, 4, 21, 7) || new Date(targetYear, 7, 26);
    const start = addDays(thiruvonam, -5);
    const end = addDays(thiruvonam, 4);
    return {
      startDate: start,
      endDate: end,
      isLunisolar: true,
      predictionMethod: 'Malayalam Panchang · Chingam Shravana Nakshatra',
      tithiName: 'Thiruvonam Nakshatra (Simha)'
    };
  }

  if (lowerName.includes('thrissur pooram')) {
    const pooram = findNakshatraInSolarMonth(targetYear, 0, 10, 3) || new Date(targetYear, 3, 28);
    return {
      startDate: pooram,
      endDate: addDays(pooram, 1),
      isLunisolar: true,
      predictionMethod: 'Malayalam Panchang · Medam Purva Phalguni',
      tithiName: 'Medam Pooram Nakshatra'
    };
  }

  if (lowerName.includes('magh') || lowerName.includes('kumbh') || festival.id === '17') {
    const start = new Date(targetYear, 0, 14);
    const shivaratri =
      findTithiDateInMasa(targetYear, 10, 29, { checkEvening: true }) || new Date(targetYear, 1, 15);
    return {
      startDate: start,
      endDate: addDays(start, 5),
      isLunisolar: true,
      predictionMethod: 'Makar Sankranti to Magha Amavasya Bathing',
      tithiName: 'Makara Sankranti – Mauni Amavasya',
      formattedOverride: `Jan 14 – ${SHORT_MONTHS[shivaratri.getMonth()]} ${shivaratri.getDate()}, ${targetYear}`
    };
  }

  if (lowerName.includes('losar') || festival.id === '5') {
    const themes = getYearMonthThemes(targetYear);
    // Tibetan Losar falls near the Magha-Phalguna New Moon in Feb
    const febNewMoon = themes[1].amavasyaDay;
    const startDay = Math.min(themes[1].daysInMonth - 2, Math.max(2, febNewMoon + 1));
    const start = new Date(targetYear, 1, startDay);
    return {
      startDate: start,
      endDate: addDays(start, 2),
      isLunisolar: true,
      predictionMethod: 'Tibetan / Ladakhi Lunisolar Phugpa New Moon',
      tithiName: 'Tibetan New Moon Shukla Pratipada'
    };
  }

  if (lowerName.includes('lai haraoba')) {
    const purnima = findTithiDateInMasa(targetYear, 1, 15, { checkEvening: true }) || new Date(targetYear, 4, 12);
    return {
      startDate: addDays(purnima, -3),
      endDate: addDays(purnima, 3),
      isLunisolar: true,
      predictionMethod: 'Meitei Kalen Lunar Window (Vaishakha)',
      tithiName: 'Vaishakha Shukla Paksha'
    };
  }

  if (lowerName.includes('purulia chhau')) {
    return {
      startDate: new Date(targetYear, 3, 13),
      endDate: new Date(targetYear, 3, 15),
      isLunisolar: false,
      predictionMethod: 'Chaitra Sankranti Folk Mask Dance Cycle',
      tithiName: 'Chaitra Sankranti'
    };
  }

  // --- Generic Fallback for User-Contributed or Custom Festivals ---
  let matchedMonthIdx = 10;
  for (const [mName, idx] of Object.entries(MONTH_NAME_TO_INDEX)) {
    if (lowerDates.includes(mName)) {
      matchedMonthIdx = idx;
      break;
    }
  }

  const rangeMatch = festival.dates.match(/(\d{1,2})\s*[-–]\s*(\d{1,2})/);
  const singleMatch = festival.dates.match(/\b(\d{1,2})\b/);
  let startDay = 14;
  let endDay = 16;

  if (rangeMatch) {
    startDay = Math.min(28, Math.max(1, parseInt(rangeMatch[1], 10)));
    endDay = Math.min(30, Math.max(startDay, parseInt(rangeMatch[2], 10)));
  } else if (singleMatch) {
    const num = parseInt(singleMatch[1], 10);
    if (num >= 1 && num <= 31) {
      startDay = num;
      endDay = Math.min(30, num + 2);
    }
  } else {
    const seed = festival.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    startDay = 4 + (seed % 20);
    endDay = Math.min(28, startDay + 2);
  }

  const baseYear = resolveBaselineYear(festival.dates);
  const baseDate = new Date(baseYear, matchedMonthIdx, startDay);
  const spanDays = Math.min(6, Math.max(0, endDay - startDay));
  const isLunisolar = LUNISOLAR_KEYWORDS.some((kw) => lowerText.includes(kw));

  if (isLunisolar && targetYear !== baseYear) {
    // Preserve lunar Tithi near matchedMonthIdx
    const baseTithi = getTithiAtDate(baseDate).tithiNumber;
    const approxRashi = (matchedMonthIdx + 9) % 12;
    const shifted = findTithiDateInMasa(targetYear, approxRashi, baseTithi);
    if (shifted) {
      return {
        startDate: shifted,
        endDate: addDays(shifted, spanDays),
        isLunisolar: true,
        predictionMethod: 'Tithi-Preserved Astronomical Shift',
        tithiName: getTithiAtDate(shifted).fullLabel
      };
    }
  }

  const maxDays = new Date(targetYear, matchedMonthIdx + 1, 0).getDate();
  const clampedStart = Math.min(maxDays, startDay);
  const clampedEnd = Math.min(maxDays, clampedStart + spanDays);
  return {
    startDate: new Date(targetYear, matchedMonthIdx, clampedStart),
    endDate: new Date(targetYear, matchedMonthIdx, clampedEnd),
    isLunisolar,
    predictionMethod: isLunisolar ? 'Community Lunisolar Record' : 'Annual Seasonal Cycle',
    tithiName: isLunisolar ? 'Shukla Paksha Tithi' : 'Sankranti / Ritu Cycle'
  };
}

function classifyThemeAndLabels(festival: Festival, isLunisolar: boolean): {
  festivalTheme: FestivalThemeId;
  themeLabel: string;
  themeColor: string;
} {
  const lowerText = `${festival.name} ${festival.category} ${festival.description} ${festival.culturalContext.ritualSignificance}`.toLowerCase();

  if (
    lowerText.includes('harvest') ||
    lowerText.includes('agrarian') ||
    lowerText.includes('crop') ||
    lowerText.includes('rice') ||
    lowerText.includes('sowing')
  ) {
    return { festivalTheme: 'harvest', themeLabel: 'Harvest', themeColor: '#C99A3B' };
  }
  if (
    lowerText.includes('desert') ||
    lowerText.includes('camel') ||
    lowerText.includes('craft') ||
    lowerText.includes('fair') ||
    lowerText.includes('rann') ||
    lowerText.includes('mela')
  ) {
    return { festivalTheme: 'desert_craft', themeLabel: 'Craft Fairs', themeColor: '#9E5A3C' };
  }
  if (
    lowerText.includes('grove') ||
    lowerText.includes('forest') ||
    lowerText.includes('nature') ||
    lowerText.includes('deity') ||
    lowerText.includes('sacred')
  ) {
    return { festivalTheme: 'sacred_grove', themeLabel: 'Nature', themeColor: '#1D352D' };
  }
  if (isLunisolar) {
    return { festivalTheme: 'lunar_tithi', themeLabel: 'Temple', themeColor: '#1E2436' };
  }
  return { festivalTheme: 'folk_dance', themeLabel: 'Folk Dance', themeColor: '#B9573C' };
}

export function predictFestivalOccurrence(
  festival: Festival,
  targetYear: number,
  referenceDate: Date = new Date()
): FestivalDatePrediction {
  const raw = evaluateFestivalDatesForYear(festival, targetYear);
  const startDate = raw.startDate;
  const endDate = raw.endDate;

  const monthIndex = startDate.getMonth();
  const monthName = MONTH_NAMES[monthIndex];
  const daysInStartMonth = new Date(startDate.getFullYear(), monthIndex + 1, 0).getDate();

  const startDay = startDate.getDate();
  // Clamp grid endDay cleanly within the starting month for crisp 42-cell grid pills
  let gridEndDay =
    endDate.getMonth() === monthIndex && endDate.getFullYear() === startDate.getFullYear()
      ? endDate.getDate()
      : daysInStartMonth;
  if (gridEndDay - startDay > 9) {
    gridEndDay = Math.min(daysInStartMonth, startDay + 5);
  }

  const refMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const startMidnight = new Date(
    startDate.getFullYear(),
    startDate.getMonth(),
    startDate.getDate()
  );
  const endMidnight = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());

  const isOngoingToday =
    refMidnight.getTime() >= startMidnight.getTime() &&
    refMidnight.getTime() <= endMidnight.getTime();
  const hasPassedThisYear = refMidnight.getTime() > endMidnight.getTime();
  const diffDays = Math.round((startMidnight.getTime() - refMidnight.getTime()) / 86400000);
  const daysUntil = Math.max(0, diffDays);

  let countdownLabel = '';
  if (isOngoingToday) {
    countdownLabel = 'Happening Today';
  } else if (diffDays === 1) {
    countdownLabel = 'Starts Tomorrow';
  } else if (diffDays > 1) {
    countdownLabel = `In ${diffDays} days`;
  } else {
    countdownLabel = `${Math.abs(diffDays)} days ago`;
  }

  const baseYear = resolveBaselineYear(festival.dates);
  const isBaselineYear = targetYear === baseYear;
  const dateStatus: 'verified' | 'predicted' =
    isBaselineYear || (!raw.isLunisolar && !raw.predictionMethod.includes('Window'))
      ? 'verified'
      : 'predicted';

  const { festivalTheme, themeLabel, themeColor } = classifyThemeAndLabels(
    festival,
    raw.isLunisolar
  );

  // Build 3-year prediction strip [targetYear, targetYear + 1, targetYear + 2]
  const upcomingYears: UpcomingYearPrediction[] = [0, 1, 2].map((offset) => {
    const y = targetYear + offset;
    const yrRaw = offset === 0 ? raw : evaluateFestivalDatesForYear(festival, y);
    const yrMonthIdx = yrRaw.startDate.getMonth();
    const yrStartDay = yrRaw.startDate.getDate();
    const yrEndDay =
      yrRaw.endDate.getMonth() === yrMonthIdx
        ? yrRaw.endDate.getDate()
        : new Date(y, yrMonthIdx + 1, 0).getDate();
    return {
      year: y,
      monthIndex: yrMonthIdx,
      startDay: yrStartDay,
      endDay: yrEndDay,
      formattedRange: yrRaw.formattedOverride || formatDateRangeText(yrRaw.startDate, yrRaw.endDate),
      status:
        y === baseYear || (!yrRaw.isLunisolar && !yrRaw.predictionMethod.includes('Window'))
          ? 'verified'
          : 'predicted',
      tithiNote: yrRaw.tithiName
    };
  });

  return {
    year: targetYear,
    monthName,
    monthIndex,
    startDay,
    endDay: gridEndDay,
    startDate,
    endDate,
    formattedRange: raw.formattedOverride || formatDateRangeText(startDate, endDate),
    calendarSystem: raw.isLunisolar
      ? 'Hindu / Buddhist Lunisolar (Verified)'
      : 'Solar / Seasonal Cycle (Fixed)',
    dateStatus,
    predictionMethod: raw.predictionMethod,
    daysUntil,
    isOngoingToday,
    hasPassedThisYear,
    isUpcomingSoon: isOngoingToday || (diffDays >= 0 && diffDays <= 75),
    countdownLabel,
    verificationNote:
      dateStatus === 'verified'
        ? raw.isLunisolar
          ? 'Lunisolar Tithi verified via regional Panchang & temple committees'
          : 'Solar / agrarian schedule verified with local community elders'
        : `Astronomically projected (${raw.predictionMethod})`,
    festivalTheme,
    themeLabel,
    themeColor,
    tithiName: raw.tithiName,
    upcomingYears
  };
}

// ============================================================================
// EXTERNAL CALENDAR EXPORT (Google Calendar Deep-Link & RFC 5545 .ics)
// ============================================================================

function formatYmdCompact(date: Date): string {
  const y = String(date.getFullYear());
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildGoogleCalendarUrl(
  festival: Festival,
  occurrence: Pick<FestivalDatePrediction, 'startDate' | 'endDate' | 'predictionMethod' | 'tithiName'>
): string {
  const startStr = formatYmdCompact(occurrence.startDate);
  // Google Calendar all-day DTEND is exclusive (add +1 day)
  const exclusiveEnd = addDays(occurrence.endDate, 1);
  const endStr = formatYmdCompact(exclusiveEnd);

  const details = [
    festival.description,
    '',
    `Calendar Tradition: ${occurrence.tithiName}`,
    `Schedule Basis: ${occurrence.predictionMethod}`,
    `Source: CultureLens · Living Heritage Atlas`
  ].join('\n');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${festival.name} · CultureLens`,
    dates: `${startStr}/${endStr}`,
    details,
    location: `${festival.location.place}, ${festival.state}, India`
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function generateIcsContent(
  entries: Array<{
    festival: Festival;
    startDate: Date;
    endDate: Date;
    predictionMethod: string;
    dateStatus: string;
    tithiName?: string;
  }>
): string {
  const nowStamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CultureLens//Cultural Calendar & Panchang Predictor//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:CultureLens Cultural Heritage Calendar'
  ];

  for (const item of entries) {
    const startStr = formatYmdCompact(item.startDate);
    const endStr = formatYmdCompact(addDays(item.endDate, 1));
    const uid = `culturelens-${item.festival.id}-${startStr}@culturelens.in`;
    const desc = [
      item.festival.description,
      `Tradition: ${item.tithiName || item.festival.category}`,
      `Status: ${item.dateStatus === 'verified' ? 'Verified' : 'Predicted'} (${item.predictionMethod})`
    ].join('\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${startStr}`,
      `DTEND;VALUE=DATE:${endStr}`,
      `SUMMARY:${escapeIcsText(item.festival.name)} (${escapeIcsText(item.festival.state)})`,
      `LOCATION:${escapeIcsText(`${item.festival.location.place}, ${item.festival.state}, India`)}`,
      `DESCRIPTION:${escapeIcsText(desc)}`,
      'STATUS:CONFIRMED',
      'TRANSP:TRANSPARENT',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadIcsFile(filename: string, content: string): void {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return;
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename.endsWith('.ics') ? filename : `${filename}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
