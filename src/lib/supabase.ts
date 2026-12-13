import type { Database } from '../types/database.generated';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
// The typed facade shares the existing session/client; legacy modules migrate incrementally.
export const typedSupabase = supabase as SupabaseClient<Database>;

// Check if Supabase is configured
export const isSupabaseConfigured = () => {
  const url = String(import.meta.env.VITE_SUPABASE_URL || '').trim();
  const key = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  return Boolean(
    /^https:\/\/[^.\s]+\.supabase\.co\/?$/.test(url) &&
    key &&
    !/placeholder|your-anon-key|your-project|example/i.test(key) &&
    key !== 'placeholder-anon-key'
  );
};

export const getSupabaseStatus = () => {
  const url = String(import.meta.env.VITE_SUPABASE_URL || '').trim();
  const key = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  return {
    configured: isSupabaseConfigured(),
    urlConfigured: Boolean(url && !url.includes('placeholder') && !url.includes('your-project')),
    url,
    keyConfigured: Boolean(key && !/placeholder|your-anon-key/i.test(key)),
  };
};
