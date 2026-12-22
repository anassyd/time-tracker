import { useCallback } from 'react';
import { I18nManager } from 'react-native';

import { type Language, usePreferencesStore } from '@/features/settings/store/preferences.store';

import { ar } from './ar';
import { type Dictionary, en, type TranslationKey } from './en';

export type { TranslationKey } from './en';

const DICTIONARIES: Readonly<Record<Language, Dictionary>> = { en, ar };

/** Intl locale per app language (Egyptian Arabic matches the facility, en-GB gives 24h-friendly dates). */
export const INTL_LOCALES: Readonly<Record<Language, string>> = { en: 'en-GB', ar: 'ar-EG' };

export type TranslateParams = Readonly<Record<string, string | number>>;
export type Translate = (key: TranslationKey, params?: TranslateParams) => string;

export function translate(language: Language, key: TranslationKey, params?: TranslateParams): string {
  const template = DICTIONARIES[language][key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}

export function useLanguage(): Language {
  return usePreferencesStore((s) => s.language);
}

export function useT(): Translate {
  const language = useLanguage();
  return useCallback<Translate>((key, params) => translate(language, key, params), [language]);
}

export interface Direction {
  isRTL: boolean;
  direction: 'ltr' | 'rtl';
  /** Text alignment for the reading start, compensating for native RTL swapping left/right. */
  textAlign: 'left' | 'right';
}

export function useDirection(): Direction {
  const isRTL = useLanguage() === 'ar';
  return {
    isRTL,
    direction: isRTL ? 'rtl' : 'ltr',
    textAlign: isRTL !== I18nManager.isRTL ? 'right' : 'left',
  };
}

/** Intl locale for the current language. */
export function useLocale(): string {
  return INTL_LOCALES[useLanguage()];
}
