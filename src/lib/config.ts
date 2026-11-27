// Public values only (safe in the browser). Secrets live in Supabase secrets.
export const SUPABASE_URL = 'https://dltzjjakulipppffzxrd.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_ULjtWsbq6pFJyuvASk-MAw_56CyYmvy';
export const FUNCTIONS_URL = `${SUPABASE_URL}/functions/v1`;
/** Where customers join and see their card. */
export const PUBLIC_ORIGIN = typeof window !== 'undefined' ? window.location.origin : 'https://tm-platform.vercel.app';
