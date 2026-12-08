import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { readSecretKey, supabaseEnv } from "./env";

export function createSupabaseAdminClient() {
  const { url } = supabaseEnv();
  return createClient<Database, "sega">(url, readSecretKey(process.env), {
    db: { schema: "sega" },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
