import { createClient, SupabaseClient } from '@supabase/supabase-js';

// AsyncStorage crashes in Node SSR ("window is not defined"), so lazy-load it
const getStorage = () => {
  if (typeof window === 'undefined') return undefined;
  return require('@react-native-async-storage/async-storage').default;
};

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

function createSupabaseClient(): SupabaseClient {
  const storage = getStorage();

  if (!supabaseUrl || !supabaseUrl.startsWith('http')) {
    return createClient('https://placeholder.supabase.co', 'placeholder', {
      auth: {
        storage,
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      storage,
      autoRefreshToken: true,
      persistSession: !!storage,
      detectSessionInUrl: false,
    },
  });
}

export const supabase = createSupabaseClient();

/** Returns true if Supabase is configured with real credentials */
export function isSupabaseConfigured(): boolean {
  return supabaseUrl.startsWith('http') && !supabaseUrl.includes('placeholder');
}
