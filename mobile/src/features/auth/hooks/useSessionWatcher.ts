import { focusManager } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { showToast } from '@/components/ui/Toast';
import { translate } from '@/i18n';
import { usePreferencesStore } from '@/features/settings/store/preferences.store';

import { isExpired, useAuthStore } from '../store/auth.store';

/** setTimeout can't take delays above ~24.8 days. */
const MAX_TIMEOUT_MS = 2_147_000_000;

function expireSession(): void {
  const language = usePreferencesStore.getState().language;
  void useAuthStore.getState().signOut('expired'); // fire-and-forget: the store flips synchronously
  showToast(translate(language, 'common.sessionExpired'), 'info');
}

/**
 * Auto-logout on token expiry (spec, G-08): a timer to `expiresAt`, plus a check whenever the app
 * returns to the foreground (timers don't run while suspended). Also wires React Query focus refetching.
 */
export function useSessionWatcher(): void {
  const expiresAt = useAuthStore((s) => s.expiresAt);
  const status = useAuthStore((s) => s.status);

  useEffect(() => {
    if (status !== 'authenticated' || expiresAt === null) return;
    if (isExpired(expiresAt)) {
      expireSession();
      return;
    }
    const delay = Math.min(expiresAt * 1000 - Date.now() - 10_000, MAX_TIMEOUT_MS);
    const timer = setTimeout(expireSession, Math.max(0, delay));
    return () => clearTimeout(timer);
  }, [expiresAt, status]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      const isActive = state === 'active';
      focusManager.setFocused(isActive);
      const auth = useAuthStore.getState();
      if (isActive && auth.status === 'authenticated' && isExpired(auth.expiresAt)) expireSession();
    });
    return () => subscription.remove();
  }, []);
}
