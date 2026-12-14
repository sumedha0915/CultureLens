import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  SiteLanguageCode,
  SiteLanguageOption,
  SITE_LANGUAGES,
  UI_TRANSLATIONS,
  MONTH_NAMES_BY_LANG,
  WEEKDAYS_BY_LANG,
  REGIONS_BY_LANG,
  FESTIVAL_NAMES_BY_LANG,
  STATES_BY_LANG
} from './siteTranslations';

export type { SiteLanguageCode, SiteLanguageOption };
export { SITE_LANGUAGES };

const STORAGE_KEY = 'culturelens_site_lang_v1';

interface LanguageContextValue {
  lang: SiteLanguageCode;
  setLang: (code: SiteLanguageCode) => void;
  t: (key: string, fallback?: string) => string;
  tMonth: (monthIndex: number, short?: boolean) => string;
  tWeekday: (weekdayIndex: number) => string;
  tRegion: (region: string) => string;
  tFestivalName: (name: string) => string;
  tState: (state: string) => string;
  tCategory: (category: string) => string;
  currentLanguageInfo: SiteLanguageOption;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function resolveCategoryTranslation(lang: SiteLanguageCode, category: string): string {
  const lower = category.toLowerCase();
  if (lower.includes('harvest')) return UI_TRANSLATIONS[lang]['cat.harvest'] || category;
  if (lower.includes('nature') || lower.includes('grove') || lower.includes('sacred')) {
    return UI_TRANSLATIONS[lang]['cat.sacred_grove'] || category;
  }
  if (lower.includes('dance') || lower.includes('music') || lower.includes('art') || lower.includes('carnival') || lower.includes('martial')) {
    return UI_TRANSLATIONS[lang]['cat.folk_dance'] || category;
  }
  if (lower.includes('fair') || lower.includes('desert') || lower.includes('craft') || lower.includes('cattle')) {
    return UI_TRANSLATIONS[lang]['cat.desert_craft'] || category;
  }
  if (lower.includes('religious') || lower.includes('temple') || lower.includes('buddhist') || lower.includes('new year')) {
    return UI_TRANSLATIONS[lang]['cat.lunar_tithi'] || category;
  }
  return category;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<SiteLanguageCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as SiteLanguageCode | null;
      if (saved && UI_TRANSLATIONS[saved]) return saved;
    } catch {
      // Ignore storage restrictions
    }
    return 'en';
  });

  const setLang = (next: SiteLanguageCode) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const t = (key: string, fallback?: string): string => {
    return UI_TRANSLATIONS[lang]?.[key] || UI_TRANSLATIONS.en[key] || fallback || key;
  };

  const tMonth = (monthIndex: number, short = false): string => {
    const idx = ((monthIndex % 12) + 12) % 12;
    const set = MONTH_NAMES_BY_LANG[lang] || MONTH_NAMES_BY_LANG.en;
    return short ? set.short[idx] : set.full[idx];
  };

  const tWeekday = (weekdayIndex: number): string => {
    const idx = ((weekdayIndex % 7) + 7) % 7;
    const set = WEEKDAYS_BY_LANG[lang] || WEEKDAYS_BY_LANG.en;
    return set[idx];
  };

  const tRegion = (region: string): string => {
    return REGIONS_BY_LANG[lang]?.[region] || region;
  };

  const tFestivalName = (name: string): string => {
    if (lang === 'en') return name;
    return FESTIVAL_NAMES_BY_LANG[lang]?.[name] || name;
  };

  const tState = (state: string): string => {
    if (lang === 'en') return state;
    return STATES_BY_LANG[lang]?.[state] || state;
  };

  const tCategory = (category: string): string => {
    if (lang === 'en') return category;
    return resolveCategoryTranslation(lang, category);
  };

  const currentLanguageInfo =
    SITE_LANGUAGES.find((item) => item.code === lang) || SITE_LANGUAGES[0];

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        t,
        tMonth,
        tWeekday,
        tRegion,
        tFestivalName,
        tState,
        tCategory,
        currentLanguageInfo
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: 'en',
      setLang: () => {},
      t: (key: string, fallback?: string) => UI_TRANSLATIONS.en[key] || fallback || key,
      tMonth: (monthIndex: number, short = false) =>
        short ? MONTH_NAMES_BY_LANG.en.short[monthIndex] : MONTH_NAMES_BY_LANG.en.full[monthIndex],
      tWeekday: (weekdayIndex: number) => WEEKDAYS_BY_LANG.en[weekdayIndex],
      tRegion: (region: string) => region,
      tFestivalName: (name: string) => name,
      tState: (state: string) => state,
      tCategory: (category: string) => category,
      currentLanguageInfo: SITE_LANGUAGES[0]
    };
  }
  return ctx;
}
