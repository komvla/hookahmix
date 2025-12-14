import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : createClient('https://placeholder.supabase.co', 'placeholder-key');

export const getUserLikes = () => {
  return supabase.functions.invoke('app_8506c_get_user_likes');
};

export const likeMix = (mix_id: string) => {
  return supabase.functions.invoke('app_8506c_like_mix', { body: { mix_id } });
};

export const unlikeMix = (mix_id: string) => {
  return supabase.functions.invoke('app_8506c_unlike_mix', { body: { mix_id } });
};
