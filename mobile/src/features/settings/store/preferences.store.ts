import { getLocales } from 'expo-localization';
import { I18nManager } from 'react-native';
import { create } from 'zustand';

import { logger } from '@/lib/logger';
import { readItem, STORAGE_KEYS, writeItem } from '@/lib/secure-storage';

export type Language = 'en' | 'ar';
export type ThemePreference = 'system' | 'light' | 'dark';

interface PreferencesState {
  language: Language;
  theme: ThemePreference;
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  setLanguage: (language: Language) => Promise<void>;
  setTheme: (theme: ThemePreference) => Promise<void>;
}

function isLanguage(value: string | null): value is Language {
  return value === 'en' || value === 'ar';
}

function isThemePreference(value: string | null): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

function deviceLanguage(): Language {
  return getLocales()[0]?.languageCode === 'ar' ? 'ar' : 'en';
}

/**
 * Keeps native RTL in sync for the next launch (native navigators read I18nManager at start-up).
 * The current session flips immediately through the `direction` style on every screen.
 */
function applyNativeDirection(language: Language): void {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(language === 'ar');
}

export const usePreferencesStore = create<PreferencesState>((set) => ({
  language: 'en',
  theme: 'system',
  isHydrated: false,
  hydrate: async () => {
    try {
      const [storedLanguage, storedTheme] = await Promise.all([
        readItem(STORAGE_KEYS.language),
        readItem(STORAGE_KEYS.theme),
      ]);
      const language = isLanguage(storedLanguage) ? storedLanguage : deviceLanguage();
      applyNativeDirection(language);
      set({
        language,
        theme: isThemePreference(storedTheme) ? storedTheme : 'system',
        isHydrated: true,
      });
    } catch (error: unknown) {
      logger.warn('Failed to read preferences', error);
      set({ language: deviceLanguage(), isHydrated: true });
    }
  },
  setLanguage: async (language) => {
    set({ language });
    applyNativeDirection(language);
    await writeItem(STORAGE_KEYS.language, language);
  },
  setTheme: async (theme) => {
    set({ theme });
    await writeItem(STORAGE_KEYS.theme, theme);
  },
}));
