import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string | undefined;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string | undefined;

const hasEnv = Boolean(supabaseUrl && supabaseAnonKey);
if (!hasEnv) {
	console.warn(
		"Supabase env vars are missing. Using mock data. To enable live data, set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
	);
}

export const supabase: SupabaseClient | null = hasEnv
	? createClient(supabaseUrl as string, supabaseAnonKey as string)
	: null;


