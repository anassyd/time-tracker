import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AppConfig } from '../config/env.js';

const NO_SESSION = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } as const;

/** Client acting as the caller: every query runs under the caller's JWT, so RLS applies. */
export function createUserClient(config: AppConfig, accessToken: string): SupabaseClient {
  return createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY, {
    auth: NO_SESSION,
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

/** Fresh anonymous client per call for public auth routes (no session shared between requests). */
export function createAnonClient(config: AppConfig): SupabaseClient {
  return createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY, { auth: NO_SESSION });
}

/**
 * Service-role client for Auth-admin operations only (invite / delete a user). It bypasses RLS, so
 * callers must already have passed the admin guard and checked the target with the caller's own client.
 */
export function createAdminClient(config: AppConfig): SupabaseClient {
  if (!config.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is required for employee management');
  }
  return createClient(config.SUPABASE_URL, config.SUPABASE_SERVICE_ROLE_KEY, { auth: NO_SESSION });
}
