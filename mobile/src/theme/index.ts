import { useSyncExternalStore } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';

import { usePreferencesStore } from '@/features/settings/store/preferences.store';

import { type ColorTokens, darkColors, darkScene, lightColors, lightScene, type SceneTokens } from './tokens';

export * from './tokens';

export interface Theme {
  scheme: 'light' | 'dark';
  colors: ColorTokens;
  scene: SceneTokens;
}

export function useTheme(): Theme {
  const system = useColorScheme();
  const preference = usePreferencesStore((s) => s.theme);
  const scheme = preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
  return scheme === 'dark'
    ? { scheme, colors: darkColors, scene: darkScene }
    : { scheme, colors: lightColors, scene: lightScene };
}

// One shared subscription to the OS "reduce transparency" setting for every glass surface.
let isReduceTransparency = false;
const listeners = new Set<() => void>();
let isSubscribed = false;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!isSubscribed) {
    isSubscribed = true;
    const update = (value: boolean): void => {
      isReduceTransparency = value;
      listeners.forEach((l) => l());
    };
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then(update)
      .catch(() => update(false)); // unsupported platform: keep glass
    AccessibilityInfo.addEventListener('reduceTransparencyChanged', update);
  }
  return () => {
    listeners.delete(listener);
  };
}

/** True when the user asked the OS for less transparency: glass falls back to solid surfaces. */
export function useReduceTransparency(): boolean {
  return useSyncExternalStore(subscribe, () => isReduceTransparency, () => false);
}
