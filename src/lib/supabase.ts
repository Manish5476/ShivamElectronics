import type { Database } from '../types/database.generated';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-anon-key';

// Opt-in development diagnostics. Never log query strings, headers, bodies or tokens.
const diagnosticsEnabled = import.meta.env.DEV && typeof window !== 'undefined'
  && new URLSearchParams(window.location.search).get('apiDiagnostics') === '1';
let requestNumber = 0;
const diagnosticFetch: typeof fetch = async (input, init) => {
  const path = new URL(typeof input === 'string' || input instanceof URL ? input : input.url).pathname;
  const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
  const id = ++requestNumber;
  const start = performance.now();
  try {
    const response = await fetch(input, init);
    console.info(`[SE API #${id}] ${method} ${path} ${response.status} ${Math.round(performance.now() - start)}ms`);
    return response;
  } catch (error) {
    console.info(`[SE API #${id}] ${method} ${path} network error`);
    throw error;
  }
};
export const supabase = createClient(supabaseUrl, supabaseAnonKey, diagnosticsEnabled ? { global: { fetch: diagnosticFetch } } : undefined);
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
