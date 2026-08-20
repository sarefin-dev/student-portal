import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";

/**
 * Authorization check for course-builder mutations and the builder page
 * itself. RLS is the real security boundary (every write below is also
 * gated by modules_admin_or_owner / etc.), but this check runs BEFORE any
 * side effect that isn't free -- most importantly, before addVideoBlockAction
 * calls the real, billable Bunny Stream API. Without this, an unauthorized
 * caller's request would still incur a real Bunny upload before failing at
 * the DB layer. Also gives a clean "Forbidden" instead of a raw Postgres
 * RLS error, and keeps every action in this file consistently guarded
 * rather than relying on some to have the check and others not.
 */
export async function assertCanEditCourse(courseId: string): Promise<void> {
  const profile = await getCurrentProfile();
  if (!profile) throw new Error("Forbidden");
  if (profile.role === "admin") return;
  if (profile.role !== "instructor") throw new Error("Forbidden");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("instructor_assignments")
    .select("id")
    .eq("course_id", courseId)
    .eq("instructor_id", profile.id)
    .maybeSingle();

  if (error || !data) throw new Error("Forbidden");
}
