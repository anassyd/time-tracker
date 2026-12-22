import type { AuthSession, Profile } from '@time-tracker/shared';
import { create } from 'zustand';

import { logger } from '@/lib/logger';
import { queryClient } from '@/lib/query-client';
import { readItem, removeItem, STORAGE_KEYS, writeItem } from '@/lib/secure-storage';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';
export type SignOutReason = 'user' | 'expired';

interface AuthState {
  status: AuthStatus;
  accessToken: string | null;
  /** Unix epoch seconds. */
  expiresAt: number | null;
  /** Profile returned at login (kept fresh via the /auth/me query). */
  user: Profile | null;
  lastSignOutReason: SignOutReason | null;
  bootstrap: () => Promise<void>;
  signIn: (session: AuthSession) => Promise<void>;
  signOut: (reason?: SignOutReason) => Promise<void>;
}

/** Small safety margin so we never fire a request with a token that expires mid-flight. */
const EXPIRY_SKEW_SECONDS = 10;

export function isExpired(expiresAt: number | null, nowMs: number = Date.now()): boolean {
  return expiresAt === null || expiresAt - EXPIRY_SKEW_SECONDS <= nowMs / 1000;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'loading',
  accessToken: null,
  expiresAt: null,
  user: null,
  lastSignOutReason: null,

  bootstrap: async () => {
    try {
      const [token, expiresAtRaw] = await Promise.all([
        readItem(STORAGE_KEYS.accessToken),
        readItem(STORAGE_KEYS.expiresAt),
      ]);
      const expiresAt = expiresAtRaw === null ? null : Number(expiresAtRaw);
      if (!token || expiresAt === null || !Number.isFinite(expiresAt) || isExpired(expiresAt)) {
        await Promise.all([removeItem(STORAGE_KEYS.accessToken), removeItem(STORAGE_KEYS.expiresAt)]);
        set({ status: 'unauthenticated', accessToken: null, expiresAt: null });
        return;
      }
      set({ status: 'authenticated', accessToken: token, expiresAt });
    } catch (error: unknown) {
      logger.warn('Failed to restore the session', error);
      set({ status: 'unauthenticated', accessToken: null, expiresAt: null });
    }
  },

  signIn: async (session) => {
    await Promise.all([
      writeItem(STORAGE_KEYS.accessToken, session.accessToken),
      writeItem(STORAGE_KEYS.expiresAt, String(session.expiresAt)),
    ]);
    queryClient.clear();
    set({
      status: 'authenticated',
      accessToken: session.accessToken,
      expiresAt: session.expiresAt,
      user: session.user,
      lastSignOutReason: null,
    });
  },

  signOut: async (reason = 'user') => {
    if (get().status === 'unauthenticated') return;
    set({ status: 'unauthenticated', accessToken: null, expiresAt: null, user: null, lastSignOutReason: reason });
    queryClient.clear();
    try {
      await Promise.all([removeItem(STORAGE_KEYS.accessToken), removeItem(STORAGE_KEYS.expiresAt)]);
    } catch (error: unknown) {
      logger.warn('Failed to clear the stored session', error);
    }
  },
}));
