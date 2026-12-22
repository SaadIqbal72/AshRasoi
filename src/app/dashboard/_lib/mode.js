/** Supabase mode uses the real database. Sample mode lets you click through without one. */
export const isSupabase = () => process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase';
