import * as SecureStore from 'expo-secure-store';

/** All SecureStore keys used by the app (tokens and preferences live in separate keys). */
export const STORAGE_KEYS = {
  accessToken: 'tt.accessToken',
  expiresAt: 'tt.expiresAt',
  language: 'tt.language',
  theme: 'tt.theme',
} as const;

type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export async function readItem(key: StorageKey): Promise<string | null> {
  return SecureStore.getItemAsync(key);
}

export async function writeItem(key: StorageKey, value: string): Promise<void> {
  await SecureStore.setItemAsync(key, value);
}

export async function removeItem(key: StorageKey): Promise<void> {
  await SecureStore.deleteItemAsync(key);
}
