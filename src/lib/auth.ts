import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/profile";

export type { Profile } from "@/lib/profile";
export { dashboardPathForRole } from "@/lib/profile";

export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, status")
    .eq("id", user.id)
    .single();

  return profile as Profile | null;
}
