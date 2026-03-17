// Parent app-specific Supabase initialization.
// Uses expo-constants to read config from app.config.js extra fields.
// Persistence via @react-native-async-storage/async-storage.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const supabaseUrl = Constants.expoConfig?.extra?.supabase?.url ?? 'https://dxduzwhtwvlivkxcezrq.supabase.co';
const supabaseAnonKey = Constants.expoConfig?.extra?.supabase?.anonKey ?? 'sb_publishable_zaH8I1QWGnqcwe0OAXsjrg_FVW0a7ac';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});
