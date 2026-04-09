import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const isValidSupabaseUrl = (value) => {
  if (!value || value === 'YOUR_URL_HERE') {
    return false;
  }

  try {
    const parsedUrl = new URL(value);
    return parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:';
  } catch {
    return false;
  }
};

const hasSupabaseKey = Boolean(
  supabaseAnonKey && !supabaseAnonKey.includes('YOUR_'),
);

export const hasSupabaseConfig = isValidSupabaseUrl(supabaseUrl) && hasSupabaseKey;

if (!hasSupabaseConfig) {
  console.warn(
    '[supabase] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Puzzle Racer realtime features are disabled until these are configured.',
  );
}

export const supabase = hasSupabaseConfig
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
      global: {
        headers: {
          'x-client-info': 'chesskon-puzzle-racer',
        },
      },
    })
  : null;

if (supabase) {
  let host = supabaseUrl;

  try {
    host = new URL(supabaseUrl).host;
  } catch {
    host = supabaseUrl;
  }

  console.log('[supabase] Client initialized', { host });
}
