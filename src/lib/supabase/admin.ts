import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

// Service-role client: bypasses RLS entirely. Only for the specific writes
// the schema's own RLS comments call out as service-role-only (order
// creation, the SMS webhook) -- never as a shortcut around a policy that
// should apply. See supabase/migrations/0007_commerce_verification.sql.
export function createAdminClient() {
  return createSupabaseClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
