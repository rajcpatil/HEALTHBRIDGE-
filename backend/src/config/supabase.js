import { createClient } from "@supabase/supabase-js";
import { env, isSupabaseConfigured } from "./env.js";

function createSafeClient(key) {
  if (!isSupabaseConfigured() || !key) return null;
  return createClient(env.supabaseUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export const supabasePublic = createSafeClient(env.supabaseAnonKey);
export const supabaseAdmin = createSafeClient(env.supabaseServiceRoleKey || env.supabaseAnonKey);

export function createUserClient(accessToken) {
  if (!isSupabaseConfigured()) return null;
  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    },
  });
}
