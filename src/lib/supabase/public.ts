import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { supabaseEnv } from "./env";

export function createSupabasePublicClient() {
  const { url, key } = supabaseEnv();
  return createClient<Database, "sega">(url, key, {
    db: { schema: "sega" },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
