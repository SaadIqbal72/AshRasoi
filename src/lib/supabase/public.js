import 'server-only';
import { createClient as createSupabase } from '@supabase/supabase-js';
import { supabaseKey, supabaseUrl } from './config';

/**
 * Supabase client without cookies, for public data such as the menu.
 * Works at build time too (no request needed), so dish pages can be built ahead.
 */
export function createPublicClient() {
  return createSupabase(supabaseUrl, supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
