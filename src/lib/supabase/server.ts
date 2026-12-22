import { createServerClient } from '@supabase/ssr';
import { createClient as createPlainClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import type { Database } from '@/types/database';
import { supabaseKey, supabaseUrl } from './config';

/** Supabase client for Server Components and Route Handlers. Uses the public key only. */
export async function createClient() {
  const store = await cookies();
  return createServerClient<Database>(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* called from a Server Component: safe to ignore */ }
      },
    },
  });
}

/**
 * Supabase client with no sign-in, for public data such as the menu.
 * Works at build time too (for example in generateStaticParams), where there are no cookies.
 */
export function createPublicClient() {
  return createPlainClient<Database>(supabaseUrl, supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
