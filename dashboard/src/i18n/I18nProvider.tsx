import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { en } from './en';
import type { TranslationKey } from './en';
import { ar } from './ar';
import { APP_TIMEZONE, plainDateToUtc } from '../lib/time';
import { ApiError, NETWORK_ERROR } from '../lib/api/client';

export type Language = 'en' | 'ar';
export type TranslateVars = Readonly<Record<string, string | number>>;
export type Translate = (key: TranslationKey, vars?: TranslateVars) => string;

const STORAGE_KEY = 'tt.dashboard.language';
const DICTIONARIES: Record<Language, Record<TranslationKey, string>> = { en, ar };
const LOCALES: Record<Language, string> = { en: 'en-GB', ar: 'ar-EG' };

export interface Formatters {
  /** Plain `YYYY-MM-DD` date. */
  date(date: string, style?: 'short' | 'medium' | 'long'): string;
  /** Weekday + day of a plain date, for grid headers. */
  weekday(date: string, style?: 'short' | 'long'): string;
  /** Time of day of an ISO instant in the facility timezone. */
  time(iso: string): string;
  /** Date + time of an ISO instant in the facility timezone. */
  dateTime(iso: string): string;
  month(date: string): string;
  number(value: number, maxFractionDigits?: number): string;
  /** Minutes → "7h 30m". */
  duration(minutes: number): string;
  /** Minutes → decimal hours "7.5 h". */
  hours(minutes: number): string;
  /** Seconds → "01:02:03" live timer. */
  timer(seconds: number): string;
}

interface I18nContextValue {
  readonly language: Language;
  readonly locale: string;
  readonly dir: 'ltr' | 'rtl';
  readonly t: Translate;
  readonly format: Formatters;
  setLanguage(language: Language): void;
  /** Human message for any error, preferring the stable `code` (G-10). */
  errorMessage(error: unknown): string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function readStoredLanguage(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'ar' || stored === 'en' ? stored : 'en';
  } catch {
    // localStorage unavailable (privacy mode): default to English.
    return 'en';
  }
}

function isTranslationKey(key: string): key is TranslationKey {
  return key in en;
}

function buildFormatters(locale: string, t: Translate): Formatters {
  const tz = APP_TIMEZONE;
  const dateFormats = {
    short: new Intl.DateTimeFormat(locale, { timeZone: 'UTC', day: 'numeric', month: 'short' }),
    medium: new Intl.DateTimeFormat(locale, { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }),
    long: new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  };
  const weekdayFormats = {
    short: new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'short', day: 'numeric' }),
    long: new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'short' }),
  };
  const timeFormat = new Intl.DateTimeFormat(locale, { timeZone: tz, hour: '2-digit', minute: '2-digit' });
  const dateTimeFormat = new Intl.DateTimeFormat(locale, {
    timeZone: tz,
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  const monthFormat = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', month: 'long', year: 'numeric' });
  const integer = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const twoDigits = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });

  return {
    date: (date, style = 'medium') => dateFormats[style].format(plainDateToUtc(date)),
    weekday: (date, style = 'short') => weekdayFormats[style].format(plainDateToUtc(date)),
    time: (iso) => timeFormat.format(new Date(iso)),
    dateTime: (iso) => dateTimeFormat.format(new Date(iso)),
    month: (date) => monthFormat.format(plainDateToUtc(date)),
    number: (value, maxFractionDigits = 0) =>
      new Intl.NumberFormat(locale, { maximumFractionDigits: maxFractionDigits }).format(value),
    duration: (minutes) => {
      const safe = Math.max(0, Math.round(minutes));
      return t('duration.hm', { h: integer.format(Math.floor(safe / 60)), m: integer.format(safe % 60) });
    },
    hours: (minutes) =>
      t('duration.hours', {
        h: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(minutes / 60),
      }),
    timer: (seconds) => {
      const safe = Math.max(0, Math.floor(seconds));
      const h = Math.floor(safe / 3600);
      const m = Math.floor((safe % 3600) / 60);
      const s = safe % 60;
      return `${twoDigits.format(h)}:${twoDigits.format(m)}:${twoDigits.format(s)}`;
    },
  };
}

export function I18nProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [language, setLanguageState] = useState<Language>(readStoredLanguage);
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const locale = LOCALES[language];

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
  }, [language, dir]);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not persisted when storage is unavailable; the switch still applies for this visit.
    }
  }, []);

  const value = useMemo<I18nContextValue>(() => {
    const dictionary = DICTIONARIES[language];
    const t: Translate = (key, vars) => {
      let text = dictionary[key];
      if (vars) {
        for (const [name, replacement] of Object.entries(vars)) {
          text = text.split(`{${name}}`).join(String(replacement));
        }
      }
      return text;
    };
    const errorMessage = (error: unknown): string => {
      if (error instanceof ApiError) {
        if (error.code === NETWORK_ERROR) return t('error.network');
        const key = `error.${error.code ?? ''}`;
        if (error.code && isTranslationKey(key)) return t(key);
        return error.message || t('error.generic');
      }
      return t('error.generic');
    };
    return { language, locale, dir, t, format: buildFormatters(locale, t), setLanguage, errorMessage };
  }, [language, locale, dir, setLanguage]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside <I18nProvider>');
  return context;
}

/** Shortcut for the translate function. */
export function useT(): Translate {
  return useI18n().t;
}
