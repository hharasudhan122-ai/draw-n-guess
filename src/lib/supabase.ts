import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isMultiplayerConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isMultiplayerConfigured) {
  console.warn(
    '[drawn-and-guess] Supabase env vars missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
  );
}

export const supabase: SupabaseClient | null = isMultiplayerConfigured
  ? createClient(supabaseUrl as string, supabaseAnonKey as string)
  : null;
