'use client';
import { createBrowserClient } from '@supabase/ssr';
import type { Database } from '@/types/database';
import { supabaseKey, supabaseUrl } from './config';

/** Supabase client for the browser, used for realtime table updates on the live map. */
export const createClient = () => createBrowserClient<Database>(supabaseUrl, supabaseKey);
