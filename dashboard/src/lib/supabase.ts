import { createClient } from '@supabase/supabase-js';
import { env } from './env';

/** Anon key only (public). Auth, password recovery and Realtime go through this client. */
export const supabase = createClient(env.supabaseUrl, env.supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
