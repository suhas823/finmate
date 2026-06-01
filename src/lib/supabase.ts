import { createClient } from "@supabase/supabase-js";

// Reads from .env.local (Vite exposes VITE_* to the client).
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

// Guarded: the app keeps working (dummy mode) until real keys are provided,
// so an unconfigured project never crashes on load.
export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase = isSupabaseConfigured ? createClient(url!, anonKey!) : null;
